import React, { useState, useEffect } from 'react';
import { DemonLevel, PlayerStats, User, ChangelogEntry } from './types';
import { api, authStorage } from './services/api';
import { Navbar } from './components/Navbar';
import { DemonListView } from './components/DemonListView';
import { LeaderboardView } from './components/LeaderboardView';
import { DemonRouletteView } from './components/DemonRouletteView';
import { ChangelogView } from './components/ChangelogView';
import { AdminPanelView } from './components/AdminPanelView';
import { SubmitRecordModal } from './components/SubmitRecordModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { AuthModal } from './components/AuthModal';
import { Flame } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'list' | 'leaderboard' | 'roulette' | 'changelog' | 'admin'>('list');
  const [levels, setLevels] = useState<DemonLevel[]>([]);
  const [leaderboard, setLeaderboard] = useState<PlayerStats[]>([]);
  const [changelog, setChangelog] = useState<ChangelogEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);

  // Modals
  const [viewingProfileUsername, setViewingProfileUsername] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [preselectedSubmitLevelId, setPreselectedSubmitLevelId] = useState<string | undefined>(undefined);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Load Initial Data
  const loadAppData = async () => {
    try {
      const [levelsData, lbData, logsData] = await Promise.all([
        api.getLevels(),
        api.getLeaderboard(),
        api.getChangelog(),
      ]);
      setLevels(levelsData);
      setLeaderboard(lbData);
      setChangelog(logsData);

      try {
        localStorage.setItem('gd_demonlist_cached_levels', JSON.stringify(levelsData));
      } catch {}

      if (!selectedLevelId && levelsData.length > 0) {
        setSelectedLevelId(levelsData[0].id);
      }
    } catch (e) {
      console.error('Error loading app data:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentUser = async () => {
    try {
      const me = await api.getMe();
      setCurrentUser(me);
      if (me && (me.role === 'admin' || me.role === 'moderator')) {
        const pending = await api.getAdminRecords('pending');
        setPendingCount(pending.length);
      }
    } catch (e) {
      console.error('Error loading user session:', e);
    }
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem('gd_demonlist_cached_levels');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLevels(parsed);
          setSelectedLevelId(parsed[0].id);
          setLoading(false);
        }
      }
    } catch {}
    loadAppData();
    loadCurrentUser();
  }, []);

  const handleLogout = () => {
    authStorage.clearToken();
    setCurrentUser(null);
    if (currentTab === 'admin') {
      setCurrentTab('list');
    }
  };

  const handleOpenSubmit = (levelId?: string) => {
    setPreselectedSubmitLevelId(levelId);
    setShowSubmitModal(true);
  };

  const handleOpenProfile = (username: string) => {
    setViewingProfileUsername(username);
  };

  const handleRecordSubmitted = () => {
    loadAppData();
    if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'moderator')) {
      api.getAdminRecords('pending').then((recs) => setPendingCount(recs.length));
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#e0e0e6] flex flex-col selection:bg-red-600 selection:text-white font-sans">
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          // Guard admin tab if not admin
          if (tab === 'admin' && (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'moderator'))) {
            setShowAuthModal(true);
            return;
          }
          setCurrentTab(tab);
        }}
        currentUser={currentUser}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenSubmit={() => handleOpenSubmit()}
        onOpenProfile={handleOpenProfile}
        onLogout={handleLogout}
        pendingCount={pendingCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {loading ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-600 flex items-center justify-center text-red-500 shadow-xl shadow-red-950/50 animate-pulse">
              <Flame className="w-6 h-6 animate-bounce" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
              Loading Larpcrate Demonlist...
            </p>
          </div>
        ) : (
          <>
            {currentTab === 'list' && (
              <DemonListView
                levels={levels}
                selectedLevelId={selectedLevelId}
                onSelectLevel={(id) => setSelectedLevelId(id)}
                onOpenSubmitForLevel={(levelId) => handleOpenSubmit(levelId)}
                onOpenProfile={handleOpenProfile}
                currentUser={currentUser}
              />
            )}

            {currentTab === 'leaderboard' && (
              <LeaderboardView
                leaderboard={leaderboard}
                onOpenProfile={handleOpenProfile}
                currentUser={currentUser}
              />
            )}

            {currentTab === 'roulette' && (
              <DemonRouletteView
                levels={levels}
                onOpenLevel={(level) => {
                  setSelectedLevelId(level.id);
                  setCurrentTab('list');
                }}
              />
            )}

            {currentTab === 'changelog' && (
              <ChangelogView
                changelog={changelog}
                onSelectLevel={(levelName) => {
                  const found = levels.find((l) => l.name.toLowerCase() === levelName.toLowerCase());
                  if (found) {
                    setSelectedLevelId(found.id);
                    setCurrentTab('list');
                  }
                }}
              />
            )}

            {currentTab === 'admin' && currentUser && (
              <AdminPanelView
                levels={levels}
                onRefreshLevels={() => {
                  loadAppData();
                  api.getAdminRecords('pending').then((recs) => setPendingCount(recs.length));
                }}
                currentUser={currentUser}
                onOpenProfile={handleOpenProfile}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ffffff08] bg-[#08080a] py-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Flame className="w-4 h-4 text-red-500" />
            <span className="font-black text-gray-300 uppercase tracking-wider text-[11px]">LARPCRATE DEMONLIST</span>
            <span className="text-gray-600">/</span>
            <span className="text-[11px] text-gray-400">Pointercrate Standards</span>
          </div>

          <p className="text-gray-500 text-[11px]">
            Main List (#1 - #50) • Legacy List (#51+) • Demon Roulette • List Changelog
          </p>

          <div className="flex items-center space-x-3 text-gray-400 text-[11px]">
            {currentUser ? (
              <button
                onClick={() => handleOpenProfile(currentUser.username)}
                className="hover:text-red-400 transition-colors uppercase font-black tracking-wider"
              >
                Профиль ({currentUser.username})
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="hover:text-red-400 transition-colors uppercase font-black tracking-wider"
              >
                Войти в аккаунт
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Modals */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(user) => {
            setCurrentUser(user);
            loadAppData();
            if (user.role === 'admin' || user.role === 'moderator') {
              api.getAdminRecords('pending').then((recs) => setPendingCount(recs.length));
            }
          }}
        />
      )}

      {showSubmitModal && (
        <SubmitRecordModal
          levels={levels}
          preSelectedLevelId={preselectedSubmitLevelId}
          onClose={() => setShowSubmitModal(false)}
          currentUser={currentUser}
          onOpenAuth={() => {
            setShowSubmitModal(false);
            setShowAuthModal(true);
          }}
          onSuccessSubmitted={handleRecordSubmitted}
        />
      )}

      {viewingProfileUsername && (
        <PlayerProfileModal
          username={viewingProfileUsername}
          onClose={() => setViewingProfileUsername(null)}
          currentUser={currentUser}
          onUserUpdated={(u) => {
            setCurrentUser(u);
            loadAppData();
          }}
          onSelectLevel={(levelId) => {
            setSelectedLevelId(levelId);
            setCurrentTab('list');
          }}
        />
      )}
    </div>
  );
}
