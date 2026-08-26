import React, { useState, useEffect } from 'react';
import { DemonLevel, User } from '../types';
import { api } from '../services/api';
import { 
  X, 
  Send, 
  Video, 
  Link as LinkIcon, 
  CheckCircle2, 
  AlertCircle, 
  Flame, 
  LogIn, 
  FileText,
  Search
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SubmitRecordModalProps {
  levels: DemonLevel[];
  preSelectedLevelId?: string;
  onClose: () => void;
  currentUser: User | null;
  onOpenAuth: () => void;
  onSuccessSubmitted: () => void;
}

export const SubmitRecordModal: React.FC<SubmitRecordModalProps> = ({
  levels,
  preSelectedLevelId,
  onClose,
  currentUser,
  onOpenAuth,
  onSuccessSubmitted,
}) => {
  const [levelId, setLevelId] = useState(preSelectedLevelId || (levels[0]?.id || ''));
  const [percentage, setPercentage] = useState<number>(100);
  const [videoUrl, setVideoUrl] = useState('');
  const [rawFootageUrl, setRawFootageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [searchLevelText, setSearchLevelText] = useState('');

  useEffect(() => {
    if (preSelectedLevelId) {
      setLevelId(preSelectedLevelId);
    }
  }, [preSelectedLevelId]);

  const selectedLevel = levels.find((l) => l.id === levelId);

  const filteredLevels = levels.filter((lvl) => 
    lvl.name.toLowerCase().includes(searchLevelText.toLowerCase()) ||
    lvl.position.toString() === searchLevelText.trim()
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    if (!levelId) {
      setError('Выберите уровень из списка');
      return;
    }

    if (!videoUrl.trim()) {
      setError('Укажите ссылку на видео прохождения (YouTube, Twitch и т.д.)');
      return;
    }

    // Basic URL validation
    if (!videoUrl.startsWith('http://') && !videoUrl.startsWith('https://')) {
      setError('Ссылка должна начинаться с https://');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api.submitRecord({
        levelId,
        percentage,
        videoUrl: videoUrl.trim(),
        rawFootageUrl: rawFootageUrl.trim() || undefined,
      });

      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });

      setSubmittedSuccess(true);
      onSuccessSubmitted();
    } catch (err: any) {
      setError(err.message || 'Ошибка отправки рекорда');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="fixed inset-0" 
        onClick={onClose} 
      />

      <div className="relative w-full max-w-lg bg-[#0c0c11] border border-[#ffffff10] rounded-xl shadow-2xl overflow-hidden z-10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff08] bg-[#08080a]">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded bg-red-950/80 border border-red-800/40 text-red-400">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-black text-xs uppercase tracking-[0.2em] text-white">Submit Demon Record</h2>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider">Submit completion for list moderation</p>
            </div>
          </div>
          <button
            id="close-submit-modal-btn"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#121217] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {!currentUser ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-xl bg-[#08080a] border border-[#ffffff10] flex items-center justify-center mx-auto text-red-400">
                <LogIn className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">Authentication Required</h3>
                <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                  To submit a record and earn points on the global leaderboard, please sign in or register.
                </p>
              </div>
              <button
                id="submit-modal-login-btn"
                onClick={onOpenAuth}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded shadow-lg transition-all"
              >
                Sign In / Register
              </button>
            </div>
          ) : submittedSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-xl bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400 shadow-emerald-500/20 shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">Record Submitted Successfully!</h3>
                <p className="text-xs text-gray-300 mt-1 max-w-sm mx-auto">
                  Your record submission for <span className="text-red-400 font-bold">{selectedLevel?.name}</span> has been forwarded to the list moderators.
                </p>
              </div>
              <button
                id="submit-success-close-btn"
                onClick={onClose}
                className="px-6 py-2 bg-[#121217] hover:bg-[#1a1a22] text-gray-200 font-black text-xs uppercase tracking-wider rounded transition-colors"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Logged in user info */}
              <div className="p-3 bg-[#08080a] rounded border border-[#ffffff08] flex items-center justify-between text-xs">
                <span className="text-gray-400 text-[10px] font-black uppercase tracking-wider">Submitter:</span>
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>{currentUser.country || '🌐'}</span>
                  <span>{currentUser.username}</span>
                </span>
              </div>

              {/* Level Selector */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5">
                  Select Demon Level: <span className="text-red-500">*</span>
                </label>
                
                {/* Search in dropdown */}
                <div className="relative mb-1.5">
                  <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Quick search level..."
                    value={searchLevelText}
                    onChange={(e) => setSearchLevelText(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <select
                  id="submit-record-level-select"
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white focus:outline-none focus:border-red-600"
                  required
                >
                  {filteredLevels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      #{lvl.position} {lvl.name} ({lvl.position <= 50 ? `${(lvl as any).points} PTS` : 'Legacy'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Completion Percentage */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                  Completion Percentage (%): <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    id="submit-percentage-input"
                    type="number"
                    min="100"
                    max="100"
                    value={percentage}
                    onChange={(e) => setPercentage(Number(e.target.value))}
                    className="w-24 px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs font-bold text-emerald-400 focus:outline-none focus:border-red-600"
                    required
                  />
                  <span className="text-xs text-gray-400">
                    Only <span className="text-white font-bold">100%</span> completions are accepted for the Demonlist.
                  </span>
                </div>
              </div>

              {/* Video Proof URL */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                  Video Proof URL: <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Video className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="submit-video-url-input"
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
                <p className="text-[10px] text-gray-500 mt-1">
                  Video must include full gameplay, audible clicks, and the end screen.
                </p>
              </div>

              {/* Raw Footage URL */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                  Raw Footage / Uncut VOD URL (Optional):
                </label>
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="submit-raw-url-input"
                    type="url"
                    placeholder="Google Drive, YouTube unlisted or Twitch VOD"
                    value={rawFootageUrl}
                    onChange={(e) => setRawFootageUrl(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-950/40 border border-red-900/60 rounded flex items-center space-x-2 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                id="submit-record-form-btn"
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-950/60 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{loading ? 'Submitting...' : 'Submit Record for Review'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
