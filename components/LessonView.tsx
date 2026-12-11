import React, { useState, useEffect } from 'react';
import { Level } from '../types';
import { generateLessonContent, chatWithTutor, speakText, generateLessonImage } from '../services/geminiService';
import { Quiz } from './Quiz';
import { Tools } from './Tools';
import { Play, MessageCircle, BookOpen, PenTool, ArrowRight, Loader2, Volume2, ChevronLeft } from 'lucide-react';

interface LessonViewProps {
  level: Level;
  topic: string;
  onBack: () => void;
}

// Helper: Decode base64 to Uint8Array
function base64ToBytes(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper: Convert raw PCM (Int16) to AudioBuffer (Float32)
function pcmToAudioBuffer(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): AudioBuffer {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const LessonView: React.FC<LessonViewProps> = ({ level, topic, onBack }) => {
  const [activeTab, setActiveTab] = useState<'learn' | 'visuals' | 'chat' | 'create' | 'quiz'>('learn');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Chat State
  const [messages, setMessages] = useState<{role: 'user'|'model', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Visuals State
  const [visualUrl, setVisualUrl] = useState<string | null>(null);
  const [visualLoading, setVisualLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const text = await generateLessonContent(level, topic);
        setContent(text || "Error loading lesson.");
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    init();
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, topic]);

  const handleTTS = async () => {
    if (!content) return;
    try {
        const textToSpeak = content.slice(0, 300).replace(/[#*`]/g, '');
        const audioData = await speakText(textToSpeak);
        
        if (audioData) {
             const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
             const audioContext = new AudioContextClass({ sampleRate: 24000 });
             
             const pcmBytes = base64ToBytes(audioData);
             const audioBuffer = pcmToAudioBuffer(pcmBytes, audioContext, 24000, 1);
             
             const source = audioContext.createBufferSource();
             source.buffer = audioBuffer;
             source.connect(audioContext.destination);
             source.start(0);
        }
    } catch (e) {
        console.error("TTS Error", e);
    }
  };

  const handleChat = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setChatLoading(true);

    try {
      const history = messages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
      }));
      
      const response = await chatWithTutor(history, userMsg, level);
      setMessages(prev => [...prev, { role: 'model', text: response || "I'm having trouble thinking right now." }]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  };

  const handleLoadVisual = async () => {
      setVisualUrl(null);
      setVisualLoading(true);
      try {
        const url = await generateLessonImage(`Educational illustration for: ${topic} in a ${level} style`, "16:9");
        if (url) setVisualUrl(url);
      } catch (error) {
        console.error("Visual gen error", error);
      } finally {
        setVisualLoading(false);
      }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <Loader2 className="animate-spin w-10 h-10 text-blue-600 mb-2" />
        <p className="text-xs text-gray-500 font-mono">Curating dynamic study plan...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm px-4 py-3 flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-2 sm:gap-4 overflow-hidden">
            <button 
              onClick={onBack} 
              className="text-gray-500 hover:text-gray-800 p-1 rounded-full hover:bg-gray-100 transition-colors shrink-0"
              title="Back"
            >
              <ChevronLeft size={22} />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-gray-800 truncate capitalize">{topic.replace(/-/g, ' ')}</h1>
        </div>
        <div className="shrink-0 flex ml-2">
           <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] sm:text-xs font-bold rounded-full">{level}</span>
        </div>
      </header>

      {/* Navigation (Horizontally scrollable and hides scrollbars on small screens) */}
      <nav className="bg-white border-b flex gap-1 sm:gap-3 p-1.5 sticky top-[49px] sm:top-[53px] z-10 overflow-x-auto whitespace-nowrap scrollbar-none justify-start sm:justify-center px-4">
        {[
          { id: 'learn', icon: BookOpen, label: 'Theory' },
          { id: 'visuals', icon: Play, label: 'Visuals' },
          { id: 'chat', icon: MessageCircle, label: 'AI Tutor' },
          { id: 'create', icon: PenTool, label: 'Create' },
          { id: 'quiz', icon: ArrowRight, label: 'Quiz' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as any)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all text-xs sm:text-sm font-semibold shrink-0 cursor-pointer ${
              activeTab === item.id 
                ? 'bg-blue-600 text-white shadow-sm scale-105' 
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
            }`}
          >
            <item.icon size={15} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className="flex-grow max-w-4xl w-full mx-auto p-4 sm:p-6 flex flex-col justify-start">
        
        {activeTab === 'learn' && (
          <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in flex-grow">
             <div className="flex justify-between items-start gap-4 mb-4 sm:mb-6">
                <h2 className="text-xl sm:text-3xl font-display font-bold text-gray-900 leading-snug">Today's Lesson</h2>
                <button 
                  onClick={handleTTS} 
                  title="Listen to lesson key note"
                  className="p-2 sm:p-3 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors shrink-0"
                >
                    <Volume2 size={20} />
                </button>
             </div>
            <div className="prose prose-sm sm:prose-base text-gray-700 leading-relaxed space-y-4">
              {content.split('\n').filter(Boolean).map((line, i) => (
                <p key={i} className="mb-2 sm:mb-4">{line}</p>
              ))}
            </div>
          </div>
        )}
 
        {activeTab === 'visuals' && (
           <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 text-center space-y-6 animate-fade-in">
                <h3 className="text-xl sm:text-2xl font-bold text-gray-800">AI Visual Aid</h3>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">Generate a descriptive high-quality educational image to visualize "{topic}" intuitively.</p>
                
                {visualLoading ? (
                  <div className="flex flex-col items-center justify-center p-12 space-y-3">
                    <Loader2 className="animate-spin text-purple-600 w-8 h-8" />
                    <p className="text-xs text-gray-400 font-mono">Gemini Pro Image is crafting visual elements...</p>
                  </div>
                ) : !visualUrl ? (
                    <button 
                        onClick={handleLoadVisual} 
                        className="bg-purple-600 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold shadow-md hover:bg-purple-700 transition-all flex items-center gap-2 mx-auto text-sm sm:text-base"
                    >
                       <Play size={18} /> Generate Visual
                    </button>
                ) : (
                    <div className="space-y-4 max-w-lg mx-auto">
                         <img src={visualUrl} alt="Lesson aid" className="w-full rounded-xl shadow-sm border" />
                         <button onClick={handleLoadVisual} className="text-xs sm:text-sm text-blue-600 hover:underline">Regenerate Visual</button>
                    </div>
                )}
           </div>
        )}

        {activeTab === 'chat' && (
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 flex flex-col h-[480px] sm:h-[600px] animate-fade-in">
            <div className="p-4 border-b bg-gray-50 rounded-t-2xl flex justify-between items-center">
              <h3 className="font-bold text-xs sm:text-sm text-gray-700">Chat with {level === Level.BEGINNER ? 'Mr. Fuzzy' : level === Level.INTERMEDIATE ? 'Chad' : 'Professor Sterling'}</h3>
              <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping"></span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs sm:text-sm">
              {messages.length === 0 && (
                <div className="text-center py-6 text-gray-400 text-xs sm:text-sm">
                  Say Hello to start your interactive conversations practice!
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 sm:p-4 rounded-2xl leading-relaxed ${
                    m.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-none shadow-sm' 
                      : 'bg-gray-100 text-gray-800 rounded-bl-none border'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex items-center gap-2 text-gray-400 text-xs font-mono ml-1">
                  <Loader2 className="animate-spin w-3.5 h-3.5 text-blue-500" />
                  Thinking...
                </div>
              )}
            </div>

            <div className="p-3 border-t flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                placeholder="Talk with the AI tutor..."
                className="flex-grow border rounded-full px-4 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-800"
              />
              <button 
                onClick={handleChat} 
                disabled={chatLoading} 
                title="Send"
                className="bg-blue-600 text-white p-2.5 rounded-full hover:bg-blue-700 disabled:opacity-40 transition-colors flex items-center justify-center shrink-0"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'create' && (
            <Tools />
        )}

        {activeTab === 'quiz' && (
          <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in flex-grow">
            <Quiz topic={topic} level={level} onComplete={onBack} />
          </div>
        )}

      </main>
    </div>
  );
};
