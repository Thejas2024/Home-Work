import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  where, 
  updateDoc, 
  doc, 
  setDoc,
  addDoc,
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  Phone, 
  ThumbsUp, 
  MapPin, 
  Briefcase, 
  User as UserIcon, 
  LogOut, 
  Plus,
  CheckCircle2,
  XCircle,
  Menu,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, signIn, signOut, handleFirestoreError, OperationType } from './lib/firebase';
import { translations, Lang } from './translations';
import { cn } from './lib/utils';

// --- Types ---
interface Worker {
  id: string;
  name: string;
  skill: string;
  dailyRate: number;
  isAvailable: boolean;
  area: string;
  phone: string;
  thumbsUp: number;
  ownerId: string;
  updatedAt: any;
}

// --- Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'danger' }>(
  ({ className, variant = 'primary', ...props }, ref) => {
    const variants = {
      primary: 'bg-black text-white hover:bg-zinc-800 active:scale-95 border-b-4 border-emerald-900',
      secondary: 'bg-emerald-500 text-white hover:bg-emerald-600 active:scale-95 border-b-4 border-emerald-900',
      outline: 'border-3 border-black text-black hover:bg-slate-100 active:scale-95',
      danger: 'bg-rose-500 text-white hover:bg-rose-600 border-b-4 border-rose-900',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-[900] text-lg uppercase tracking-tight transition-all disabled:opacity-30 disabled:pointer-events-none',
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [lang, setLang] = useState<Lang>('kn');
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [myProfile, setMyProfile] = useState<Worker | null>(null);
  const [isWorkerMode, setIsWorkerMode] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const t = translations[lang];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'workers'), orderBy('updatedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Worker));
      setWorkers(data);
      if (user) {
        setMyProfile(data.find(w => w.ownerId === user.uid) || null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'workers');
    });
    return unsubscribe;
  }, [user]);

  const filteredWorkersList = workers.filter(w => {
    const s = searchTerm.toLowerCase();
    return (
      w.name.toLowerCase().includes(s) ||
      w.area.toLowerCase().includes(s) ||
      (t.skills as any)[w.skill].toLowerCase().includes(s)
    );
  });

  const toggleAvailability = async () => {
    if (!myProfile) return;
    try {
      await updateDoc(doc(db, 'workers', myProfile.id), {
        isAvailable: !myProfile.isAvailable,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `workers/${myProfile.id}`);
    }
  };

  const handleThumbsUp = async (workerId: string, currentThumbs: number = 0) => {
    if (!user) {
      signIn();
      return;
    }
    try {
      await updateDoc(doc(db, 'workers', workerId), {
        thumbsUp: (currentThumbs || 0) + 1
      });
      console.log('Thumbs up added!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `workers/${workerId}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="w-16 h-16 border-8 border-black border-t-emerald-500 rounded-full animate-spin shadow-[8px_8px_0_0_rgba(0,0,0,0.1)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-black font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b-6 border-black sticky top-0 z-40 px-6 py-6 ring-1 ring-black/5">
        <div className="max-w-md mx-auto flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <h1 className="text-4xl font-[900] tracking-tighter text-black leading-none">{t.title}</h1>
            <div className="flex items-center gap-2">
               <button 
                onClick={() => setLang(lang === 'kn' ? 'en' : 'kn')}
                className="px-3 py-1 bg-black text-white rounded-lg text-xs font-black uppercase tracking-widest"
              >
                {lang === 'kn' ? 'EN' : 'KN'}
              </button>
              {user && (
                <button onClick={signOut} className="p-2 text-slate-400 hover:text-black transition-colors">
                  <LogOut size={22} strokeWidth={3} />
                </button>
              )}
            </div>
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">{t.subtitle}</p>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-8">
        {!user ? (
          <div className="bg-white p-10 rounded-[48px] border-6 border-black shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] text-center space-y-10 mt-10">
            <div className="w-28 h-28 bg-emerald-100 rounded-[32px] border-4 border-black flex items-center justify-center mx-auto text-black rotate-6 shadow-lg shadow-emerald-500/20">
              <UserIcon size={56} strokeWidth={3} />
            </div>
            <div className="space-y-4">
              <h2 className="text-4xl font-[900] tracking-tighter leading-none uppercase">{t.title}</h2>
              <p className="text-slate-500 font-bold text-xl leading-snug">{t.subtitle}</p>
            </div>
            <Button onClick={signIn} className="w-full h-24 text-2xl border-4 border-black shadow-[0_4px_0_0_rgba(0,0,0,0.1)]">
              Sign In with Google
            </Button>
          </div>
        ) : (
          <>
            {/* Mode Toggle */}
            <div className="flex bg-white border-4 border-black p-2 rounded-[28px] gap-2 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <button 
                onClick={() => setIsWorkerMode(false)}
                className={cn(
                  "flex-1 py-4 font-[900] rounded-[20px] transition-all uppercase text-sm tracking-widest",
                  !isWorkerMode ? "bg-black text-white" : "text-slate-400 hover:text-black"
                )}
              >
                {t.beCustomer}
              </button>
              <button 
                onClick={() => setIsWorkerMode(true)}
                className={cn(
                  "flex-1 py-4 font-[900] rounded-[20px] transition-all uppercase text-sm tracking-widest",
                  isWorkerMode ? "bg-black text-white" : "text-slate-400 hover:text-black"
                )}
              >
                {t.beWorker}
              </button>
            </div>

            {!isWorkerMode && (
              <div className="relative group">
                <input 
                  type="text"
                  placeholder={lang === 'kn' ? "ಹುಡುಕಿ (ಹೆಸರು, ಪ್ರದೇಶ, ಕೆಲಸ)..." : "Search everything..."}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-white border-4 border-black rounded-[28px] h-20 pl-16 pr-6 font-[900] text-xl focus:ring-8 focus:ring-emerald-500/10 transition-all outline-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
                />
                <Menu className="absolute left-6 top-1/2 -translate-y-1/2 text-black" size={28} strokeWidth={4} />
              </div>
            )}

            {isWorkerMode ? (
              <div className="space-y-6">
                {myProfile ? (
                  <div className="bg-white p-10 rounded-[56px] border-6 border-black shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-10">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{lang === 'kn' ? 'ನನ್ನ ಪ್ರೊಫೈಲ್' : 'MY PROFILE'}</div>
                        <h3 className="text-5xl font-[900] tracking-tighter text-black leading-none">{myProfile.name}</h3>
                        <div className="flex items-center gap-3 text-slate-500 font-[900]">
                          <MapPin size={22} strokeWidth={4} className="text-emerald-500" />
                          <span className="uppercase text-sm tracking-widest">{myProfile.area}</span>
                        </div>
                      </div>
                      <div className="w-24 h-24 bg-emerald-50 border-4 border-black rounded-[32px] flex items-center justify-center text-black -rotate-6 shadow-[8px_8px_0px_0px_rgba(16,185,129,0.1)]">
                        <UserIcon size={48} strokeWidth={3} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 border-4 border-black p-6 rounded-[32px]">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{t.skill}</div>
                        <div className="text-2xl font-[900] text-black">{(t.skills as any)[myProfile.skill]}</div>
                      </div>
                      <div className="bg-slate-50 border-4 border-black p-6 rounded-[32px]">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{t.dailyRate}</div>
                        <div className="text-2xl font-[900] text-black tracking-tight">₹{myProfile.dailyRate}</div>
                      </div>
                    </div>

                    <div className="pt-2">
                       <button
                        onClick={toggleAvailability}
                        className={cn(
                          "w-full py-10 rounded-[40px] flex flex-col items-center justify-center gap-3 transition-all border-6 shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] active:translate-x-2 active:translate-y-2 active:shadow-none hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[16px_16px_0px_0px_rgba(0,0,0,1)]",
                          myProfile.isAvailable 
                            ? "bg-emerald-500 text-white border-black" 
                            : "bg-slate-200 text-slate-500 border-black grayscale"
                        )}
                      >
                        <span className="text-4xl font-[900] uppercase tracking-tighter">
                          {myProfile.isAvailable ? t.imAvailable : t.imNotAvailable}
                        </span>
                        <div className="flex items-center gap-3 font-black text-xs uppercase tracking-[0.3em] opacity-80">
                           {myProfile.isAvailable ? <CheckCircle2 size={20} strokeWidth={4} /> : <XCircle size={20} strokeWidth={4} />}
                           {myProfile.isAvailable ? 'Live Now' : 'Hidden'}
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white p-12 rounded-[56px] border-6 border-black text-center space-y-10 shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]">
                    <div className="w-32 h-32 bg-emerald-50 border-4 border-black rounded-[40px] flex items-center justify-center mx-auto text-black -rotate-12">
                      <Plus size={64} strokeWidth={4} />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-4xl font-[900] tracking-tighter leading-none uppercase">{t.register}</h3>
                      <p className="text-slate-500 font-bold text-xl uppercase tracking-tighter">Join the local network</p>
                    </div>
                    <Button onClick={() => setShowForm(true)} className="w-full h-24 text-2xl border-4 border-black font-[900]">
                      REGISTER NOW
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-3xl font-[900] text-black tracking-tighter uppercase flex items-center gap-4">
                    {t.available}
                    <span className="bg-emerald-500 text-white border-4 border-black px-5 py-1.5 rounded-full text-sm font-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-3">
                      {filteredWorkersList.filter(w => w.isAvailable).length}
                    </span>
                  </h3>
                </div>

                <div className="space-y-8">
                  {filteredWorkersList
                    .filter(w => w.isAvailable)
                    .map((worker) => (
                      <WorkerCard 
                        key={worker.id} 
                        worker={worker} 
                        t={t} 
                        onThumbsUp={() => handleThumbsUp(worker.id, worker.thumbsUp)}
                      />
                    ))}
                  
                  {filteredWorkersList.filter(w => w.isAvailable).length === 0 && (
                    <div className="text-center py-32 bg-white rounded-[56px] border-6 border-black border-dashed">
                      <p className="text-slate-300 font-[900] text-3xl tracking-tighter uppercase px-10 leading-none">
                        {searchTerm ? (lang === 'kn' ? "ಯಾವುದೂ ಕಂಡುಬಂದಿಲ್ಲ" : "Nothing found") : (lang === 'kn' ? "ಕ್ಷಮಿಸಿ, ಯಾರೂ ಲಭ್ಯವಿಲ್ಲ" : "Silence...")}
                      </p>
                    </div>
                  )}

                  {filteredWorkersList.filter(w => !w.isAvailable).length > 0 && (
                    <div className="space-y-6 pt-16">
                      <h3 className="text-2xl font-[900] text-slate-300 tracking-tighter uppercase px-4 border-l-8 border-slate-200">
                        {t.notAvailable}
                      </h3>
                      {filteredWorkersList
                        .filter(w => !w.isAvailable)
                        .map((worker) => (
                          <div key={worker.id} className="opacity-30 grayscale scale-[0.95] pointer-events-none">
                            <WorkerCard worker={worker} t={t} onThumbsUp={() => {}} disabled />
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Profile Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
              onClick={() => setShowForm(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl relative z-10 p-8"
            >
              <ProfileForm 
                user={user!} 
                t={t} 
                onClose={() => setShowForm(false)} 
                existingProfile={myProfile}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface WorkerCardProps {
  key?: React.Key;
  worker: Worker;
  t: any;
  onThumbsUp: () => void | Promise<void>;
  disabled?: boolean;
}

function WorkerCard({ worker, t, onThumbsUp, disabled }: WorkerCardProps) {
  return (
    <motion.div 
      layout
      className={cn(
        "bg-white rounded-[48px] overflow-hidden border-6 border-black transition-all",
        !disabled ? "shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none" : "shadow-none"
      )}
    >
      <div className="p-10 space-y-8">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <h4 className="text-4xl font-[900] text-black tracking-tighter leading-none">{worker.name}</h4>
            <div className="flex items-center gap-2 text-slate-500 font-black">
              <MapPin size={20} className="text-emerald-500" strokeWidth={4} />
              <span className="uppercase text-xs tracking-[0.2em]">{worker.area}</span>
            </div>
          </div>
          {!disabled && (
            <div className="bg-black text-white px-5 py-2.5 rounded-2xl font-[900] text-sm flex items-center gap-2 rotate-6 shadow-lg">
              <ThumbsUp size={18} fill="white" strokeWidth={3} />
              {worker.thumbsUp || 0}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
            <div className="bg-amber-100 border-4 border-black p-6 rounded-[32px]">
              <div className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-2">{t.skill}</div>
              <div className="text-2xl font-[900] text-black leading-none">{(t.skills as any)[worker.skill]}</div>
            </div>
            <div className="bg-slate-100 border-4 border-black p-6 rounded-[32px]">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{t.dailyRate}</div>
              <div className="text-2xl font-[900] text-black leading-none tracking-tighter">₹{worker.dailyRate}</div>
            </div>
        </div>

        {!disabled && (
          <div className="flex gap-4">
            <a 
              href={`tel:${worker.phone}`}
              className="flex-[3] bg-black hover:bg-zinc-800 text-white flex items-center justify-center gap-4 py-7 rounded-[32px] text-3xl font-[900] border-b-8 border-emerald-900 transition-all active:translate-y-1 active:border-b-4"
            >
              <Phone size={32} strokeWidth={4} className="text-emerald-500" />
              {t.call}
            </a>
            <button 
              onClick={onThumbsUp}
              className="flex-1 bg-white hover:bg-slate-100 text-black flex items-center justify-center rounded-[32px] border-4 border-black transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1"
            >
              <ThumbsUp size={40} strokeWidth={4} />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ProfileForm({ user, t, onClose, existingProfile }: { user: User, t: any, onClose: () => void, existingProfile: Worker | null }) {
  const [formData, setFormData] = useState({
    name: existingProfile?.name || user.displayName || '',
    skill: existingProfile?.skill || 'Cleaning',
    dailyRate: existingProfile?.dailyRate || 500,
    area: existingProfile?.area || '',
    phone: existingProfile?.phone || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const workerData = {
        name: formData.name,
        skill: formData.skill,
        dailyRate: formData.dailyRate,
        area: formData.area,
        phone: formData.phone,
        isAvailable: existingProfile ? existingProfile.isAvailable : true,
        thumbsUp: existingProfile ? existingProfile.thumbsUp : 0,
        ownerId: user.uid,
        updatedAt: serverTimestamp(),
      };

      if (existingProfile) {
        await updateDoc(doc(db, 'workers', existingProfile.id), workerData);
      } else {
        await addDoc(collection(db, 'workers'), workerData);
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'workers');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1">
        <h3 className="text-3xl font-[900] text-black tracking-tighter leading-none uppercase">{t.register}</h3>
        <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Enter details below</p>
      </div>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-[10px] font-black text-black uppercase tracking-widest px-1">{t.name}</label>
          <input 
            required
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            className="w-full bg-white border-3 border-black rounded-xl h-14 px-4 font-black text-lg focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-black uppercase tracking-widest px-1">{t.skill}</label>
          <div className="relative">
            <select 
              value={formData.skill}
              onChange={e => setFormData({...formData, skill: e.target.value})}
              className="w-full bg-white border-3 border-black rounded-xl h-14 px-4 font-black text-lg focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none appearance-none"
            >
              {Object.keys(t.skills).map(s => (
                <option key={s} value={s}>{(t.skills as any)[s]}</option>
              ))}
            </select>
            <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-black pointer-events-none" size={20} strokeWidth={3} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-black uppercase tracking-widest px-1">{t.dailyRate}</label>
            <input 
              type="number"
              required
              value={formData.dailyRate}
              onChange={e => setFormData({...formData, dailyRate: Number(e.target.value)})}
              className="w-full bg-white border-3 border-black rounded-xl h-14 px-4 font-black text-lg focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-black uppercase tracking-widest px-1">{t.phone}</label>
            <input 
              type="tel"
              required
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              className="w-full bg-white border-3 border-black rounded-xl h-14 px-4 font-black text-lg focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-black uppercase tracking-widest px-1">{t.area}</label>
          <input 
            required
            value={formData.area}
            placeholder="ಉದಾ: ವಿಜಯನಗರ"
            onChange={e => setFormData({...formData, area: e.target.value})}
            className="w-full bg-white border-3 border-black rounded-xl h-14 px-4 font-black text-lg focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-6">
        <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-3 border-black">
          {t.cancel}
        </Button>
        <Button type="submit" className="flex-1 bg-black text-white">
          {t.save}
        </Button>
      </div>
    </form>
  );
}
