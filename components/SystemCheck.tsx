import React, { useState, useEffect, useRef } from 'react';
import { Mic, Volume2, Key, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { checkApiKeyStatus, promptApiKey } from '../services/geminiService';

interface SystemCheckProps {
  onReady: () => void;
}

export const SystemCheck: React.FC<SystemCheckProps> = ({ onReady }) => {
  const [apiKeyOk, setApiKeyOk] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [speakerOk, setSpeakerOk] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const requestRef = useRef<number>();

  // 1. Check API Key
  const verifyKey = async () => {
    const status = await checkApiKeyStatus();
    setApiKeyOk(status);
  };

  const handleKeySelection = async () => {
    await promptApiKey();
    setTimeout(verifyKey, 500);
  };

  // 2. Setup Microphone Visualizer
  const setupMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      microphone.connect(analyser);
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      setMicOk(true);
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / bufferLength;
        setAudioLevel(average);
        requestRef.current = requestAnimationFrame(updateLevel);
      };
      
      updateLevel();
    } catch (e) {
      console.error("Mic denied", e);
      setMicOk(false);
    }
  };

  // 3. Test Speaker
  const testSpeaker = () => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.5);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
    setSpeakerOk(true);
  };

  useEffect(() => {
    verifyKey();
    setupMic();
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const allReady = apiKeyOk && micOk && speakerOk;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg overflow-hidden border">
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-5 sm:p-6 text-white text-center">
          <h2 className="text-xl sm:text-2xl font-display font-bold">System Check</h2>
          <p className="text-blue-100 text-xs sm:text-sm mt-1">Let's ensure everything is ready for your immersive lessons.</p>
        </div>

        <div className="p-5 sm:p-8 space-y-4 sm:space-y-6">
          
          {/* API Key Step */}
          <div className="flex items-center justify-between p-3.5 sm:p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full shrink-0 ${apiKeyOk ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                <Key size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-gray-800">API Access</h3>
                <p className="text-[11px] text-gray-500 truncate">{apiKeyOk ? "Connected to Gemini" : "Key required for AI interactive features"}</p>
              </div>
            </div>
            <div className="shrink-0 ml-2">
              {apiKeyOk ? (
                <CheckCircle size={20} className="text-green-500" />
              ) : (
                <button onClick={handleKeySelection} className="text-[10px] bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors font-bold whitespace-nowrap">
                  Check Key
                </button>
              )}
            </div>
          </div>

          {/* Microphone Step */}
          <div className="flex items-center justify-between p-3.5 sm:p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full shrink-0 ${micOk ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                <Mic size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-gray-800">Microphone</h3>
                <p className="text-[11px] text-gray-500 truncate">{micOk ? "Input hardware detected" : "Please enable microphone permission"}</p>
              </div>
            </div>
            <div className="shrink-0 ml-2">
              {micOk ? (
                <div className="flex gap-1 items-end h-4 shrink-0">
                   {[1,2,3,4,5].map(i => (
                     <div key={i} 
                          className={`w-1 rounded-full transition-all duration-75 ${audioLevel > i * 10 ? 'bg-green-500' : 'bg-gray-300'}`} 
                          style={{height: audioLevel > i * 10 ? '100%' : '30%'}}
                     ></div>
                   ))}
                </div>
              ) : (
                <button onClick={setupMic} title="Refresh microphone" className="text-blue-600 hover:text-blue-800 p-1"><RefreshCw size={15} /></button>
              )}
            </div>
          </div>

          {/* Speaker Step */}
          <div className="flex items-center justify-between p-3.5 sm:p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full shrink-0 ${speakerOk ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                <Volume2 size={18} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-800">Audio Playback</h3>
                <p className="text-[11px] text-gray-500">Test sound speakers</p>
              </div>
            </div>
            <button 
                onClick={testSpeaker} 
                className={`text-[10px] px-2.5 py-1.5 rounded-lg border transition-all font-bold shrink-0 ${speakerOk ? 'border-green-200 text-green-700 bg-green-50 hover:bg-green-100' : 'border-gray-300 hover:bg-gray-100 text-gray-700'}`}
            >
                {speakerOk ? "Test Done" : "Play Sound"}
            </button>
          </div>

          <button
            onClick={onReady}
            disabled={!allReady}
            className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer
              ${allReady 
                ? 'bg-blue-600 text-white shadow-md hover:shadow-lg hover:translate-y-[-1px]' 
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`
            }
          >
            Start Learning
            {allReady && <CheckCircle size={16} />}
          </button>
          
          {!allReady && (
             <p className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1 mt-2">
                <AlertCircle size={11} /> Complete all checkmarks before accessing dashboard
             </p>
          )}

        </div>
      </div>
    </div>
  );
};
