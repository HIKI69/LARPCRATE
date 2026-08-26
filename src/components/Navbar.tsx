import React, { useState } from 'react';
import { User } from '../types';
import { Shield, Trophy, ListOrdered, Send, User as UserIcon, LogIn, LogOut, Flame, Crown, Dices, History } from 'lucide-react';

interface NavbarProps {
  currentTab: 'list' | 'leaderboard' | 'roulette' | 'changelog' | 'admin';
  onSelectTab: (tab: 'list' | 'leaderboard' | 'roulette' | 'changelog' | 'admin') => void;
  currentUser: User | null;
  onOpenAuth: () => void;
  onOpenSubmit: () => void;
  onOpenProfile: (username: string) => void;
  onLogout: () => void;
  pendingCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  currentUser,
  onOpenAuth,
  onOpenSubmit,
  onOpenProfile,
  onLogout,
  pendingCount = 0,
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const isAdminOrMod = currentUser && (currentUser.role === 'admin' || currentUser.role === 'moderator');

  return (
    <header className="sticky top-0 z-40 bg-[#0c0c11] border-b border-[#ffffff10] shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Navigation */}
          <div className="flex items-center gap-5 lg:gap-8">
            <div 
              onClick={() => onSelectTab('list')}
              className="flex items-center space-x-2.5 cursor-pointer group select-none"
              id="nav-logo-btn"
            >
              <div className="relative flex items-center justify-center w-8 h-8 rounded bg-[#16161f] border border-[#ffffff15] group-hover:border-red-600/60 transition-colors">
                <Flame className="w-4 h-4 text-red-500 group-hover:text-red-400 transition-colors animate-pulse" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tighter text-white bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent">
                  LARPCRATE
                </span>
                <span className="text-[9px] uppercase font-black tracking-widest px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 border border-red-500/20">
                  DEMONLIST
                </span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex items-center space-x-5 text-xs sm:text-sm font-medium text-gray-400">
              <button
                id="nav-tab-list"
                onClick={() => onSelectTab('list')}
                className={`h-16 flex items-center gap-1.5 font-bold transition-all ${
                  currentTab === 'list'
                    ? 'text-white border-b-2 border-red-600'
                    : 'hover:text-white'
                }`}
              >
                <ListOrdered className="w-4 h-4" />
                <span>ТОП 50</span>
              </button>

              <button
                id="nav-tab-leaderboard"
                onClick={() => onSelectTab('leaderboard')}
                className={`h-16 flex items-center gap-1.5 font-bold transition-all ${
                  currentTab === 'leaderboard'
                    ? 'text-white border-b-2 border-red-600'
                    : 'hover:text-white'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>ЛИДЕРБОРДЫ</span>
              </button>

              <button
                id="nav-tab-roulette"
                onClick={() => onSelectTab('roulette')}
                className={`h-16 flex items-center gap-1.5 font-bold transition-all ${
                  currentTab === 'roulette'
                    ? 'text-white border-b-2 border-red-600'
                    : 'hover:text-white'
                }`}
              >
                <Dices className="w-4 h-4 text-red-400" />
                <span>РУЛЕТКА</span>
                <span className="px-1.5 py-0.2 bg-red-500/20 text-red-400 border border-red-500/30 text-[9px] font-black rounded uppercase">
                  GAME
                </span>
              </button>

              <button
                id="nav-tab-changelog"
                onClick={() => onSelectTab('changelog')}
                className={`h-16 flex items-center gap-1.5 font-bold transition-all ${
                  currentTab === 'changelog'
                    ? 'text-white border-b-2 border-red-600'
                    : 'hover:text-white'
                }`}
              >
                <History className="w-4 h-4 text-amber-400" />
                <span>ИСТОРИЯ</span>
              </button>

              {/* Admin Panel button */}
              {isAdminOrMod && (
                <button
                  id="nav-tab-admin"
                  onClick={() => onSelectTab('admin')}
                  className={`bg-[#ffffff08] hover:bg-[#ffffff12] border border-[#ffffff15] px-3 py-1.5 rounded text-xs font-bold transition-all text-red-400 flex items-center gap-1.5 ${
                    currentTab === 'admin' ? 'border-red-500/50 bg-red-500/10 text-white' : ''
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>АДМИН-ПАНЕЛЬ</span>
                  {pendingCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 text-[10px] font-black rounded-full bg-red-600 text-white animate-pulse">
                      {pendingCount}
                    </span>
                  )}
                </button>
              )}
            </nav>
          </div>

          {/* Right Action & User area */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Submit record button */}
            <button
              id="nav-submit-record-btn"
              onClick={onOpenSubmit}
              className="bg-red-600 hover:bg-red-500 text-white font-black px-4 sm:px-5 py-2 rounded text-xs tracking-widest shadow-lg shadow-red-900/20 active:scale-95 transition-all flex items-center gap-1.5 uppercase"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ОТПРАВИТЬ РЕКОРД</span>
              <span className="sm:hidden">РЕКОРД</span>
            </button>

