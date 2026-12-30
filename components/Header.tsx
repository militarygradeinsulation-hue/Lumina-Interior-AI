
import React from 'react';
import { User } from 'firebase/auth';
import { signInWithGoogle, logout } from '../services/firebaseService';

interface HeaderProps {
  user: User | null;
}

const Header: React.FC<HeaderProps> = ({ user }) => {
  return (
    <header className="sticky top-0 z-50 glass py-5 px-8">
      <div className="max-w-[1800px] mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-4 group cursor-pointer" onClick={() => window.location.reload()}>
          <div className="w-12 h-12 bg-black border border-primary/40 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(229,163,26,0.2)] group-hover:shadow-[0_0_30px_rgba(229,163,26,0.4)] transition-all duration-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-primary group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.642.316a6 6 0 01-3.86.517l-2.388-.477a2 2 0 00-1.022.547l-1.168 1.168a2 2 0 001.414 3.414h15.414a2 2 0 001.414-3.414l-1.168-1.168z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black tracking-tighter uppercase gradient-text-animated font-display">LUMINA</h1>
            <span className="text-[10px] font-bold text-primary/60 uppercase tracking-[0.3em] font-body">Interior Synth v3.0</span>
          </div>
        </div>
        
        <nav className="hidden lg:flex items-center gap-10">
          <a href="#" className="text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors font-body">Documentation</a>
          {user ? (
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 px-4 py-2 bg-muted/40 rounded-xl border border-primary/10">
                {user.photoURL && <img src={user.photoURL} alt={user.displayName || ''} className="w-6 h-6 rounded-full" />}
                <span className="text-[10px] font-black uppercase tracking-widest text-primary/80 font-body">{user.displayName}</span>
              </div>
              <button 
                onClick={logout}
                className="text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-destructive transition-colors font-body"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button 
              onClick={signInWithGoogle}
              className="relative group px-6 py-3 overflow-hidden rounded-xl border border-primary/30 transition-all"
            >
              <div className="absolute inset-0 bg-primary/10 group-hover:bg-primary/20 transition-colors"></div>
              <span className="relative text-xs font-black uppercase tracking-[0.2em] text-primary group-hover:text-primary transition-colors font-body">Connect Identity</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
