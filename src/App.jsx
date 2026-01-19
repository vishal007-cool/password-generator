import React, { useState, useEffect, useMemo } from 'react';
import { 
  Shield, 
  Key, 
  Lock, 
  Eye, 
  EyeOff, 
  Copy, 
  Plus, 
  Trash2, 
  Search, 
  Tag, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  LogOut,
  User,
  ShieldCheck,
  ChevronRight,
  History,
  LockKeyhole
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAnalytics } from "firebase/analytics";
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  deleteDoc, 
  query, 
  serverTimestamp 
} from 'firebase/firestore';

// --- Firebase Configuration ---
// Your web app's Firebase configuration provided via query
const firebaseConfig = {
  apiKey: "AIzaSyAAi4ZMaYrs0skxk17q2nJnPONSOXNxtBg",
  authDomain: "chating-app-8e76d.firebaseapp.com",
  projectId: "chating-app-8e76d",
  storageBucket: "chating-app-8e76d.firebasestorage.app",
  messagingSenderId: "191947733126",
  appId: "1:191947733126:web:eabb0ee1808831eec7f907",
  measurementId: "G-8FR7YW1FN9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
let analytics;
try {
  analytics = getAnalytics(app);
} catch (e) {
  // Analytics might fail in certain iframe/restricted environments
  console.warn("Firebase Analytics could not be initialized:", e.message);
}

const auth = getAuth(app);
const db = getFirestore(app);

// artifactId is used for Rule 1 compliant Firestore paths
const artifactId = typeof __app_id !== 'undefined' ? __app_id : 'password-vault-pro';

// --- Utility Functions ---
const calculateStrength = (password) => {
  let strength = 0;
  if (password.length > 8) strength += 1;
  if (password.length > 12) strength += 1;
  if (/[A-Z]/.test(password)) strength += 1;
  if (/[0-9]/.test(password)) strength += 1;
  if (/[^A-Za-z0-9]/.test(password)) strength += 1;
  return strength; // 0-5
};

const generatePassword = (length, options) => {
  const charSets = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };
  
  let allowedChars = charSets.lowercase;
  if (options.uppercase) allowedChars += charSets.uppercase;
  if (options.numbers) allowedChars += charSets.numbers;
  if (options.symbols) allowedChars += charSets.symbols;

  let password = '';
  const array = new Uint32Array(length);
  window.crypto.getRandomValues(array);
  
  for (let i = 0; i < length; i++) {
    password += allowedChars[array[i] % allowedChars.length];
  }
  return password;
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [passwords, setPasswords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState('login'); // login, dashboard
  const [toast, setToast] = useState(null);

  // Password Generator State
  const [genLength, setGenLength] = useState(16);
  const [genOptions, setGenOptions] = useState({
    uppercase: true,
    numbers: true,
    symbols: true
  });
  const [currentPass, setCurrentPass] = useState('');
  const [currentTag, setCurrentTag] = useState('Personal');
  const [currentTitle, setCurrentTitle] = useState('');

  // 1. Auth Initialization
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error", error);
      } finally {
        setLoading(false);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setView('dashboard');
    });
    return () => unsubscribe();
  }, []);

  // 2. Data Fetching (Scoped to User following Rule 1)
  useEffect(() => {
    if (!user) return;

    // Path: /artifacts/{appId}/users/{userId}/{collectionName}
    const q = collection(db, 'artifacts', artifactId, 'users', user.uid, 'passwords');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sorting in memory as per Rule 2
      setPasswords(data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    }, (err) => {
      console.error("Firestore error:", err);
      showToast("Storage error: check security rules");
    });

    return () => unsubscribe();
  }, [user]);

  // Actions
  const handleSave = async () => {
    if (!currentTitle || !currentPass) {
      showToast("Title and Password are required");
      return;
    }

    if (!user) return;

    try {
      await addDoc(collection(db, 'artifacts', artifactId, 'users', user.uid, 'passwords'), {
        title: currentTitle,
        password: currentPass,
        tag: currentTag,
        strength: calculateStrength(currentPass),
        createdAt: serverTimestamp()
      });
      setCurrentTitle('');
      setCurrentPass('');
      showToast("Password saved to vault");
    } catch (e) {
      console.error("Save error:", e);
      showToast("Failed to save password");
    }
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', artifactId, 'users', user.uid, 'passwords', id));
      showToast("Deleted successfully");
    } catch (e) {
      showToast("Delete failed");
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const copyToClipboard = (text) => {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToast("Copied to clipboard!");
  };

  const filteredPasswords = useMemo(() => {
    return passwords.filter(p => 
      p.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.tag?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [passwords, searchTerm]);

  // --- UI Views ---

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="animate-spin text-blue-500"><RefreshCw size={32} /></div>
    </div>
  );

  const LoginView = () => (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="max-w-md w-full space-y-8 bg-slate-900 p-10 rounded-3xl border border-slate-800 shadow-2xl">
        <div className="text-center">
          <div className="bg-blue-600/10 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-blue-500/20">
            <Shield className="text-blue-500 w-10 h-10" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Vault Pro</h2>
          <p className="text-slate-400 mt-2">Military-grade password management</p>
        </div>
        
        <div className="space-y-4 pt-4">
          <button 
            onClick={() => setView('dashboard')}
            className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-blue-900/20"
          >
            Access My Vault <ChevronRight size={18} />
          </button>
          <div className="text-[10px] text-center text-slate-500 font-mono">
            Project: {firebaseConfig.projectId}
          </div>
        </div>
      </div>
    </div>
  );

  const DashboardView = () => (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans">
      {/* Navbar */}
      <nav className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg"><LockKeyhole className="text-white" size={20} /></div>
            <span className="text-xl font-bold tracking-tight text-white">VAULT<span className="text-blue-500">PRO</span></span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-900 rounded-full border border-slate-800">
              <User size={14} className="text-blue-500" />
              <span className="text-xs font-mono text-slate-400">{user?.uid?.substring(0, 8)}...</span>
            </div>
            <button onClick={() => setView('login')} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10 grid lg:grid-cols-12 gap-10">
        
        {/* Left Column: Generator */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <RefreshCw className="text-blue-500" size={20} /> Generate New
            </h2>
            
            <div className="space-y-6">
              <div className="relative group">
                <input 
                  type="text" 
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="Generated password..."
                  className="w-full bg-slate-950 border border-slate-800 text-white px-5 py-4 rounded-2xl font-mono text-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <button 
                  onClick={() => setCurrentPass(generatePassword(genLength, genOptions))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white transition-colors"
                >
                  <RefreshCw size={20} />
                </button>
              </div>

              {currentPass && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                    <span className="text-slate-500">Strength Analysis</span>
                    <span className={
                      calculateStrength(currentPass) < 3 ? 'text-red-500' : 
                      calculateStrength(currentPass) < 5 ? 'text-amber-500' : 'text-emerald-500'
                    }>
                      {calculateStrength(currentPass) < 3 ? 'Weak' : calculateStrength(currentPass) < 5 ? 'Good' : 'Very Strong'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden flex gap-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div 
                        key={i} 
                        className={`h-full flex-1 transition-all duration-500 ${
                          i <= calculateStrength(currentPass) 
                            ? (calculateStrength(currentPass) < 3 ? 'bg-red-500' : calculateStrength(currentPass) < 5 ? 'bg-amber-500' : 'bg-emerald-500')
                            : 'bg-slate-800'
                        }`} 
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-400">Length: <span className="text-white font-bold">{genLength}</span></span>
                  <input 
                    type="range" min="8" max="32" value={genLength} 
                    onChange={(e) => setGenLength(parseInt(e.target.value))}
                    className="w-1/2 accent-blue-500"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(genOptions).map(([key, val]) => (
                    <button 
                      key={key}
                      onClick={() => setGenOptions(prev => ({ ...prev, [key]: !val }))}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                        val ? 'bg-blue-600/10 border-blue-500/50 text-blue-500' : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}
                    >
                      <CheckCircle2 size={14} className={val ? 'opacity-100' : 'opacity-20'} />
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Vault Label</label>
                  <input 
                    type="text"
                    value={currentTitle}
                    onChange={(e) => setCurrentTitle(e.target.value)}
                    placeholder="e.g. My Personal Gmail"
                    className="w-full bg-slate-950 border border-slate-800 text-white px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tag Category</label>
                  <div className="flex flex-wrap gap-2">
                    {['Personal', 'Work', 'Finance', 'Social'].map(t => (
                      <button 
                        key={t}
                        onClick={() => setCurrentTag(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                          currentTag === t ? 'bg-white text-slate-950 border-white' : 'bg-transparent text-slate-400 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button 
                onClick={handleSave}
                disabled={!currentPass || !currentTitle}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/20"
              >
                <Plus size={20} /> Save to Vault
              </button>
            </div>
          </section>

          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10"><Shield size={120} /></div>
            <h3 className="text-xl font-bold mb-2">Security Tip</h3>
            <p className="text-blue-100 text-sm leading-relaxed">
              Using project <strong>{firebaseConfig.projectId}</strong>. Ensure your Firestore security rules allow access to the correct paths.
            </p>
          </div>
        </div>

        {/* Right Column: List */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text" 
                placeholder="Search your vault..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-white pl-12 pr-4 py-3 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
            <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
              <History size={16} /> {passwords.length} items
            </div>
          </div>

          <div className="space-y-4">
            {filteredPasswords.length === 0 ? (
              <div className="text-center py-20 bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
                <div className="bg-slate-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Key className="text-slate-500" />
                </div>
                <h3 className="text-white font-bold">No results found</h3>
                <p className="text-slate-500 text-sm">Try generating and saving a password first.</p>
              </div>
            ) : (
              filteredPasswords.map(p => (
                <PasswordCard 
                  key={p.id} 
                  data={p} 
                  onDelete={() => handleDelete(p.id)} 
                  onCopy={() => copyToClipboard(p.password)}
                />
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );

  return (
    <div className="selection:bg-blue-500/30">
      {view === 'login' ? <LoginView /> : <DashboardView />}
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-white text-slate-950 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-blue-600 rounded-full p-1"><ShieldCheck className="text-white" size={16} /></div>
          <span className="font-bold text-sm tracking-tight">{toast}</span>
        </div>
      )}
    </div>
  );
}

const PasswordCard = ({ data, onDelete, onCopy }) => {
  const [show, setShow] = useState(false);
  
  const getTagStyles = (tag) => {
    switch(tag) {
      case 'Work': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Finance': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Social': return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      default: return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    }
  };

  return (
    <div className="group bg-slate-900 border border-slate-800 p-5 rounded-2xl hover:border-slate-700 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-white font-bold flex items-center gap-2">
            {data.title}
            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getTagStyles(data.tag)}`}>
              {data.tag}
            </span>
          </h3>
          <p className="text-slate-500 text-xs mt-1">
            {data.createdAt?.seconds 
              ? new Date(data.createdAt.seconds * 1000).toLocaleDateString()
              : "Pending..."}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onCopy} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"><Copy size={16} /></button>
          <button onClick={onDelete} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg"><Trash2 size={16} /></button>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-slate-950 px-4 py-3 rounded-xl border border-slate-800/50">
        <div className="flex-grow font-mono text-sm tracking-wider">
          {show ? (
            <span className="text-blue-400">{data.password}</span>
          ) : (
            <span className="text-slate-600">••••••••••••••••</span>
          )}
        </div>
        <button 
          onClick={() => setShow(!show)}
          className="text-slate-500 hover:text-white transition-colors"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1 w-12 bg-slate-800 rounded-full overflow-hidden">
          <div 
            className={`h-full ${
              data.strength < 3 ? 'bg-red-500' : data.strength < 5 ? 'bg-amber-500' : 'bg-emerald-500'
            }`} 
            style={{ width: `${(data.strength / 5) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">
          {data.strength < 3 ? 'Unsafe' : data.strength < 5 ? 'Good' : 'Secure'}
        </span>
      </div>
    </div>
  );
};