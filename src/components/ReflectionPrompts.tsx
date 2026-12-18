import React, { useState } from 'react';
import { ReflectionTopic, TopicType } from '../types';
import { Sparkles, ShieldAlert, HeartHandshake, MessageSquare, Edit3, Quote as QuoteIcon } from 'lucide-react';

interface ReflectionPromptsProps {
  topics: ReflectionTopic[];
  onSelectPrompt: (prompt: string, topic: TopicType, mode: 'chat' | 'journal') => void;
}

export const ReflectionPrompts: React.FC<ReflectionPromptsProps> = ({
  topics,
  onSelectPrompt,
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<TopicType>('life');

  const getTopicIcon = (id: TopicType) => {
    switch (id) {
      case 'life':
        return <Sparkles className="w-4 h-4 text-white" />;
      case 'mistakes':
        return <ShieldAlert className="w-4 h-4 text-white" />;
      case 'memories':
        return <HeartHandshake className="w-4 h-4 text-white" />;
    }
  };

  const activeTopic = topics.find((t) => t.id === selectedTopicId) || topics[0];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-16 text-white">
      {/* Editorial Bold Header Section */}
      <div className="bg-[#0D0D0D] p-8 border border-white/10 relative overflow-hidden">
        <div className="absolute right-6 top-4 opacity-5 pointer-events-none text-right">
          <p className="text-[140px] font-extrabold tracking-tighter leading-none select-none">
            ARCHIVE
          </p>
        </div>

        <div className="relative z-10 max-w-2xl">
          <p className="text-[10px] tracking-[0.3em] uppercase text-white/40 font-mono mb-2">
            Section 03 // Guided Prompts
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
            หัวข้อสะท้อนคิด ทบทวน และบันทึก
          </h2>
          <p className="text-sm text-white/60 leading-relaxed font-light">
            เลือกคำถามเพื่อเริ่มเปิดบทสนทนากับมิตรร่วมคิด AI หรือบันทึกความรู้สึกไว้ฟังเสียงอ่าน (Gemini TTS)
          </p>
        </div>
      </div>

      {/* Hero Typography Topic Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topics.map((topic, index) => {
          const isActive = selectedTopicId === topic.id;
          return (
            <button
              key={topic.id}
              id={`topic-tab-${topic.id}`}
              onClick={() => setSelectedTopicId(topic.id)}
              className={`group p-6 text-left transition-all border relative overflow-hidden flex flex-col justify-between ${
                isActive
                  ? 'bg-white text-black border-white shadow-xl'
                  : 'bg-[#101010] text-white border-white/10 hover:border-white/30 hover:bg-[#141414]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`text-xs font-mono uppercase tracking-widest ${
                      isActive ? 'text-black/60' : 'text-white/40'
                    }`}
                  >
                    0{index + 1} / Topic
                  </span>
                  <div
                    className={`p-2 border ${
                      isActive ? 'border-black/20 bg-black/5 text-black' : 'border-white/20 bg-white/5 text-white'
                    }`}
                  >
                    {getTopicIcon(topic.id)}
                  </div>
                </div>

                <h3
                  className={`text-2xl sm:text-3xl font-extrabold tracking-tighter mb-2 ${
                    isActive ? 'text-black' : 'text-white'
                  }`}
                >
                  {topic.title}
                </h3>

                <p
                  className={`text-xs leading-relaxed ${
                    isActive ? 'text-black/70 font-medium' : 'text-white/50 font-light'
                  }`}
                >
                  {topic.description}
                </p>
              </div>

              <div
                className={`mt-6 h-[2px] w-full transition-all duration-300 ${
                  isActive ? 'bg-black' : 'bg-white/10 group-hover:bg-white/40'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Active Prompts Card Grid */}
      {activeTopic && (
        <div className="bg-[#0D0D0D] border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] tracking-[0.25em] uppercase text-white/40 font-mono mb-1">
                Questions Collection
              </p>
              <h3 className="text-xl font-bold tracking-tight text-white">
                คำถามนำคิดเรื่อง {activeTopic.title}
              </h3>
            </div>
            <span className="text-xs font-mono uppercase tracking-widest text-white/50 bg-white/5 px-3 py-1 border border-white/10 self-start sm:self-center">
              {activeTopic.prompts.length} Prompts
            </span>
          </div>

          <div className="grid gap-4">
            {activeTopic.prompts.map((prompt, idx) => (
              <div
                key={idx}
                className="p-5 border border-white/10 bg-[#121212] hover:border-white/30 hover:bg-[#161616] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="flex items-start gap-4 flex-1">
                  <span className="text-xs font-mono text-white/30 bg-white/5 w-7 h-7 flex items-center justify-center shrink-0 border border-white/10 mt-0.5">
                    0{idx + 1}
                  </span>
                  <p className="text-sm sm:text-base font-light text-white/90 leading-relaxed italic">
                    "{prompt}"
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    id={`prompt-chat-${activeTopic.id}-${idx}`}
                    onClick={() => onSelectPrompt(prompt, activeTopic.id, 'chat')}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wider uppercase bg-white text-black hover:bg-white/90 transition-colors shadow-xs"
                    title="เริ่มสนทนากับ AI"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>เริ่มสนทนา</span>
                  </button>

                  <button
                    id={`prompt-journal-${activeTopic.id}-${idx}`}
                    onClick={() => onSelectPrompt(prompt, activeTopic.id, 'journal')}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wider uppercase border border-white/20 bg-white/5 text-white hover:bg-white/10 transition-colors"
                    title="เขียนลงอนุทิน"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-white/60" />
                    <span>เขียนอนุทิน</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
