import React, { useState, useEffect, useRef } from 'react';
import { JournalEntry, TopicType, VoiceName } from '../types';
import {
  BookOpen,
  Plus,
  Volume2,
  Trash2,
  Download,
  Play,
  Pause,
  Loader2,
  Save,
  Search,
  Sparkles,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Tag,
  Mic,
  MicOff,
  X
} from 'lucide-react';
import { globalAudioPlayer, pcmBase64ToWavBlob } from '../utils/audio';

const PRESET_TAGS = ['ความสำเร็จ', 'ความผิดพลาด', 'บทเรียน', 'ความทรงจำ', 'ความสุข', 'เป้าหมาย'];

interface JournalEditorProps {
  initialPrompt?: string;
  initialTopic?: TopicType;
  selectedVoice: VoiceName;
  playbackSpeed: number;
}

export const JournalEditor: React.FC<JournalEditorProps> = ({
  initialPrompt,
  initialTopic = 'life',
  selectedVoice,
  playbackSpeed,
}) => {
  const [entries, setEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem('reflection_journal_entries');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeTopic, setActiveTopic] = useState<TopicType>(initialTopic);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['ความทรงจำ']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [promptQuestion, setPromptQuestion] = useState(initialPrompt || '');
  const [isGeneratingTts, setIsGeneratingTts] = useState(false);
  const [currentAudioBase64, setCurrentAudioBase64] = useState<string | null>(null);
  const [playingEntryId, setPlayingEntryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTopic, setFilterTopic] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Speech Recognition state
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Audio Sound Recording state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioRecordDuration, setAudioRecordDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<any>(null);

  const handleStartAudioRecording = async () => {
    setSpeechError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const pureBase64 = base64data.includes(',') ? base64data.split(',')[1] : base64data;
          setCurrentAudioBase64(pureBase64);
          setStatusMessage('อัดเสียงสดเรียบร้อยแล้ว แนบไฟล์เสียงลงในอนุทินนี้');
          setTimeout(() => setStatusMessage(null), 3500);
        };
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecordingAudio(true);
      setAudioRecordDuration(0);
      recordTimerRef.current = setInterval(() => {
        setAudioRecordDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Failed to access microphone:', err);
      setSpeechError('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตการใช้งานในเบราว์เซอร์');
    }
  };

  const handleStopAudioRecording = () => {
    if (mediaRecorderRef.current && isRecordingAudio) {
      mediaRecorderRef.current.stop();
      setIsRecordingAudio(false);
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
      }
    }
  };

  useEffect(() => {
    if (initialPrompt) {
      setPromptQuestion(initialPrompt);
    }
    if (initialTopic) {
      setActiveTopic(initialTopic);
      if (initialTopic === 'mistakes' && !selectedTags.includes('ความผิดพลาด')) {
        setSelectedTags(['ความผิดพลาด', 'บทเรียน']);
      } else if (initialTopic === 'memories' && !selectedTags.includes('ความทรงจำ')) {
        setSelectedTags(['ความทรงจำ']);
      } else if (initialTopic === 'life' && !selectedTags.includes('บทเรียน')) {
        setSelectedTags(['ความสำเร็จ', 'บทเรียน']);
      }
    }
  }, [initialPrompt, initialTopic]);

  useEffect(() => {
    try {
      localStorage.setItem('reflection_journal_entries', JSON.stringify(entries));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }, [entries]);

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim();
    if (trimmed && !selectedTags.includes(trimmed)) {
      setSelectedTags([...selectedTags, trimmed]);
      setCustomTagInput('');
    }
  };

  // Speech Recognition toggler
  const handleToggleListening = () => {
    setSpeechError(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('เบราว์เซอร์นี้ยังไม่รองรับการพิมพ์ด้วยเสียง (Speech API)');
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

      const initialText = content;

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        setContent(initialText ? `${initialText} ${transcript.trim()}` : transcript.trim());
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError('กรุณาอนุญาตให้ใช้งานไมโครโฟนในเบราว์เซอร์เพื่อรับเสียง');
        } else if (event.error !== 'no-speech') {
          setSpeechError(`เกิดข้อผิดพลาดจากไมโครโฟน: ${event.error}`);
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

  const handleGenerateTtsForDraft = async () => {
    if (!content.trim()) return;

    setIsGeneratingTts(true);
    setStatusMessage(null);
    try {
      const textToRead = title ? `${title}. ${content}` : content;
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToRead, voice: selectedVoice }),
      });

      const data = await res.json();
      if (data.audio) {
        setCurrentAudioBase64(data.audio);
        setStatusMessage('สร้างเสียงอ่านเรียบร้อยแล้ว!');
        // Automatically play
        await globalAudioPlayer.playBase64Pcm(
          'draft-audio',
          data.audio,
          24000,
          playbackSpeed,
          () => setPlayingEntryId(null)
        );
        setPlayingEntryId('draft-audio');
      } else {
        setStatusMessage(data.error || 'ไม่สามารถสร้างเสียงได้');
      }
    } catch (err: any) {
      setStatusMessage('เกิดข้อผิดพลาดในการเชื่อมต่อ TTS');
    } finally {
      setIsGeneratingTts(false);
    }
  };

  const handleSaveEntry = () => {
    if (!content.trim()) return;

    const newEntry: JournalEntry = {
      id: Date.now().toString(),
      topic: activeTopic,
      title: title.trim() || 'บันทึกสะท้อนคิด',
      content: content.trim(),
      tags: selectedTags.length > 0 ? selectedTags : ['ความทรงจำ'],
      promptQuestion: promptQuestion || undefined,
      createdAt: new Date().toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      audioBase64: currentAudioBase64 || undefined,
      voiceUsed: selectedVoice,
    };

    setEntries([newEntry, ...entries]);
    setTitle('');
    setContent('');
    setPromptQuestion('');
    setCurrentAudioBase64(null);
    setStatusMessage('บันทึกเรื่องราวเรียบร้อยแล้ว');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter((e) => e.id !== id));
    if (playingEntryId === id) {
      globalAudioPlayer.stop();
      setPlayingEntryId(null);
    }
  };

  const handlePlayEntryAudio = async (entry: JournalEntry) => {
    if (!entry.audioBase64) return;

    if (playingEntryId === entry.id) {
      globalAudioPlayer.stop();
      setPlayingEntryId(null);
      return;
    }

    setPlayingEntryId(entry.id);
    await globalAudioPlayer.playBase64Pcm(
      entry.id,
      entry.audioBase64,
      24000,
      playbackSpeed,
      () => setPlayingEntryId(null)
    );
  };

  const handleDownloadWav = (base64Audio: string, filename: string) => {
    const blob = pcmBase64ToWavBlob(base64Audio, 24000);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.wav`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Collect all unique tags for filter dropdown
  const allUniqueTags = Array.from(
    new Set([...PRESET_TAGS, ...entries.flatMap((e) => e.tags || [])])
  );

  const filteredEntries = entries.filter((entry) => {
    const matchesTopic = filterTopic === 'all' || entry.topic === filterTopic;
    const matchesTag =
      filterTag === 'all' || (entry.tags && entry.tags.includes(filterTag));
    const matchesSearch =
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.tags && entry.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));
    return matchesTopic && matchesTag && matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-16 text-white">
      {/* Editor Box */}
      <div className="bg-[#0D0D0D] border border-white/10 p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-white/20 bg-white/5 flex items-center justify-center text-white shrink-0">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-[10px] tracking-[0.25em] uppercase text-white/40 font-mono leading-none mb-1">
                Reflection & Memory Archive
              </p>
              <h2 className="text-base font-bold text-white">
                บันทึกความทรงจำและบทเรียนชีวิต
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-[#141414] p-1 border border-white/10">
            {(['life', 'mistakes', 'memories'] as TopicType[]).map((t) => (
              <button
                key={t}
                id={`journal-topic-${t}`}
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
        </div>

        {promptQuestion && (
          <div className="bg-[#141414] border border-white/15 p-4 text-xs text-white/80 font-mono flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-white shrink-0 mt-0.5" />
            <div>
              <span className="text-white/40 uppercase tracking-widest block mb-0.5">Prompt Question:</span>
              <span className="italic text-white">"{promptQuestion}"</span>
            </div>
          </div>
        )}

        {/* Title Input & Microphone Dictation Button */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            id="journal-title-input"
            placeholder="ชื่อเรื่องหรือหัวข้อบันทึกความทรงจำ..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 px-5 py-3 border border-white/15 bg-[#121212] text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50 transition-all font-light"
          />

          <button
            id="mic-dictate-btn"
            type="button"
            onClick={handleToggleListening}
            className={`px-4 py-3 border transition-all flex items-center gap-2 shrink-0 ${
              isListening
                ? 'bg-red-600 border-red-500 text-white animate-pulse'
                : 'bg-[#121212] border-white/15 text-white/70 hover:text-white hover:border-white/40'
            }`}
            title={isListening ? 'กดเพื่อหยุดการบันทึกเสียง' : 'กดปุ่มไมโครโฟนเพื่อพูดแทนการพิมพ์'}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                <span className="text-xs font-mono uppercase tracking-wider hidden sm:inline">กำลังฟัง...</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-white" />
                <span className="text-xs font-mono uppercase tracking-wider hidden sm:inline">พูดแทนพิมพ์</span>
              </>
            )}
          </button>
        </div>

        {isListening && (
          <div className="bg-red-950/40 border border-red-500/40 p-3 text-xs font-mono text-red-200 flex items-center gap-2 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>ระบบกำลังฟังเสียงภาษาไทยของคุณ... พูดเรื่องราวได้เลย</span>
          </div>
        )}

        {speechError && (
          <div className="bg-amber-950/40 border border-amber-500/40 p-3 text-xs font-mono text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}

        <textarea
          id="journal-content-input"
          rows={5}
          placeholder="ร้อยเรียงเรื่องราว ความรู้สึก หรือพูดผ่านไมโครโฟนได้ที่นี่..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full px-5 py-4 border border-white/15 bg-[#121212] text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50 transition-all font-light resize-y leading-relaxed"
        />

        {/* Tags Selector & Custom Tag Input */}
        <div className="space-y-2 pt-1 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-white/50 mb-1">
            <Tag className="w-3.5 h-3.5" />
            <span>แท็กจัดหมวดหมู่บันทึก (Tags):</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_TAGS.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border transition-all ${
                    isSelected
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-[#121212] text-white/60 border-white/15 hover:border-white/40 hover:text-white'
                  }`}
                >
                  {isSelected ? `✓ ${tag}` : `+ ${tag}`}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              placeholder="เพิ่มแท็กที่กำหนดเอง..."
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTag();
                }
              }}
              className="px-3 py-1.5 border border-white/15 bg-[#121212] text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/40 font-mono w-48"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              className="px-3 py-1.5 border border-white/20 bg-white/5 text-xs font-mono uppercase tracking-wider text-white hover:bg-white/10 transition-colors"
            >
              เพิ่มแท็ก
            </button>
          </div>

          {selectedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-mono text-white/40 uppercase">แท็กที่เลือก:</span>
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 border border-white/30 bg-white/10 text-white text-[11px] font-mono"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="hover:text-red-400 ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Action Controls for Draft */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Direct Microphone Audio Sound Recorder */}
            {!isRecordingAudio ? (
              <button
                id="record-sound-btn"
                type="button"
                onClick={handleStartAudioRecording}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-mono uppercase tracking-wider border border-white/20 bg-white/5 hover:bg-white/10 text-white transition-colors"
                title="อัดเสียงสดจากไมโครโฟนลงในอนุทิน"
              >
                <Mic className="w-4 h-4 text-rose-400" />
                <span>อัดเสียงสด</span>
              </button>
            ) : (
              <button
                id="stop-record-sound-btn"
                type="button"
                onClick={handleStopAudioRecording}
                className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-mono uppercase tracking-wider border border-red-500 bg-red-600 text-white animate-pulse"
              >
                <MicOff className="w-4 h-4" />
                <span>หยุดอัด ({Math.floor(audioRecordDuration / 60)}:{(audioRecordDuration % 60).toString().padStart(2, '0')})</span>
              </button>
            )}

            <button
              id="generate-tts-draft"
              onClick={handleGenerateTtsForDraft}
              disabled={isGeneratingTts || !content.trim()}
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wider uppercase bg-white text-black hover:bg-white/90 disabled:opacity-40 transition-colors"
            >
              {isGeneratingTts ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังแปลงเสียง...</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>ฟังเสียงอ่าน (Gemini TTS)</span>
                </>
              )}
            </button>

            {currentAudioBase64 && (
              <button
                id="download-draft-audio"
                onClick={() =>
                  handleDownloadWav(
                    currentAudioBase64,
                    title ? title : 'journal-reflection'
                  )
                }
                className="p-2.5 border border-white/20 bg-white/5 hover:bg-white/10 text-white transition-colors"
                title="ดาวน์โหลดไฟล์เสียง (.wav)"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              id="save-journal-entry"
              onClick={handleSaveEntry}
              disabled={!content.trim()}
              className="flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold tracking-wider uppercase border border-white/30 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40 transition-colors w-full sm:w-auto"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกอนุทิน</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="text-xs font-mono text-white bg-white/10 p-3 border border-white/20 flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* Journal Saved Entries History */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight">
              อนุทินบันทึกของคุณ ({filteredEntries.length}/{entries.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                placeholder="ค้นหาอนุทิน / แท็ก..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 border border-white/15 bg-[#121212] text-xs text-white focus:outline-none focus:border-white/40 w-36 sm:w-44 font-mono"
              />
            </div>

            {/* Filter Topic */}
            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              className="px-3 py-1.5 border border-white/15 bg-[#121212] text-xs text-white focus:outline-none focus:border-white/40 font-mono"
            >
              <option value="all" className="bg-[#121212] text-white">หมวดหมู่ทั้งหมด</option>
              <option value="life" className="bg-[#121212] text-white">ชีวิต</option>
              <option value="mistakes" className="bg-[#121212] text-white">ความผิดพลาด</option>
              <option value="memories" className="bg-[#121212] text-white">ความทรงจำ</option>
            </select>

            {/* Filter Tag */}
            <select
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="px-3 py-1.5 border border-white/15 bg-[#121212] text-xs text-white focus:outline-none focus:border-white/40 font-mono"
            >
              <option value="all" className="bg-[#121212] text-white">แท็กทั้งหมด</option>
              {allUniqueTags.map((tag) => (
                <option key={tag} value={tag} className="bg-[#121212] text-white">
                  #{tag}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="text-center py-12 bg-[#0D0D0D] border border-dashed border-white/15 p-8">
            <BookOpen className="w-8 h-8 text-white/30 mx-auto mb-3" />
            <p className="text-sm font-mono text-white/60">
              ยังไม่มีบันทึกอนุทินที่ตรงตามเงื่อนไขการค้นหา
            </p>
            <p className="text-xs text-white/40 font-mono mt-1">
              เริ่มเขียนบันทึกความทรงจำหรือบทเรียนชีวิตของคุณได้ที่ด้านบน
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredEntries.map((entry) => {
              const isPlaying = playingEntryId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="bg-[#0D0D0D] border border-white/10 p-6 hover:border-white/25 transition-all space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 border border-white/20 bg-white/5 text-white/80">
                          {entry.topic === 'life' && 'ชีวิต'}
                          {entry.topic === 'mistakes' && 'ความผิดพลาด'}
                          {entry.topic === 'memories' && 'ความทรงจำ'}
                        </span>

                        {entry.tags && entry.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border border-white/15 bg-white/10 text-white/90"
                          >
                            #{tag}
                          </span>
                        ))}

                        <span className="text-xs text-white/40 flex items-center gap-1 font-mono ml-auto sm:ml-0">
                          <Calendar className="w-3 h-3 text-white/30" />
                          {entry.createdAt}
                        </span>
                      </div>

                      <h4 className="text-lg font-bold text-white tracking-tight">
                        {entry.title}
                      </h4>
                    </div>

                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      className="p-1.5 text-white/40 hover:text-white border border-white/10 hover:border-white/30 bg-white/5 transition-colors"
                      title="ลบบันทึก"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {entry.promptQuestion && (
                    <p className="text-xs font-mono text-white/70 bg-white/5 p-3 border border-white/10">
                      <strong className="text-white/40 uppercase">Prompt:</strong> "{entry.promptQuestion}"
                    </p>
                  )}

                  <p className="text-sm font-light text-white/80 whitespace-pre-wrap leading-relaxed">
                    {entry.content}
                  </p>

                  {/* Audio player if audio available for entry */}
                  {entry.audioBase64 && (
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          id={`play-entry-${entry.id}`}
                          onClick={() => handlePlayEntryAudio(entry)}
                          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider border transition-colors ${
                            isPlaying
                              ? 'bg-white text-black font-bold border-white'
                              : 'bg-white/5 border-white/20 text-white hover:bg-white/10'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="w-3.5 h-3.5 fill-current" />
                              <span>กำลังเล่นเสียง...</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>ฟังเสียงอ่าน ({entry.voiceUsed || 'Kore'})</span>
                            </>
                          )}
                        </button>
                      </div>

                      <button
                        onClick={() =>
                          handleDownloadWav(entry.audioBase64!, entry.title)
                        }
                        className="p-1.5 text-white/50 hover:text-white text-xs font-mono flex items-center gap-1 transition-colors"
                        title="ดาวน์โหลดไฟล์ WAV"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.WAV</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

