import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, TopicType, VoiceName } from '../types';
import {
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  Loader2,
  Play,
  Pause,
  Copy,
  Check,
  RefreshCw,
  MessageSquareHeart,
  User,
  Quote,
  Trash2,
  Mic,
  MicOff,
  AlertCircle
} from 'lucide-react';
import { globalAudioPlayer } from '../utils/audio';

interface ChatCompanionProps {
  initialPrompt?: string;
  initialTopic?: TopicType;
  selectedVoice: VoiceName;
  autoPlayTts: boolean;
  playbackSpeed: number;
}

export const ChatCompanion: React.FC<ChatCompanionProps> = ({
  initialPrompt,
  initialTopic = 'life',
  selectedVoice,
  autoPlayTts,
  playbackSpeed,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'สวัสดีครับ ยินดีที่ได้มาร่วมแลกเปลี่ยนกันในวันนี้ เรื่องราวของชีวิต ความผิดพลาดอันเป็นบทเรียน และความทรงจำอันมีค่า ยินดีรับฟังและร่วมสะท้อนความคิดไปพร้อมกันครับ คุณอยากเริ่มต้นพูดคุยเรื่องใดก่อนดีครับ?',
      timestamp: new Date().toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      topic: 'life',
    },
  ]);

  const [input, setInput] = useState('');
  const [activeTopic, setActiveTopic] = useState<TopicType>(initialTopic);
  const [isLoading, setIsLoading] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Speech Recognition
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
    }
    if (initialTopic) {
      setActiveTopic(initialTopic);
    }
  }, [initialPrompt, initialTopic]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleToggleListening = () => {
    setSpeechError(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('เบราว์เซอร์นี้ยังไม่รองรับการพิมพ์ด้วยเสียง');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'th-TH';
      recognition.continuous = true;
      recognition.interimResults = true;

      const initialInput = input;

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        setInput(initialInput ? `${initialInput} ${transcript.trim()}` : transcript.trim());
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError('กรุณาอนุญาตให้ใช้งานไมโครโฟนเพื่อบันทึกเสียง');
        } else if (event.error !== 'no-speech') {
          setSpeechError(`ข้อผิดพลาดจากไมโครโฟน: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch (err: any) {
      console.error('Failed to start speech recognition:', err);
      setSpeechError('ไม่สามารถเริ่มการรับเสียงได้');
      setIsListening(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      topic: activeTopic,
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: historyPayload,
          topic: activeTopic,
        }),
      });

      const data = await res.json();
      const aiReplyText = data.text || 'ขออภัย ไม่สามารถเชื่อมต่อระบบได้ในขณะนี้';

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiReplyText,
        timestamp: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        topic: activeTopic,
        isGeneratingAudio: autoPlayTts,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // If Auto TTS enabled, fetch TTS immediately
      if (autoPlayTts) {
        try {
          const ttsRes = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: aiReplyText, voice: selectedVoice }),
          });
          const ttsData = await ttsRes.json();

          if (ttsData.audio) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMessage.id
                  ? { ...m, audioBase64: ttsData.audio, isGeneratingAudio: false }
                  : m
              )
            );

            // Auto Play
            setPlayingMessageId(assistantMessage.id);
            await globalAudioPlayer.playBase64Pcm(
              assistantMessage.id,
              ttsData.audio,
              24000,
              playbackSpeed,
              () => setPlayingMessageId(null)
            );
          }
        } catch (ttsErr) {
          console.error('TTS auto-play failed:', ttsErr);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id ? { ...m, isGeneratingAudio: false } : m
            )
          );
        }
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'ขออภัย เกิดข้อผิดพลาดในการรับข้อมูล โปรดลองใหม่อีกครั้งครับ',
          timestamp: new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayMessageAudio = async (msg: ChatMessage) => {
    if (playingMessageId === msg.id) {
      globalAudioPlayer.stop();
      setPlayingMessageId(null);
      return;
    }

    if (msg.audioBase64) {
      setPlayingMessageId(msg.id);
      await globalAudioPlayer.playBase64Pcm(
        msg.id,
        msg.audioBase64,
        24000,
        playbackSpeed,
        () => setPlayingMessageId(null)
      );
      return;
    }

    // Fetch TTS on demand
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, isGeneratingAudio: true } : m))
    );

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.content, voice: selectedVoice }),
      });
      const data = await res.json();

      if (data.audio) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id
              ? { ...m, audioBase64: data.audio, isGeneratingAudio: false }
              : m
          )
        );

        setPlayingMessageId(msg.id);
        await globalAudioPlayer.playBase64Pcm(
          msg.id,
          data.audio,
          24000,
          playbackSpeed,
          () => setPlayingMessageId(null)
        );
      }
    } catch (err) {
      console.error('Error fetching TTS:', err);
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isGeneratingAudio: false } : m))
      );
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    globalAudioPlayer.stop();
    setPlayingMessageId(null);
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content:
          'เริ่มต้นการแลกเปลี่ยนรอบใหม่ครับ คุณมีเรื่องราวในใจเกี่ยวกับชีวิต ความผิดพลาด หรือความทรงจำเรื่องใดที่อยากเล่าสู่กันฟังไหมครับ?',
        timestamp: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-140px)] min-h-[500px] animate-fade-in text-white">
      {/* Top Bar inside chat */}
      <div className="bg-[#0D0D0D] border border-white/10 p-4 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border border-white/20 bg-white/5 flex items-center justify-center text-white shrink-0">
            <MessageSquareHeart className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-[10px] tracking-[0.25em] uppercase text-white/40 font-mono leading-none mb-1">
              Active Dialogue Channel
            </p>
            <h2 className="text-sm font-bold tracking-wide text-white">
              สนทนาเรื่อง {activeTopic === 'life' ? 'ชีวิต' : activeTopic === 'mistakes' ? 'ความผิดพลาด' : 'ความทรงจำ'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Topic Chips */}
          <div className="hidden sm:flex items-center gap-1 bg-[#141414] p-1 border border-white/10">
            {(['life', 'mistakes', 'memories'] as TopicType[]).map((t) => (
              <button
                key={t}
                id={`chat-topic-${t}`}
                onClick={() => setActiveTopic(t)}
                className={`px-3 py-1 text-xs font-mono uppercase tracking-widest transition-all ${
                  activeTopic === t
                    ? 'bg-white text-black font-bold'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {t === 'life' && 'ชีวิต'}
                {t === 'mistakes' && 'ความผิดพลาด'}
                {t === 'memories' && 'ความทรงจำ'}
              </button>
            ))}
          </div>

          <button
            id="clear-chat-btn"
            onClick={handleClearChat}
            className="p-2 text-white/40 hover:text-white border border-white/10 hover:border-white/30 bg-white/5 transition-colors"
            title="ล้างบทสนทนา"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto bg-[#080808] border-x border-b border-white/10 p-5 sm:p-8 space-y-6">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isPlaying = playingMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex gap-4 max-w-[90%] sm:max-w-[82%] ${
                isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 flex items-center justify-center shrink-0 text-xs font-mono border ${
                  isUser
                    ? 'bg-white text-black border-white font-bold'
                    : 'bg-[#181818] text-white border-white/20'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>

              {/* Message Content Bubble */}
              <div className="space-y-1.5 flex-1">
                <div
                  className={`p-5 text-sm sm:text-base leading-relaxed ${
                    isUser
                      ? 'bg-white text-black font-semibold'
                      : 'bg-[#121212] text-white/90 border border-white/10 font-light'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {/* Footer Controls for Assistant */}
                {!isUser && (
                  <div className="flex items-center gap-3 text-[10px] font-mono text-white/40 pt-1">
                    <span>{msg.timestamp}</span>

                    <button
                      id={`tts-msg-${msg.id}`}
                      onClick={() => handlePlayMessageAudio(msg)}
                      disabled={msg.isGeneratingAudio}
                      className={`flex items-center gap-1.5 px-3 py-1 text-[10px] font-mono uppercase tracking-widest border transition-colors ${
                        isPlaying
                          ? 'bg-white text-black font-bold border-white'
                          : 'bg-white/5 text-white/80 border-white/15 hover:bg-white/10 hover:border-white/40'
                      }`}
                      title="ฟังเสียงอ่านสด (Gemini TTS)"
                    >
                      {msg.isGeneratingAudio ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-white" />
                          <span>กำลังสร้างเสียง...</span>
                        </>
                      ) : isPlaying ? (
                        <>
                          <Pause className="w-3 h-3 fill-current" />
                          <span>เล่นเสียง ({selectedVoice})</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-white/70" />
                          <span>ฟังเสียง ({selectedVoice})</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleCopyText(msg.id, msg.content)}
                      className="p-1 text-white/40 hover:text-white transition-colors"
                      title="คัดลอกข้อความ"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3.5 h-3.5 text-white" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-4 max-w-[80%] mr-auto items-center">
            <div className="w-8 h-8 border border-white/20 bg-[#181818] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 animate-spin text-white" />
            </div>
            <div className="p-4 bg-[#121212] border border-white/10 text-xs font-mono text-white/50 tracking-wider">
              กำลังประมวลผลและเรียงร้อยข้อความ...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <div className="bg-[#0D0D0D] border border-white/10 border-t-0 p-4 space-y-3">
        {isListening && (
          <div className="bg-red-950/40 border border-red-500/40 p-2.5 text-xs font-mono text-red-200 flex items-center gap-2 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>กำลังรับเสียงพูดจากไมโครโฟนของคุณ... พิมพ์/พูดลงในช่องข้อความได้เลย</span>
          </div>
        )}

        {speechError && (
          <div className="bg-amber-950/40 border border-amber-500/40 p-2.5 text-xs font-mono text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            id="chat-input-field"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? "กำลังฟังเสียงของคุณ..." : "เล่าเรื่องราว ความรู้สึก หรือพิมพ์คำถามของคุณ..."}
            disabled={isLoading}
            className="flex-1 px-5 py-3 border border-white/15 bg-[#121212] text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50 transition-all font-light"
          />

          <button
            type="button"
            id="chat-mic-btn"
            onClick={handleToggleListening}
            className={`px-4 py-3 border transition-all flex items-center gap-2 shrink-0 ${
              isListening
                ? 'bg-red-600 border-red-500 text-white animate-pulse'
                : 'bg-[#121212] border-white/15 text-white/70 hover:text-white hover:border-white/40'
            }`}
            title={isListening ? 'กดเพื่อหยุดการบันทึกเสียง' : 'กดปุ่มไมโครโฟนเพื่อพูดแทนการพิมพ์'}
          >
            {isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <button
            type="submit"
            id="send-chat-btn"
            disabled={isLoading || !input.trim()}
            className="px-5 py-3 bg-white text-black font-semibold uppercase text-xs tracking-wider hover:bg-white/90 disabled:opacity-40 transition-colors shrink-0"
            title="ส่งข้อความ"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between text-[10px] font-mono text-white/40 uppercase tracking-widest px-1">
          <span>กด Enter เพื่อส่งข้อความ</span>
          <span className="hidden sm:inline">
            Gemini 3.6 Flash & 3.1 Flash Audio TTS
          </span>
        </div>
      </div>
    </div>
  );
};
