import React, { useState, useEffect } from 'react';
import { QuizQuestion, Level } from '../types';
import { generateQuiz } from '../services/geminiService';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase';

interface QuizProps {
  topic: string;
  level: Level;
  onComplete: () => void;
}

export const Quiz: React.FC<QuizProps> = ({ topic, level, onComplete }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await generateQuiz(topic, level);
        setQuestions(data);
      } catch (e) {
        console.error("Error generating quiz", e);
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveProgressToFirestore = async (finalScore: number) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setSaving(true);
    const sanitizedTopic = topic.replace(/[^a-zA-Z0-9_\-]/g, '');
    const progressId = `${currentUser.uid}_${sanitizedTopic}`;
    const path = `progress/${progressId}`;

    try {
      await setDoc(doc(db, 'progress', progressId), {
        userId: currentUser.uid,
        topic: topic,
        level: level,
        score: finalScore,
        completed: true,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleAnswer = (idx: number) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setIsAnswered(true);
    
    const isCorrect = idx === questions[currentIdx].correctAnswer;
    if (isCorrect) {
      setScore(s => s + 1);
    }

    setTimeout(async () => {
      const finalScore = isCorrect ? score + 1 : score;
      if (currentIdx < questions.length - 1) {
        setCurrentIdx(c => c + 1);
        setSelectedOption(null);
        setIsAnswered(false);
      } else {
        setShowResult(true);
        await saveProgressToFirestore(finalScore);
      }
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Loader2 className="animate-spin w-8 h-8 text-blue-600" />
        <p className="text-sm text-gray-500 font-mono text-center">Gemini is creating a custom quiz to match your level...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <XCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h3 className="text-lg font-bold">Quiz Generation Failed</h3>
        <p className="text-sm text-gray-500">We couldn't load questions for this topic right now.</p>
        <button onClick={onComplete} className="text-sm text-blue-600 hover:underline">Go Back</button>
      </div>
    );
  }

  if (showResult) {
    return (
      <div className="text-center py-12 space-y-6 animate-fade-in px-4">
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-gray-800">Quiz Completed!</h2>
        <div className="text-5xl sm:text-6xl font-black text-blue-600 drop-shadow-sm">{score}/{questions.length}</div>
        <p className="text-sm sm:text-base text-gray-600 max-w-md mx-auto">
            {score > 7 ? "Bloody brilliant! Excellent job with your reading and grammar!" : "Good effort! Keep practicing to secure those natural speaking notes."}
        </p>
        
        {saving && (
          <p className="text-xs text-blue-500 animate-pulse font-mono">Synchronizing progress with cloud database...</p>
        )}

        <button 
          onClick={onComplete} 
          disabled={saving}
          className="w-full sm:w-auto bg-green-600 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-green-700 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50"
        >
          Finish Lesson
        </button>
      </div>
    );
  }

  const q = questions[currentIdx];

  return (
    <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8 px-2 sm:px-4">
      <div className="flex justify-between items-center text-xs sm:text-sm text-gray-500 font-bold border-b pb-4">
        <span>Question {currentIdx + 1} of {questions.length}</span>
        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded">Score: {score}</span>
      </div>

      <div className="space-y-2">
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div 
            className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" 
            style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          ></div>
        </div>
      </div>

      <h3 className="text-lg sm:text-2xl font-bold text-gray-800 leading-snug">{q.question}</h3>

      <div className="space-y-3">
        {q.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => handleAnswer(idx)}
            disabled={isAnswered}
            className={`w-full p-4 rounded-xl text-left border-2 transition-all flex justify-between items-center text-sm sm:text-base outline-none
              ${!isAnswered ? 'hover:border-blue-500 hover:bg-blue-50 border-gray-200' : ''}
              ${isAnswered && idx === q.correctAnswer ? 'border-green-500 bg-green-50 text-green-700 font-semibold' : ''}
              ${isAnswered && idx === selectedOption && idx !== q.correctAnswer ? 'border-red-500 bg-red-50 text-red-700 font-semibold' : ''}
              ${isAnswered && idx !== q.correctAnswer && idx !== selectedOption ? 'opacity-50 border-gray-100' : ''}
            `}
          >
            <span className="font-medium pr-4">{opt}</span>
            <div className="shrink-0">
              {isAnswered && idx === q.correctAnswer && <CheckCircle size={20} className="text-green-600" />}
              {isAnswered && idx === selectedOption && idx !== q.correctAnswer && <XCircle size={20} className="text-red-500" />}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
