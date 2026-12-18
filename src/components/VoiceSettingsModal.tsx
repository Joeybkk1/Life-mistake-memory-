import React, { useState } from 'react';
import { VoiceName, VoiceInfo } from '../types';
import { Volume2, Check, X, Play, Loader2, FastForward, Info } from 'lucide-react';
import { globalAudioPlayer } from '../utils/audio';

interface VoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedVoice: VoiceName;
  setSelectedVoice: (voice: VoiceName) => void;
  autoPlayTts: boolean;
  setAutoPlayTts: (val: boolean) => void;
  playbackSpeed: number;
  setPlaybackSpeed: (speed: number) => void;
}

const VOICES: VoiceInfo[] = [
  {
    id: 'Kore',
    name: 'Kore (โครี)',
    gender: 'หญิง',
    tone: 'น้ำเสียงอบอุ่น ชัดเจน นุ่มนวล สมดุล เหมาะสำหรับเรื่องราวชีวิต',
  },
  {
    id: 'Puck',
    name: 'Puck (พัค)',
    gender: 'ชาย',
    tone: 'น้ำเสียงเป็นกันเอง อบอุ่น ฟังสบาย เหมาะสำหรับการสะท้อนบทเรียน',
  },
  {
    id: 'Charon',
    name: 'Charon (คารอน)',
    gender: 'ชาย',
    tone: 'น้ำเสียงทุ้มลึก สุขุม ลึกซึ้ง เหมาะสำหรับบทความทรงจำ',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr (เซเฟอร์)',
    gender: 'หญิง',
    tone: 'น้ำเสียงอ่อนโยน ปลอบประโลม ละมุนละไม เหมาะแก่การปลอบใจ',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir (เฟนริร์)',
    gender: 'ชาย',
    tone: 'น้ำเสียงมั่นคง เข้มแข็ง และเปี่ยมด้วยพลังแห่งการเติบโต',
  },
];

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  isOpen,
  onClose,
  selectedVoice,
  setSelectedVoice,
  autoPlayTts,
  setAutoPlayTts,
  playbackSpeed,
  setPlaybackSpeed,
}) => {
  const [testingVoice, setTestingVoice] = useState<VoiceName | null>(null);

  if (!isOpen) return null;

  const handleTestVoice = async (voice: VoiceName) => {
    setTestingVoice(voice);
    try {
      const sampleText = `สวัสดีครับ นี่คือเสียงของ ${voice} จาก Gemini Text-to-Speech ยินดีที่ได้ร่วมพูดคุยเกี่ยวกับชีวิตและความทรงจำครับ`;
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sampleText, voice }),
      });

      const data = await res.json();
      if (data.audio) {
        await globalAudioPlayer.playBase64Pcm(
          `test-${voice}`,
          data.audio,
          24000,
          playbackSpeed,
          () => setTestingVoice(null)
        );
      } else {
        setTestingVoice(null);
      }
    } catch (err) {
      console.error('Error testing voice:', err);
      setTestingVoice(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in text-white">
      <div
        className="bg-[#0D0D0D] border border-white/15 w-full max-w-lg p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl relative"
        id="voice-settings-dialog"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-white/20 bg-white/5 flex items-center justify-center text-white shrink-0">
              <Volume2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-[10px] tracking-[0.25em] uppercase text-white/40 font-mono leading-none mb-1">
                Audio Synthesis Config
              </p>
              <h2 className="text-base font-bold text-white tracking-tight">
                ตั้งค่าเสียงอ่านออกเสียง (Gemini TTS)
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/50 hover:text-white border border-white/10 bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto TTS Toggle */}
        <div className="mb-6 bg-[#141414] border border-white/10 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-white block">
              อ่านออกเสียงตอบกลับอัตโนมัติ
            </span>
            <span className="text-xs text-white/50 block mt-0.5 font-light">
              แปลงคำตอบ AI เป็นเสียงพูดทันที
            </span>
          </div>
          <button
            id="toggle-modal-autoplay"
            onClick={() => setAutoPlayTts(!autoPlayTts)}
            className={`w-12 h-6 border transition-colors relative flex items-center p-0.5 ${
              autoPlayTts ? 'bg-white border-white' : 'bg-transparent border-white/20'
            }`}
          >
            <div
              className={`w-4 h-4 transform transition-transform ${
                autoPlayTts ? 'translate-x-6 bg-black' : 'translate-x-0 bg-white/50'
              }`}
            />
          </button>
        </div>

        {/* Playback Speed */}
        <div className="mb-6">
          <label className="text-[10px] font-mono text-white/40 uppercase tracking-[0.2em] block mb-2">
            Playback Speed
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[0.8, 1.0, 1.25, 1.5].map((speed) => (
              <button
                key={speed}
                id={`speed-${speed}`}
                onClick={() => setPlaybackSpeed(speed)}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-mono border transition-all ${
                  playbackSpeed === speed
                    ? 'bg-white text-black font-bold border-white'
                    : 'bg-[#121212] text-white/70 border-white/10 hover:border-white/30 hover:text-white'
                }`}
              >
                <FastForward className="w-3 h-3" />
                <span>{speed}x</span>
              </button>
            ))}
          </div>
        </div>

        {/* Voice Selection */}
        <div>
          <label className="text-[10px] font-mono text-white/40 uppercase tracking-[0.2em] block mb-2">
            Voice Selection
          </label>

          <div className="space-y-2.5">
            {VOICES.map((v) => {
              const isSelected = selectedVoice === v.id;
              const isTesting = testingVoice === v.id;

              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedVoice(v.id)}
                  className={`p-4 border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-white text-black border-white shadow-xl'
                      : 'bg-[#121212] text-white border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-4 h-4 border flex items-center justify-center mt-0.5 ${
                        isSelected
                          ? 'border-black bg-black text-white'
                          : 'border-white/30 bg-white/5'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold tracking-tight ${isSelected ? 'text-black' : 'text-white'}`}>
                          {v.name}
                        </span>
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 border ${
                          isSelected ? 'border-black/20 bg-black/5 text-black' : 'border-white/20 bg-white/5 text-white/60'
                        }`}>
                          {v.gender}
                        </span>
                      </div>
                      <p className={`text-xs mt-1 leading-relaxed ${isSelected ? 'text-black/80 font-medium' : 'text-white/50 font-light'}`}>
                        {v.tone}
                      </p>
                    </div>
                  </div>

                  <button
                    id={`test-voice-${v.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTestVoice(v.id);
                    }}
                    disabled={isTesting}
                    className={`p-2 border transition-colors shrink-0 ml-2 ${
                      isSelected
                        ? 'border-black/20 bg-black/10 text-black hover:bg-black/20'
                        : 'border-white/15 bg-white/5 text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                    title="ทดลองฟังเสียง"
                  >
                    {isTesting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-white/40 tracking-wider">
            <Info className="w-3.5 h-3.5" />
            <span>Gemini 3.1 Flash TTS Engine</span>
          </div>

          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-white text-black font-semibold text-xs uppercase tracking-wider hover:bg-white/90 transition-colors"
          >
            ตกลง
          </button>
        </div>
      </div>
    </div>
  );
};
