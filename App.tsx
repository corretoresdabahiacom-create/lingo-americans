import React, { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { User, UserRole, Level } from './types';
import { LessonView } from './components/LessonView';
import { SystemCheck } from './components/SystemCheck';
import { Book, GraduationCap, Briefcase, LogOut, Star } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from './services/firebase';

const Dashboard: React.FC<{ 
  user: User, 
  completedLessons: Record<string, number>,
  onSelectLesson: (l: Level, t: string) => void, 
  onLogout: () => void 
}> = ({ user, completedLessons, onSelectLesson, onLogout }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-sm px-4 sm:px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-usa-blue to-uk-red flex items-center justify-center text-white font-bold text-xs">LA</div>
          <span className="font-display font-bold text-lg sm:text-xl text-gray-800">LingoAmericans</span>
        </div>
        <div className="flex items-center gap-3">
           <span className="text-xs sm:text-sm font-medium text-gray-600">Hi, {user.name}</span>
           <button onClick={onLogout} title="Logout" className="p-1 text-gray-500 hover:text-red-600 transition-colors">
             <LogOut size={18} />
           </button>
        </div>
      </nav>

      <div className="flex-1 max-w-6xl mx-auto w-full p-4 sm:p-6 space-y-6 sm:space-y-8">
        <header className="text-center py-6 sm:py-10">
           <h1 className="text-2xl sm:text-4xl font-display font-bold text-gray-900 mb-2 sm:mb-4">Your Path to Fluency</h1>
           <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto px-4">Master English in 1 year. From kindergarten basics to boardroom negotiations. Powered by Gemini.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Level 1 */}
          <div className="bg-white rounded-2xl shadow-md overflow-hidden group hover:shadow-xl transition-all border-t-4 border-green-500 flex flex-col">
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 mb-4 group-hover:scale-105 transition-transform">
                  <Book size={24} />
                </div>
                <h2 className="text-xl font-bold mb-1 text-gray-800">Beginner (Kids)</h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">Learn like an American/British child. Colors, animals, and basic needs.</p>
              </div>
              
              <div className="space-y-2 pt-2">
                 {['The Alphabet', 'Animals & Sounds', 'My Family', 'School Day'].map(topic => {
                    const score = completedLessons[topic];
                    const hasCompleted = score !== undefined;
                    return (
                        <button 
                          key={topic} 
                          onClick={() => onSelectLesson(Level.BEGINNER, topic)} 
                          className="w-full text-left px-3 sm:px-4 py-2 rounded-lg hover:bg-green-50 text-gray-700 text-xs sm:text-sm font-medium flex justify-between items-center border border-transparent hover:border-green-100 transition-colors"
                        >
                            <span className="truncate">{topic}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {hasCompleted && <span className="text-[10px] text-green-600 font-mono font-bold">{score}/10</span>}
                              <Star size={14} className={hasCompleted ? "text-yellow-500 fill-yellow-400 animate-pulse" : "text-gray-200"} />
                            </div>
                        </button>
                    );
                 })}
              </div>
            </div>
          </div>

          {/* Level 2 */}
          <div className="bg-white rounded-2xl shadow-md overflow-hidden group hover:shadow-xl transition-all border-t-4 border-blue-500 flex flex-col">
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 mb-4 group-hover:scale-105 transition-transform">
                  <GraduationCap size={24} />
                </div>
                <h2 className="text-xl font-bold mb-1 text-gray-800">Intermediate (High School)</h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">Survive High School. Slang, drama, pop culture, and dating.</p>
              </div>
              
               <div className="space-y-2 pt-2">
                 {['Dating & Rejection', 'Social Media Slang', 'Fast Food Ordering', 'Sports Talk'].map(topic => {
                    const score = completedLessons[topic];
                    const hasCompleted = score !== undefined;
                    return (
                        <button 
                          key={topic} 
                          onClick={() => onSelectLesson(Level.INTERMEDIATE, topic)} 
                          className="w-full text-left px-3 sm:px-4 py-2 rounded-lg hover:bg-blue-50 text-gray-700 text-xs sm:text-sm font-medium flex justify-between items-center border border-transparent hover:border-blue-100 transition-colors"
                        >
                            <span className="truncate">{topic}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {hasCompleted && <span className="text-[10px] text-blue-600 font-mono font-bold">{score}/10</span>}
                              <Star size={14} className={hasCompleted ? "text-yellow-500 fill-yellow-400 animate-pulse" : "text-gray-200"} />
                            </div>
                        </button>
                    );
                 })}
              </div>
            </div>
          </div>

          {/* Level 3 */}
          <div className="bg-white rounded-2xl shadow-md overflow-hidden group hover:shadow-xl transition-all border-t-4 border-purple-600 flex flex-col">
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600 mb-4 group-hover:scale-105 transition-transform">
                  <Briefcase size={24} />
                </div>
                <h2 className="text-xl font-bold mb-1 text-gray-800">Advanced (Professional)</h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">Corporate warfare, negotiations, and nuanced insults.</p>
              </div>
              
               <div className="space-y-2 pt-2">
                 {['Salary Negotiation', 'Firing Someone', 'Wall Street Jargon', 'Pub Politics'].map(topic => {
                    const score = completedLessons[topic];
                    const hasCompleted = score !== undefined;
                    return (
                        <button 
                          key={topic} 
                          onClick={() => onSelectLesson(Level.ADVANCED, topic)} 
                          className="w-full text-left px-3 sm:px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 text-xs sm:text-sm font-medium flex justify-between items-center border border-transparent hover:border-purple-100 transition-colors"
                        >
                            <span className="truncate">{topic}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {hasCompleted && <span className="text-[10px] text-purple-600 font-mono font-bold">{score}/10</span>}
                              <Star size={14} className={hasCompleted ? "text-yellow-500 fill-yellow-400 animate-pulse" : "text-gray-200"} />
                            </div>
                        </button>
                    );
                 })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [systemReady, setSystemReady] = useState(false);
  const [currentLesson, setCurrentLesson] = useState<{level: Level, topic: string} | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Record<string, number>>({});
  const [authLoading, setAuthLoading] = useState(true);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setAuthLoading(true);
      if (fbUser) {
        setUser({
          email: fbUser.email || '',
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
          role: UserRole.STUDENT,
        });
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Fetch student progress whenever user or lesson state changes
  useEffect(() => {
    if (user && auth.currentUser) {
      const fetchProgress = async () => {
        try {
          const q = query(collection(db, 'progress'), where('userId', '==', auth.currentUser?.uid));
          const snap = await getDocs(q);
          const tempProgress: Record<string, number> = {};
          snap.forEach((doc) => {
            const data = doc.data();
            if (data.topic) {
              tempProgress[data.topic] = data.score;
            }
          });
          setCompletedLessons(tempProgress);
        } catch (err) {
          console.error("Error fetching lesson progress: ", err);
        }
      };
      fetchProgress();
    } else {
      setCompletedLessons({});
    }
  }, [user, currentLesson]);

  const handleLogin = (u: User) => {
    setUser(u);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setCurrentLesson(null);
    setSystemReady(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-usa-blue border-t-uk-red rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium text-xs mt-4">Connecting securely...</p>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  // Require System Check before Dashboard
  if (!systemReady) {
    return <SystemCheck onReady={() => setSystemReady(true)} />;
  }

  if (currentLesson) {
    return (
      <LessonView 
        level={currentLesson.level} 
        topic={currentLesson.topic} 
        onBack={() => setCurrentLesson(null)} 
      />
    );
  }

  return (
    <Dashboard 
      user={user} 
      completedLessons={completedLessons}
      onSelectLesson={(level, topic) => setCurrentLesson({level, topic})} 
      onLogout={handleLogout} 
    />
  );
}
