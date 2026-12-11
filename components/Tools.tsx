import React, { useState } from 'react';
import { generateLessonImage, generateVeoVideo, editImageParams, analyzeVideo } from '../services/geminiService';
import { Loader2, Image as ImageIcon, Video, Wand2, Upload } from 'lucide-react';

export const Tools: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<'image' | 'video' | 'edit' | 'analyze'>('image');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleGenerate = async () => {
    if (!prompt && mode !== 'analyze') return;
    if (mode === 'analyze' && !selectedFile) return;

    setLoading(true);
    setResult(null);

    try {
      let res: string | null = null;

      if (mode === 'image') {
        res = await generateLessonImage(prompt, '16:9');
      } else if (mode === 'video') {
        res = await generateVeoVideo(prompt);
      } else if (mode === 'edit' && selectedFile) {
         const reader = new FileReader();
         reader.readAsDataURL(selectedFile);
         await new Promise(r => reader.onload = r);
         if(reader.result) {
            res = await editImageParams(reader.result as string, prompt);
         }
      } else if (mode === 'analyze' && selectedFile) {
          res = await analyzeVideo(selectedFile, prompt || "Describe this video in detail.");
      }

      setResult(res);
    } catch (e) {
      alert("Operation failed. Ensure you have selected a Paid API Key for advanced media generation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/90 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4 sm:space-y-6 animate-fade-in">
      <div>
        <h3 className="text-xl sm:text-2xl font-display font-bold text-gray-900">Creative Studio</h3>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">Use cutting-edge Gemini APIs to produce visual homework, media loops, or clarify films.</p>
      </div>

      {/* Button list: Responsive Grid for mobile, flexing wide on tablet/desktop */}
      <div className="grid grid-cols-2 gap-1.5 bg-gray-100 p-1 rounded-xl sm:flex sm:flex-wrap sm:w-fit">
        <button 
          onClick={() => { setMode('image'); setResult(null); }} 
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-all ${mode === 'image' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-900'}`}
        >
          <ImageIcon size={16} /> <span>Image</span>
        </button>
        <button 
          onClick={() => { setMode('video'); setResult(null); }} 
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-all ${mode === 'video' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-900'}`}
        >
          <Video size={16} /> <span>Video</span>
        </button>
        <button 
          onClick={() => { setMode('edit'); setResult(null); }} 
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-all ${mode === 'edit' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-900'}`}
        >
          <Wand2 size={16} /> <span>Edit</span>
        </button>
         <button 
          onClick={() => { setMode('analyze'); setResult(null); }} 
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-all ${mode === 'analyze' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-900'}`}
        >
          <Upload size={16} /> <span>Analyze</span>
        </button>
      </div>

      <div className="space-y-4">
        {(mode === 'edit' || mode === 'analyze') && (
          <div className="p-3 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            <input 
                type="file" 
                accept={mode === 'edit' ? "image/*" : "video/*"}
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
        )}

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={mode === 'analyze' ? "Ask something about the video (optional)..." : `Describe what you want to create here...`}
          className="w-full border border-gray-200 rounded-xl p-3 sm:p-4 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-800"
          rows={3}
        />

        <button
          onClick={handleGenerate}
          disabled={loading || (mode === 'analyze' && !selectedFile)}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-40 transition-all cursor-pointer shadow-sm"
        >
          {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Wand2 size={16} />}
          {loading ? 'Creating Magic...' : 'Execute'}
        </button>
      </div>

      {result && (
        <div className="mt-6 border-t pt-4 sm:pt-6">
          <h4 className="font-bold text-sm sm:text-base text-gray-800 mb-3 sm:mb-4">Result:</h4>
          {mode === 'video' ? (
             <video src={result} controls className="w-full rounded-xl shadow-md bg-black" />
          ) : mode === 'analyze' ? (
              <div className="bg-gray-50 p-4 border border-gray-150 rounded-xl text-xs sm:text-sm text-gray-700 leading-relaxed max-h-[300px] overflow-y-auto">
                {result}
              </div>
          ) : (
             <img src={result} alt="Generated aid" className="w-full rounded-xl shadow-md border" />
          )}
        </div>
      )}
    </div>
  );
};
