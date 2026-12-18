import React from 'react';
import { Volume2, VolumeX, Sparkles, BookOpen, MessageSquareHeart, Mic, Settings } from 'lucide-react';
import { VoiceName } from '../types';

interface HeaderProps {
  activeTab: 'chat' | 'journal' | 'prompts';
  setActiveTab: (tab: 'chat' | 'journal' | 'prompts') => void;
  selectedVoice: VoiceName;
  setSelectedVoice: (voice: VoiceName) => void;
  autoPlayTts: boolean;
  setAutoPlayTts: (val: boolean) => void;
  playbackSpeed: number;
  setPlaybackSpeed: (speed: number) => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  selectedVoice,
  autoPlayTts,
  setAutoPlayTts,
  onOpenSettings,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-white/10 px-4 py-3.5 transition-colors">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Brand Title */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 border border-white/20 bg-white/5 flex items-center justify-center text-white shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-[10px] tracking-[0.3em] uppercase text-white/40 font-mono leading-none mb-1">
                Reflective Archive // Series No. 01
              </p>
              <h1 className="text-base font-bold tracking-tight text-white leading-tight">
                ชีวิต ความผิดพลาด และความทรงจำ
              </h1>
            </div>
          </div>

          <button
            onClick={onOpenSettings}
            id="open-audio-settings-mobile"
            className="sm:hidden p-2 text-white/70 hover:text-white border border-white/15 bg-white/5 transition-colors"
            title="ตั้งค่าเสียงอ่านออกเสียง"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 bg-[#121212] p-1 border border-white/10 w-full sm:w-auto justify-center">
          <button
            id="tab-chat"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
              activeTab === 'chat'
                ? 'bg-white text-black font-bold shadow-xs'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            <span>บทสนทนา</span>
          </button>

          <button
            id="tab-journal"
            onClick={() => setActiveTab('journal')}
            className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
              activeTab === 'journal'
                ? 'bg-white text-black font-bold shadow-xs'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>อนุทินบันทึก</span>
          </button>

          <button
            id="tab-prompts"
            onClick={() => setActiveTab('prompts')}
            className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
              activeTab === 'prompts'
                ? 'bg-white text-black font-bold shadow-xs'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>หัวข้อสะท้อนคิด</span>
          </button>
        </nav>

        {/* Quick Audio Controls Desktop */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            id="toggle-autoplay-tts"
            onClick={() => setAutoPlayTts(!autoPlayTts)}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs tracking-wider uppercase border transition-colors ${
              autoPlayTts
                ? 'bg-white/10 border-white/40 text-white font-medium'
                : 'bg-transparent border-white/15 text-white/40 hover:text-white/80'
            }`}
            title={autoPlayTts ? 'เปิดอ่านออกเสียงอัตโนมัติ' : 'ปิดอ่านออกเสียงอัตโนมัติ'}
          >
            {autoPlayTts ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-white animate-pulse" />
                <span>TTS ออโต้</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-white/40" />
                <span>TTS ปิด</span>
              </>
            )}
          </button>

          <button
            id="open-audio-settings-desktop"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono uppercase tracking-widest border border-white/20 bg-white/5 text-white/90 hover:bg-white/10 hover:border-white/40 transition-colors"
          >
            <Mic className="w-3.5 h-3.5 text-white/50" />
            <span>{selectedVoice}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
