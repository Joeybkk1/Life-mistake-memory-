import React, { useState } from 'react';
import { Quote, VoiceName } from '../types';
import { Volume2, Loader2, Sparkles, Quote as QuoteIcon } from 'lucide-react';
import { globalAudioPlayer } from '../utils/audio';

interface WisdomCardProps {
  quotes: Quote[];
  selectedVoice: VoiceName;
  playbackSpeed: number;
}

export const WisdomCard: React.FC<WisdomCardProps> = ({
  quotes,
  selectedVoice,
  playbackSpeed,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingTts, setIsLoadingLoadingTts] = useState(false);

  if (!quotes || quotes.length === 0) return null;

  const currentQuote = quotes[currentIndex];

  const handleNextQuote = () => {
    globalAudioPlayer.stop();
    setIsPlaying(false);
    setCurrentIndex((prev) => (prev + 1) % quotes.length);
  };

  const handlePlayQuoteTts = async () => {
    if (isPlaying) {
      globalAudioPlayer.stop();
      setIsPlaying(false);
      return;
    }

    setIsLoadingLoadingTts(true);
    try {
      const textToRead = `${currentQuote.quote} - ${currentQuote.author}`;
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToRead, voice: selectedVoice }),
      });

      const data = await res.json();
      if (data.audio) {
        setIsPlaying(true);
        await globalAudioPlayer.playBase64Pcm(
          `quote-${currentIndex}`,
          data.audio,
          24000,
          playbackSpeed,
          () => setIsPlaying(false)
        );
      }
    } catch (err) {
      console.error('Error in quote TTS:', err);
    } finally {
      setIsLoadingLoadingTts(false);
    }
  };

  return (
    <div className="bg-[#0D0D0D] text-white p-5 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 my-6 shadow-2xl relative overflow-hidden">
      <div className="absolute right-0 top-0 text-[100px] font-bold text-white/[0.02] pointer-events-none select-none tracking-tighter leading-none -mt-4">
        WISDOM
      </div>

      <div className="flex items-start gap-4 flex-1 z-10">
        <div className="p-2 border border-white/15 bg-white/5 text-white/80 shrink-0 mt-0.5">
          <QuoteIcon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-[10px] tracking-[0.25em] uppercase text-white/40 font-mono mb-1">
            Wisdom Quote // 0{currentIndex + 1}
          </p>
          <p className="text-sm font-light italic text-white/90 leading-relaxed">
            "{currentQuote.quote}"
          </p>
          <p className="text-xs text-white/50 font-mono mt-1 tracking-wider uppercase">
            — {currentQuote.author}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center z-10">
        <button
          id="play-quote-tts"
          onClick={handlePlayQuoteTts}
          disabled={isLoadingTts}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase border transition-all ${
            isPlaying
              ? 'bg-white text-black border-white'
              : 'bg-white/5 hover:bg-white/10 border-white/20 text-white/90'
          }`}
        >
          {isLoadingTts ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
          <span>{isPlaying ? 'กำลังอ่าน' : 'ฟังข้อคิด'}</span>
        </button>

        <button
          id="next-quote-btn"
          onClick={handleNextQuote}
          className="p-2 bg-white/5 hover:bg-white/10 border border-white/15 text-white/70 hover:text-white transition-colors text-xs"
          title="สลับข้อคิดถัดไป"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
