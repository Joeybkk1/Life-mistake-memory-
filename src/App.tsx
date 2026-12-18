import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ChatCompanion } from './components/ChatCompanion';
import { JournalEditor } from './components/JournalEditor';
import { ReflectionPrompts } from './components/ReflectionPrompts';
import { WisdomCard } from './components/WisdomCard';
import { VoiceSettingsModal } from './components/VoiceSettingsModal';
import { ReflectionTopic, Quote, TopicType, VoiceName } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'journal' | 'prompts'>('chat');
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>('Kore');
  const [autoPlayTts, setAutoPlayTts] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [selectedPrompt, setSelectedPrompt] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<TopicType>('life');

  const [topics, setTopics] = useState<ReflectionTopic[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    fetch('/api/reflections')
      .then((res) => res.json())
      .then((data) => {
        if (data.topics) setTopics(data.topics);
        if (data.quotes) setQuotes(data.quotes);
      })
      .catch((err) => console.error('Error loading reflections:', err));
  }, []);

  const handleSelectPrompt = (
    prompt: string,
    topic: TopicType,
    targetMode: 'chat' | 'journal'
  ) => {
    setSelectedPrompt(prompt);
    setSelectedTopic(topic);
    setActiveTab(targetMode);
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F4F4F4] flex flex-col font-sans selection:bg-white selection:text-black relative overflow-x-hidden">
      {/* Background Large Typographic Watermarks */}
      <div className="fixed -left-12 top-24 text-[260px] sm:text-[360px] font-extrabold tracking-tighter leading-none text-white/[0.015] pointer-events-none select-none z-0">
        LIFE
      </div>
      <div className="fixed -right-12 bottom-12 text-[200px] sm:text-[300px] font-extrabold tracking-tighter leading-none text-white/[0.015] pointer-events-none select-none z-0">
        MEMORY
      </div>

      {/* Top Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedVoice={selectedVoice}
        setSelectedVoice={setSelectedVoice}
        autoPlayTts={autoPlayTts}
        setAutoPlayTts={setAutoPlayTts}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 sm:py-6 relative z-10">
        {/* Top Quotes Bar */}
        {quotes.length > 0 && (
          <WisdomCard
            quotes={quotes}
            selectedVoice={selectedVoice}
            playbackSpeed={playbackSpeed}
          />
        )}

        {/* Tab Views */}
        {activeTab === 'chat' && (
          <ChatCompanion
            initialPrompt={selectedPrompt}
            initialTopic={selectedTopic}
            selectedVoice={selectedVoice}
            autoPlayTts={autoPlayTts}
            playbackSpeed={playbackSpeed}
          />
        )}

        {activeTab === 'journal' && (
          <JournalEditor
            initialPrompt={selectedPrompt}
            initialTopic={selectedTopic}
            selectedVoice={selectedVoice}
            playbackSpeed={playbackSpeed}
          />
        )}

        {activeTab === 'prompts' && (
          <ReflectionPrompts
            topics={topics}
            onSelectPrompt={handleSelectPrompt}
          />
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-white/10 py-6 px-6 bg-[#0A0A0A] text-center text-xs text-white/40 font-mono uppercase tracking-widest relative z-10">
        <p>
          Reflective Archive // ชีวิต ความผิดพลาด และความทรงจำ — Gemini 3.6 Flash & 3.1 Flash Audio TTS
        </p>
      </footer>

      {/* Voice Settings Dialog */}
      <VoiceSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        selectedVoice={selectedVoice}
        setSelectedVoice={setSelectedVoice}
        autoPlayTts={autoPlayTts}
        setAutoPlayTts={setAutoPlayTts}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
      />
    </div>
  );
}
