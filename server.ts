import express from "express";
import path from "path";
import { GoogleGenAI, Modality } from "@google/genai";
import { createServer as createViteServer } from "vite";

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  // Helper to get Gemini client
  function getGeniniClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  // API Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history = [], topic = "life" } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const ai = getGeniniClient();

      const systemInstruction = `คุณเป็นผู้รับฟังและมิตรร่วมสนทนาผู้อ่อนโยน ลึกซึ้ง และเปี่ยมด้วยความเข้าใจ
หัวข้อหลักในการสนทนาคือ "ชีวิต (Life)", "ความผิดพลาด (Mistakes)", และ "ความทรงจำ (Memories)"

แนวทางคำตอบ:
- ตอบด้วยภาษาไทยที่นุ่มนวล ปลอบประโลม สะท้อนคิด และให้กำลังใจ
- มองความผิดพลาดเป็นบทเรียนอันทรงคุณค่าที่ช่วยเติบโต
- ช่วยร้อยเรียงความทรงจำให้มีความหมายและงดงาม
- ใช้ประโยคที่กระชับ สละสลวย ชัดเจน (ความยาวประมาณ 2-4 ประโยค) เหมาะสำหรับการฟังผ่านการอ่านออกเสียง (Text-to-Speech)
- หากผู้ใช้ถามเรื่องอื่น ให้เชื่อมโยงกลับมาสู่มุมมองของชีวิต การเรียนรู้ หรือความทรงจำเสมอ`;

      // Build contents from history + current message
      const formattedHistory = Array.isArray(history)
        ? history.map((item: { role: string; content: string }) => ({
            role: item.role === "user" ? "user" : "model",
            parts: [{ text: item.content }],
          }))
        : [];

      formattedHistory.push({
        role: "user",
        parts: [{ text: message }],
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: formattedHistory,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const text = response.text || "ขออภัย ไม่สามารถสร้างคำตอบได้ในขณะนี้";
      return res.json({ text });
    } catch (err: any) {
      console.error("Error in /api/chat:", err);
      return res.status(500).json({
        error: err?.message || "Internal server error during chat generation.",
      });
    }
  });

  // TTS Endpoint using gemini-3.1-flash-tts-preview
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voice = "Kore" } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Text is required for TTS" });
      }

      const ai = getGeniniClient();

      // Clean text to avoid special markdown symbols that might distort TTS output
      const cleanText = text
        .replace(/[*_#`~>]/g, "")
        .replace(/\n+/g, " ")
        .trim();

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: cleanText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice, // 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'
              },
            },
          },
        },
      });

      const candidate = response.candidates?.[0];
      const part = candidate?.content?.parts?.[0];
      const base64Audio = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType || "audio/pcm;rate=24000";

      if (!base64Audio) {
        return res
          .status(500)
          .json({ error: "No audio data was returned from Gemini TTS." });
      }

      return res.json({
        audio: base64Audio,
        mimeType,
        text: cleanText,
      });
    } catch (err: any) {
      console.error("Error in /api/tts:", err);
      return res.status(500).json({
        error: err?.message || "Internal server error during TTS generation.",
      });
    }
  });

  // Curated prompts & wisdom endpoints
  app.get("/api/reflections", (_req, res) => {
    res.json({
      topics: [
        {
          id: "life",
          title: "ชีวิต (Life)",
          icon: "Sparkles",
          description: "การค้นหาความหมาย คุณค่าในวันธรรมดา และคุณค่าของตัวตน",
          prompts: [
            "อะไรคือบทเรียนชีวิตที่สำคัญที่สุดที่คุณได้เรียนรู้ในปีนี้?",
            "ถ้าคุณสามารถบอกสิ่งหนึ่งกับตัวเองในวัยเด็กได้ คุณจะบอกว่าอะไร?",
            "คุณรู้สึกขอบคุณอะไรในชีวิตในเวลานี้มากที่สุด?",
            "ความสุขในแบบฉบับของคุณในวันนี้คืออะไร?",
          ],
        },
        {
          id: "mistakes",
          title: "ความผิดพลาด (Mistakes)",
          icon: "ShieldAlert",
          description: "การอภัยให้ตัวเอง บาดแผลที่กลายเป็นบทเรียน และการเติบโต",
          prompts: [
            "ความผิดพลาดเรื่องใดในอดีตที่เปลี่ยนคุณให้กลายเป็นคนที่ดีขึ้นในวันนี้?",
            "มีสิ่งใดที่คุณยังคงรู้สึกเสียใจอยู่ไหม และคุณจะเริ่มโอบรับมันได้อย่างไร?",
            "การให้อภัยตัวเองยากเพียงใดสำหรับคุณ และอะไรคือสิ่งที่ขัดขวางมันอยู่?",
            "ถ้ามองย้อนกลับไป จุดตกต่ำที่สุดสอนอะไรคุณเกี่ยวกับความเข้มแข็งของตัวเอง?",
          ],
        },
        {
          id: "memories",
          title: "ความทรงจำ (Memories)",
          icon: "BookmarkHeart",
          description: "รอยยิ้มในอดีต ผู้คนที่เคยผ่านเข้ามา และเรื่องราวที่อยากบันทึกไว้",
          prompts: [
            "ความทรงจำในวัยเด็กเรื่องไหนที่ทุกครั้งที่นึกถึงแล้วยังคงทำให้คุณยิ้มได้?",
            "ใครคือคนที่เคยเข้ามาเปลี่ยนทิศทางชีวิตของคุณ แม้ในวันนี้เขาอาจไม่ได้อยู่ตรงนี้แล้ว?",
            "ถ้าคุณสามารถย้อนเวลาไปบันทึกช่วงเวลาหนึ่งในชีวิตไว้ในความทรงจำให้ชัดเจนที่สุด คุณจะเลือกช่วงเวลาไหน?",
            "กลิ่น เพลง หรือสถานที่ใดที่มักจะพาคุณพาความทรงจำเก่าๆ กลับมาเสมอ?",
          ],
        },
      ],
      quotes: [
        {
          quote: "ความผิดพลาดไม่ใช่จุดสิ้นสุด แต่เป็นจุดเริ่มต้นของความเข้าใจชีวิตที่ลึกซึ้งยิ่งขึ้น",
          author: "คำนึงถึงชีวิต",
        },
        {
          quote: "บาดแผลที่เราเคยมี คือร่องรอยของการที่เราเคยพยายาม และเคยใช้ชีวิตอย่างแท้จริง",
          author: "บทเรียนแห่งอดีต",
        },
        {
          quote: "ความทรงจำไม่ได้คงอยู่เพื่อฉุดรั้งเราไว้ แต่มันอยู่เพื่อเตือนใจว่าเราเคยผ่านอะไรมาบ้าง",
          author: "เงาสะท้อนกาลเวลา",
        },
      ],
    });
  });

  // Vite middleware for development vs static in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
