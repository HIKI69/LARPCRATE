import React, { useState, useEffect } from 'react';
import { PlayerStats, User, DemonRecord } from '../types';
import { api } from '../services/api';
import { 
  X, 
  Trophy, 
  Flame, 
  ExternalLink, 
  Edit3, 
  Check, 
  Shield, 
  KeyRound, 
  Video, 
  Clock, 
  AlertCircle,
  Youtube,
  Twitch,
  Award
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PlayerProfileModalProps {
  username: string;
  onClose: () => void;
  currentUser: User | null;
  onUserUpdated: (user: User) => void;
  onSelectLevel: (levelId: string) => void;
}

const COUNTRY_OPTIONS = ['🇷🇺', '🇺🇸', '🇰🇷', '🇯🇵', '🇩🇪', '🇬🇧', '🇫🇷', '🇨🇦', '🇧🇷', '🇺🇦', '🇰🇿', '🇧🇾', '🇵🇱', '🇪🇸', '🇮🇹', '🌐'];

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  username,
  onClose,
  currentUser,
  onUserUpdated,
  onSelectLevel,
}) => {
  const [profile, setProfile] = useState<PlayerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [myRecords, setMyRecords] = useState<DemonRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'beaten' | 'submissions' | 'edit'>('beaten');

  // Edit fields
  const [selectedCountry, setSelectedCountry] = useState('🇷🇺');
  const [bio, setBio] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [twitchUrl, setTwitchUrl] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [adminCodeStatus, setAdminCodeStatus] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isOwnProfile = currentUser && currentUser.username.toLowerCase() === username.toLowerCase();

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getPlayerProfile(username);
      setProfile(data);
      if (data) {
        setSelectedCountry(data.country || '🌐');
        setBio(data.bio || '');
        setYoutubeUrl(data.youtubeUrl || '');
        setTwitchUrl(data.twitchUrl || '');
      }

      if (isOwnProfile) {
        const recs = await api.getMyRecords();
        setMyRecords(recs);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [username, isOwnProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateProfile({
        country: selectedCountry,
        bio,
        youtubeUrl,
        twitchUrl,
      });
      onUserUpdated(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      loadData();
    } catch (e: any) {
      alert(e.message || 'Ошибка сохранения');
    }
  };

  const handleClaimAdmin = async () => {
    if (!adminCode.trim()) return;
    try {
      const res = await api.claimAdmin(adminCode.trim());
      if (res.success) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        setAdminCodeStatus('Успешно! Права администратора получены.');
        onUserUpdated(res.user);
        loadData();
      }
    } catch (e: any) {
      setAdminCodeStatus(e.message || 'Неверный код');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="fixed inset-0" 
        onClick={onClose} 
      />

      <div className="relative w-full max-w-2xl bg-[#0c0c11] border border-[#ffffff10] rounded-xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col">
        {/* Modal Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff08] bg-[#08080a]">
          <div className="flex items-center space-x-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="font-black text-xs uppercase tracking-[0.2em] text-white">Player Profile</h2>
          </div>
          <button
            id="close-profile-modal-btn"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#121217] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-6 flex-1 custom-scrollbar">
          {loading ? (
            <div className="py-16 text-center text-gray-500 text-xs uppercase tracking-widest">Loading profile...</div>
          ) : profile ? (
            <>
              {/* Profile Card */}
              <div className="p-5 rounded-xl bg-[#08080a] border border-[#ffffff08] flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
                <div className="flex items-center space-x-4 text-center sm:text-left">
                  <div className="w-16 h-16 rounded-xl bg-[#0c0c11] border border-[#ffffff10] flex items-center justify-center text-3xl shadow-lg shrink-0">
                    {profile.country || '🌐'}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                      <h3 className="text-xl font-black text-white uppercase italic">{profile.username}</h3>
                      {profile.role === 'admin' && (
                        <span className="text-[9px] px-2 py-0.5 bg-amber-950/80 text-amber-400 border border-amber-800/60 font-black rounded uppercase tracking-wider">
                          Administrator
                        </span>
                      )}
                      {profile.role === 'moderator' && (
                        <span className="text-[9px] px-2 py-0.5 bg-blue-950/80 text-blue-400 border border-blue-800/60 font-black rounded uppercase tracking-wider">
                          Moderator
                        </span>
                      )}
                    </div>
                    {profile.bio && (
                      <p className="text-xs text-gray-300 mt-1 max-w-sm">{profile.bio}</p>
                    )}

                    {/* Socials */}
                    <div className="flex items-center justify-center sm:justify-start space-x-2 mt-2">
                      {profile.youtubeUrl && (
                        <a
                          href={profile.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 bg-[#121217] px-2 py-0.5 rounded border border-[#ffffff08]"
                        >
                          <Youtube className="w-3.5 h-3.5" />
                          <span>YouTube</span>
                        </a>
                      )}
                      {profile.twitchUrl && (
                        <a
                          href={profile.twitchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 bg-[#121217] px-2 py-0.5 rounded border border-[#ffffff08]"
                        >
                          <Twitch className="w-3.5 h-3.5" />
                          <span>Twitch</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Score & Rank highlight */}
                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto p-3 sm:p-0 bg-[#0c0c11] sm:bg-transparent rounded-lg border sm:border-0 border-[#ffffff08]">
                  <div className="text-left sm:text-right">
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider">Leaderboard Rank</p>
                    <p className="text-xl font-black text-white italic">#{profile.rank}</p>
                  </div>
                  <div className="text-right mt-0 sm:mt-1">
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider">Total Score</p>
                    <div className="flex items-center space-x-1 text-base font-black text-amber-400">
                      <Flame className="w-4 h-4 text-red-500" />
                      <span>{profile.totalPoints.toLocaleString()} PTS</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats Highlights Grid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 bg-[#08080a] rounded-xl border border-[#ffffff08] text-center">
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Main List (1-50)</p>
                  <p className="text-xl font-black text-red-400 mt-0.5">{profile.mainListBeatenCount}</p>
                </div>
                <div className="p-3.5 bg-[#08080a] rounded-xl border border-[#ffffff08] text-center">
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Legacy List</p>
                  <p className="text-xl font-black text-gray-300 mt-0.5">{profile.legacyListBeatenCount}</p>
                </div>
                <div className="p-3.5 bg-[#08080a] rounded-xl border border-[#ffffff08] text-center">
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Hardest Demon</p>
                  <p className="text-xs font-bold text-amber-400 truncate mt-1">
                    {profile.hardestDemon ? `#${profile.hardestDemon.position} ${profile.hardestDemon.name}` : '—'}
                  </p>
                </div>
              </div>

              {/* Navigation Tabs inside modal */}
              <div className="flex items-center space-x-2 border-b border-[#ffffff08] pb-2">
                <button
                  id="tab-profile-beaten"
                  onClick={() => setActiveTab('beaten')}
                  className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                    activeTab === 'beaten'
                      ? 'bg-red-600 text-white shadow'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Beaten Demons ({profile.records.length})
                </button>

                {isOwnProfile && (
                  <>
                    <button
                      id="tab-profile-submissions"
                      onClick={() => setActiveTab('submissions')}
                      className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                        activeTab === 'submissions'
                          ? 'bg-red-600 text-white shadow'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      My Submissions ({myRecords.length})
                    </button>

                    <button
                      id="tab-profile-edit"
                      onClick={() => setActiveTab('edit')}
                      className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors flex items-center space-x-1 ${
                        activeTab === 'edit'
                          ? 'bg-[#121217] text-white border border-[#ffffff15]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Settings</span>
                    </button>
                  </>
                )}
              </div>

              {/* Tab 1: Beaten Demons List */}
              {activeTab === 'beaten' && (
                <div className="space-y-2">
                  {profile.records.length === 0 ? (
                    <div className="p-8 text-center bg-[#08080a] rounded-xl border border-[#ffffff08]">
                      <p className="text-xs text-gray-400">This player has no verified demon completions yet.</p>
                    </div>
                  ) : (
                    profile.records.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 bg-[#08080a] rounded-xl border border-[#ffffff08] flex items-center justify-between hover:border-[#ffffff15] transition-colors"
                      >
                        <button
                          onClick={() => {
                            onClose();
                            onSelectLevel(rec.levelId);
                          }}
                          className="flex items-center space-x-2 text-left hover:text-red-400 transition-colors"
                        >
                          <Award className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="text-xs font-bold text-white hover:text-red-400">
                            {rec.levelName}
                          </span>
                        </button>

                        <div className="flex items-center space-x-3">
                          {rec.pointsAwarded > 0 ? (
                            <span className="text-[11px] font-black text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/40">
                              +{rec.pointsAwarded} PTS
                            </span>
                          ) : (
                            <span className="text-[9px] uppercase font-black text-gray-500 bg-[#121217] px-1.5 py-0.5 rounded">
                              Legacy
                            </span>
                          )}

                          {rec.videoUrl && (
                            <a
                              href={rec.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-400 hover:text-red-400 p-1 bg-[#121217] rounded transition-colors"
                              title="Video Proof"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Own Submissions History */}
              {activeTab === 'submissions' && isOwnProfile && (
                <div className="space-y-2">
                  {myRecords.length === 0 ? (
                    <div className="p-8 text-center bg-[#08080a] rounded-xl border border-[#ffffff08]">
                      <p className="text-xs text-gray-400">You haven't submitted any records yet.</p>
                    </div>
                  ) : (
                    myRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 bg-[#08080a] rounded-xl border border-[#ffffff08] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-xs text-white">{rec.levelName}</span>
                            <span className="text-xs text-emerald-400 font-semibold">{rec.percentage}%</span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Submitted: {new Date(rec.submittedAt).toLocaleDateString()}
                          </p>
                          {rec.rejectReason && (
                            <p className="text-xs text-rose-400 mt-1 bg-rose-950/40 px-2 py-1 rounded border border-rose-900/40">
                              Reject Reason: {rec.rejectReason}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center space-x-2 self-end sm:self-center">
                          {rec.status === 'pending' && (
                            <span className="flex items-center space-x-1 text-xs font-bold text-amber-400 bg-amber-950/50 px-2.5 py-1 rounded border border-amber-800/40">
                              <Clock className="w-3.5 h-3.5 animate-spin" />
                              <span>Pending</span>
                            </span>
                          )}
                          {rec.status === 'approved' && (
                            <span className="flex items-center space-x-1 text-xs font-bold text-emerald-400 bg-emerald-950/50 px-2.5 py-1 rounded border border-emerald-800/40">
                              <Check className="w-3.5 h-3.5" />
                              <span>Approved (+{rec.pointsAwarded} PTS)</span>
                            </span>
                          )}
                          {rec.status === 'rejected' && (
                            <span className="flex items-center space-x-1 text-xs font-bold text-rose-400 bg-rose-950/50 px-2.5 py-1 rounded border border-rose-800/40">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Rejected</span>
                            </span>
                          )}
                          {rec.videoUrl && (
                            <a
                              href={rec.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 text-gray-400 hover:text-white bg-[#121217] rounded"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Edit Profile & Admin Key */}
              {activeTab === 'edit' && isOwnProfile && (
                <div className="space-y-6">
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    {/* Country Selector */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5">
                        Country Flag / Region:
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {COUNTRY_OPTIONS.map((c) => (
                          <button
                            type="button"
                            key={c}
                            onClick={() => setSelectedCountry(c)}
                            className={`px-2.5 py-1 text-lg rounded border transition-colors ${
                              selectedCountry === c
                                ? 'bg-red-950/80 border-red-500 scale-105 shadow'
                                : 'bg-[#08080a] border-[#ffffff10] hover:border-gray-500'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Bio */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                        About Me (Bio):
                      </label>
                      <textarea
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="e.g. Extreme Demon Slayer, 360hz, Top 10 Victor..."
                        className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                      />
                    </div>

                    {/* YouTube URL */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                        YouTube Channel URL:
                      </label>
                      <input
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://youtube.com/@username"
                        className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                      />
                    </div>

                    {/* Twitch URL */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                        Twitch Channel URL:
                      </label>
                      <input
                        type="url"
                        value={twitchUrl}
                        onChange={(e) => setTwitchUrl(e.target.value)}
                        placeholder="https://twitch.tv/username"
                        className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-red-600"
                      />
                    </div>

                    <button
                      type="submit"
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider rounded shadow transition-colors flex items-center space-x-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Save Profile</span>
                    </button>

                    {saveSuccess && (
                      <p className="text-xs text-emerald-400 font-bold">Profile successfully updated!</p>
                    )}
                  </form>

                  {/* Secret Admin Passcode Section */}
                  <div className="p-4 rounded-xl bg-[#08080a] border border-amber-900/40 space-y-3">
                    <div className="flex items-center space-x-2 text-amber-400">
                      <KeyRound className="w-4 h-4" />
                      <h4 className="text-xs font-black uppercase tracking-wider">Claim Administrator Privileges</h4>
                    </div>
                    <p className="text-xs text-gray-400">
                      If you have an administrative claim token, enter it below to elevate your account permissions:
                    </p>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={adminCode}
                        onChange={(e) => setAdminCode(e.target.value)}
                        placeholder="Passcode (e.g. POINTERCRATE_ADMIN_2025)"
                        className="flex-1 px-3 py-1.5 bg-[#0c0c11] border border-[#ffffff10] rounded text-xs text-white placeholder-gray-600 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={handleClaimAdmin}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider rounded transition-colors"
                      >
                        Claim
                      </button>
                    </div>
                    {adminCodeStatus && (
                      <p className="text-xs font-bold text-amber-400">{adminCodeStatus}</p>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-8 text-center text-gray-500 text-xs">Profile not found</div>
          )}
        </div>
      </div>
    </div>
  );
};