            {/* Auth / Profile Area */}
            {currentUser ? (
              <div className="relative flex items-center gap-3">
                <div className="hidden sm:block h-8 w-[1px] bg-[#ffffff10] mx-1"></div>
                
                <button
                  id="nav-user-dropdown-btn"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-3 text-left group"
                >
                  <div className="hidden sm:block text-right">
                    <div className="text-xs font-bold text-white flex items-center justify-end gap-1">
                      <span>{currentUser.username}</span>
                      {currentUser.role === 'admin' && (
                        <Crown className="w-3 h-3 text-amber-400" />
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500 uppercase tracking-widest">
                      {currentUser.country || '🌐'} {currentUser.role === 'admin' ? 'ADMIN' : currentUser.role === 'moderator' ? 'MOD' : 'PLAYER'}
                    </div>
                  </div>

                  <div className="w-9 h-9 rounded bg-gradient-to-br from-indigo-600 to-purple-700 border border-[#ffffff20] flex items-center justify-center font-black text-xs text-white shadow-md group-hover:border-red-500/50 transition-colors">
                    {currentUser.username.substring(0, 1).toUpperCase()}
                  </div>
                </button>

                {/* Dropdown menu */}
                {showUserMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowUserMenu(false)}
                    />
                    <div className="absolute right-0 top-12 mt-2 w-52 bg-[#121217] border border-[#ffffff15] rounded-xl shadow-2xl z-20 py-2 divide-y divide-[#ffffff08] animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-4 py-2">
                        <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Профиль</p>
                        <p className="text-xs font-bold text-white truncate">{currentUser.username}</p>
                      </div>

                      <div className="py-1">
                        <button
                          id="menu-view-profile-btn"
                          onClick={() => {
                            setShowUserMenu(false);
                            onOpenProfile(currentUser.username);
                          }}
                          className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-gray-300 hover:text-white hover:bg-[#1c1c24] transition-colors text-left"
                        >
                          <UserIcon className="w-3.5 h-3.5 text-red-500" />
                          <span>Мой профиль</span>
                        </button>

                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onSelectTab('roulette');
                          }}
                          className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-gray-300 hover:text-white hover:bg-[#1c1c24] transition-colors text-left"
                        >
                          <Dices className="w-3.5 h-3.5 text-amber-500" />
                          <span>Рулетка демонов</span>
                        </button>

                        {isAdminOrMod && (
                          <button
                            id="menu-admin-panel-btn"
                            onClick={() => {
                              setShowUserMenu(false);
                              onSelectTab('admin');
                            }}
                            className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-amber-400 hover:text-amber-300 hover:bg-[#1c1c24] transition-colors text-left"
                          >
                            <Shield className="w-3.5 h-3.5" />
                            <span>Админ-панель</span>
                          </button>
                        )}
                      </div>

                      <button
                        id="menu-signout-btn"
                        onClick={() => {
                          setShowUserMenu(false);
                          onLogout();
                        }}
                        className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/20 transition-colors text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Выйти из аккаунта</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                id="nav-auth-btn"
                onClick={onOpenAuth}
                className="bg-[#ffffff08] hover:bg-[#ffffff12] border border-[#ffffff15] px-4 py-2 rounded text-xs font-bold transition-all text-white flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-red-400" />
                <span>ВОЙТИ</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile secondary navigation bar */}
        <div className="flex md:hidden items-center justify-between py-2 border-t border-[#ffffff08] overflow-x-auto space-x-1">
          <button
            id="mobile-tab-list"
            onClick={() => onSelectTab('list')}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
              currentTab === 'list' ? 'text-white bg-red-600/20 border border-red-500/30' : 'text-gray-400'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>ТОП 50</span>
          </button>
          <button
            id="mobile-tab-leaderboard"
            onClick={() => onSelectTab('leaderboard')}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
              currentTab === 'leaderboard' ? 'text-white bg-red-600/20 border border-red-500/30' : 'text-gray-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>ТОП</span>
          </button>
          <button
            id="mobile-tab-roulette"
            onClick={() => onSelectTab('roulette')}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
              currentTab === 'roulette' ? 'text-white bg-red-600/20 border border-red-500/30' : 'text-gray-400'
            }`}
          >
            <Dices className="w-3.5 h-3.5 text-red-400" />
            <span>РУЛЕТКА</span>
          </button>
          <button
            id="mobile-tab-changelog"
            onClick={() => onSelectTab('changelog')}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
              currentTab === 'changelog' ? 'text-white bg-red-600/20 border border-red-500/30' : 'text-gray-400'
            }`}
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>ИСТОРИЯ</span>
          </button>
          {isAdminOrMod && (
            <button
              id="mobile-tab-admin"
              onClick={() => onSelectTab('admin')}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
                currentTab === 'admin' ? 'text-red-400 bg-red-950/60 border border-red-800/40' : 'text-gray-400'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-red-400" />
              <span>АДМИН</span>
              {pendingCount > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
