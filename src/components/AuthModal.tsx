import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../services/api';
import { X, LogIn, UserPlus, Shield, Lock, User as UserIcon, AlertCircle, Sparkles, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: User) => void;
}

const COUNTRY_FLAGS = ['🇷🇺', '🇺🇸', '🇰🇷', '🇯🇵', '🇩🇪', '🇬🇧', '🇫🇷', '🇨🇦', '🇧🇷', '🇺🇦', '🇰🇿', '🇧🇾', '🇵🇱', '🇪🇸', '🇮🇹', '🌐'];

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onSuccess }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('🇷🇺');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Заполните все обязательные поля');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (tab === 'register') {
        const res = await api.register(username.trim(), password, country);
        confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
        onSuccess(res.user);
        onClose();
      } else {
        const res = await api.login(username.trim(), password);
        onSuccess(res.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Произошла ошибка');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (uname: string, pass: string) => {
    setUsername(uname);
    setPassword(pass);
    setTab('login');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-[#0c0c11] border border-[#ffffff10] rounded-xl shadow-2xl overflow-hidden z-10">
        {/* Header with tabs */}
        <div className="bg-[#08080a] px-6 pt-5 pb-3 border-b border-[#ffffff08]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-black text-xs uppercase tracking-[0.2em] text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-red-500" />
              <span>Demonlist Account</span>
            </h2>
            <button
              id="close-auth-modal-btn"
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#121217] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center space-x-2 bg-[#0c0c11] p-1 rounded-lg border border-[#ffffff08]">
            <button
              id="auth-tab-login"
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`flex-1 py-1.5 rounded text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 ${
                tab === 'login'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              id="auth-tab-register"
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`flex-1 py-1.5 rounded text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 ${
                tab === 'register'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Username */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
              Geometry Dash Nickname: <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-username-input"
                type="text"
                required
                placeholder="Your GD Nickname"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
              Password: <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password-input"
                type="password"
                required
                placeholder="At least 4 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
              />
            </div>
          </div>

          {/* Country Selection for Registration */}
          {tab === 'register' && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5">
                Country Flag / Region:
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 bg-[#08080a] rounded border border-[#ffffff10]">
                {COUNTRY_FLAGS.map((flag) => (
                  <button
                    type="button"
                    key={flag}
                    onClick={() => setCountry(flag)}
                    className={`px-2 py-1 text-base rounded transition-transform ${
                      country === flag
                        ? 'bg-red-950/80 border border-red-500 scale-105 shadow'
                        : 'hover:bg-[#121217] opacity-70 hover:opacity-100'
                    }`}
                  >
                    {flag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/60 rounded flex items-center space-x-2 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit button */}
          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-950/60 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {tab === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>
              {loading
                ? 'Processing...'
                : tab === 'login'
                ? 'Sign In to Account'
                : 'Create Account'}
            </span>
          </button>

          {/* Demo test logins helper */}
          <div className="pt-3 border-t border-[#ffffff08] space-y-2">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider text-center font-bold">
              Quick Login for Platform Testing:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="quick-login-admin-btn"
                onClick={() => handleQuickLogin('admin', 'adminpassword123')}
                className="px-2.5 py-1.5 bg-amber-950/40 hover:bg-amber-950/70 border border-amber-800/40 text-amber-300 rounded text-[10px] font-black uppercase tracking-wider text-left transition-colors truncate"
              >
                👑 Login as Admin
              </button>
              <button
                type="button"
                id="quick-login-zoink-btn"
                onClick={() => handleQuickLogin('Zoink', 'player123')}
                className="px-2.5 py-1.5 bg-[#08080a] hover:bg-[#121217] border border-[#ffffff10] text-gray-300 rounded text-[10px] font-black uppercase tracking-wider text-left transition-colors truncate"
              >
                🎮 Login as Zoink (#1)
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
