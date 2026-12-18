export type TopicType = 'life' | 'mistakes' | 'memories';

export type VoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface VoiceInfo {
  id: VoiceName;
  name: string;
  gender: string;
  tone: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  topic?: TopicType;
  audioBase64?: string;
  mimeType?: string;
  isGeneratingAudio?: boolean;
}

export interface JournalEntry {
  id: string;
  topic: TopicType;
  title: string;
  content: string;
  createdAt: string;
  tags?: string[];
  promptQuestion?: string;
  audioBase64?: string;
  mimeType?: string;
  voiceUsed?: VoiceName;
}

export interface ReflectionTopic {
  id: TopicType;
  title: string;
  icon: string;
  description: string;
  prompts: string[];
}

export interface Quote {
  quote: string;
  author: string;
}
