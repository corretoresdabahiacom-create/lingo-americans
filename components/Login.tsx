import React, { useState } from 'react';
import { UserRole } from '../types';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

interface LoginProps {
  onLogin: (user: any) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!agreed) {
      setError("You must agree to the Terms & Conditions.");
      return;
    }
    if (!email || !password) {
      setError("Please provide both email and password.");
      return;
    }
    if (isSignUp && !name.trim()) {
      setError("Please provide your name.");
      return;
    }

    setLoading(true);
    try {
      const targetEmail = email.trim();
      let targetPassword = password;

      // Map traditional mock account passwords to at least 6 characters for Firebase Auth requirements
      if (targetEmail === 'admin@usa.com' && targetPassword === 'admin') {
        targetPassword = 'admin123';
      } else if (targetEmail === 'aluno@usa.com' && targetPassword === 'aluno') {
        targetPassword = 'aluno123';
      } else if (targetEmail === 'usuario@usa.com' && targetPassword === 'usuario') {
        targetPassword = 'usuario123';
      }

      if (isSignUp) {
        // Create user in Auth
        const userCred = await createUserWithEmailAndPassword(auth, targetEmail, targetPassword);
        // Save user profile in Firestore
        const userProfile = {
          email: targetEmail,
          name: name.trim(),
          role: targetEmail === 'admin@usa.com' ? UserRole.ADMIN : UserRole.STUDENT,
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', userCred.user.uid), userProfile);
        onLogin({
          email: targetEmail,
          name: name.trim(),
          role: userProfile.role,
          uid: userCred.user.uid
        });
      } else {
        // Sign In user
        try {
          const userCred = await signInWithEmailAndPassword(auth, targetEmail, targetPassword);
          const docRef = doc(db, 'users', userCred.user.uid);
          const docSnap = await getDoc(docRef);
          let userRole = UserRole.STUDENT;
          let displayName = targetEmail.split('@')[0];

          if (docSnap.exists()) {
            const data = docSnap.data();
            userRole = data.role as UserRole || UserRole.STUDENT;
            displayName = data.name || displayName;
          } else {
            // Profile backup creation if Auth exists but Firestore record is missing
            const userProfile = {
              email: targetEmail,
              name: displayName,
              role: targetEmail === 'admin@usa.com' ? UserRole.ADMIN : UserRole.STUDENT,
              createdAt: serverTimestamp()
            };
            await setDoc(docRef, userProfile);
            userRole = userProfile.role;
          }

          onLogin({
            email: targetEmail,
            name: displayName,
            role: userRole,
            uid: userCred.user.uid
          });
        } catch (signInErr: any) {
          // Auto-registration for standard mock accounts if not yet registered in Firebase project
          const isMockAccount = ['admin@usa.com', 'aluno@usa.com', 'usuario@usa.com'].includes(targetEmail);
          if (isMockAccount && (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential')) {
            const userCred = await createUserWithEmailAndPassword(auth, targetEmail, targetPassword);
            const userProfile = {
              email: targetEmail,
              name: targetEmail === 'admin@usa.com' ? 'Admin User' : targetEmail === 'usuario@usa.com' ? 'Usuario' : 'Student',
              role: targetEmail === 'admin@usa.com' ? UserRole.ADMIN : UserRole.STUDENT,
              createdAt: serverTimestamp()
            };
            await setDoc(doc(db, 'users', userCred.user.uid), userProfile);
            onLogin({
              email: targetEmail,
              name: userProfile.name,
              role: userProfile.role,
              uid: userCred.user.uid
            });
          } else {
            throw signInErr;
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError("This email address is already in use.");
      } else if (err.code === 'auth/weak-password') {
        setError("Password must be at least 6 characters.");
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError("Invalid credentials. Try guest or register of a new account.");
      } else {
        setError(err.message || "An authentication error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden px-4">
      {/* Background with Flags Blend */}
      <div className="absolute inset-0 z-0">
         <div className="absolute inset-0 bg-gradient-to-r from-[#3C3B6E] to-[#012169] opacity-90 mix-blend-multiply"></div>
         <img 
            src="https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=1200&auto=format&fit=crop" 
            className="w-full h-full object-cover opacity-30" 
            alt="Background" 
            referrerPolicy="no-referrer"
         />
         <div className="absolute inset-0 opacity-10 bg-[linear-gradient(90deg,transparent_50%,#C8102E_50%),linear-gradient(0deg,transparent_50%,#C8102E_50%)]"></div>
      </div>

      <div className="bg-white/95 backdrop-blur-sm p-6 sm:p-8 rounded-2xl shadow-2xl z-10 w-full max-w-md border-t-4 border-usa-red my-8">
        <div className="text-center mb-6">
            <h1 className="text-3xl font-display font-bold text-gray-900">LingoAmericans</h1>
            <p className="text-gray-500 text-sm">US & UK English Masterclass</p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
          <button 
            type="button" 
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${!isSignUp ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
            onClick={() => { setIsSignUp(false); setError(''); }}
          >
            Login
          </button>
          <button 
            type="button" 
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${isSignUp ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
            onClick={() => { setIsSignUp(true); setError(''); }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-800"
                placeholder="John Doe"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-800"
              placeholder="name@example.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-800"
              placeholder="••••••"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <label htmlFor="terms" className="text-xs sm:text-sm text-gray-600 select-none cursor-pointer">
              I agree to the <span className="underline">Terms & Conditions</span>
            </label>
          </div>

          {error && <p className="text-red-500 text-xs sm:text-sm font-medium leading-tight">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#3C3B6E] to-[#C8102E] text-white py-3 rounded-lg font-bold shadow-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isSignUp ? 'Register & Start' : 'Start Learning'}
          </button>
        </form>

        {/* Quick Credentials Info for evaluations */}
        {!isSignUp && (
          <div className="mt-4 p-3 bg-gray-50 rounded-xl text-center border">
            <p className="text-[10px] text-gray-400 uppercase font-mono tracking-wider mb-1">Testing accounts</p>
            <p className="text-xs text-gray-600 font-medium">aluno@usa.com / aluno</p>
          </div>
        )}
        
        <div className="mt-6 text-center text-[10px] text-gray-400">
          Powered by Gemini AI • 1 Year Fluency Guarantee
        </div>
      </div>
    </div>
  );
};
