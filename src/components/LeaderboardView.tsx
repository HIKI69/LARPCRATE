import React, { useState, useMemo } from 'react';
import { PlayerStats, User } from '../types';
import { Trophy, Medal, Search, Flame, Crown, Sparkles, ChevronRight, Globe, ArrowUpDown, Filter, RotateCcw, ShieldCheck } from 'lucide-react';

interface LeaderboardViewProps {
  leaderboard: PlayerStats[];
  onOpenProfile: (username: string) => void;
  currentUser: User | null;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  leaderboard,
  onOpenProfile,
  currentUser,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'points' | 'mainCount' | 'legacyCount' | 'alpha'>('points');
  const [roleFilter, setRoleFilter] = useState<'all' | 'player' | 'staff'>('all');
  const [hideZeroPoints, setHideZeroPoints] = useState<boolean>(false);

  // Extract all distinct countries
  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    for (const p of leaderboard) {
      if (p.country && p.country.trim() && p.country !== '🌐') {
        set.add(p.country.trim());
      }
    }
    return Array.from(set).sort();
  }, [leaderboard]);

  const filteredLeaderboard = useMemo(() => {
    let list = leaderboard.filter((p) => {
      const matchSearch = p.username.toLowerCase().includes(searchQuery.toLowerCase().trim());
      const matchCountry = selectedCountry === 'all' || p.country === selectedCountry;
      const matchRole =
        roleFilter === 'all'
          ? true
          : roleFilter === 'staff'
          ? p.role === 'admin' || p.role === 'moderator'
          : p.role === 'player';
      const matchZero = hideZeroPoints ? p.totalPoints > 0 : true;

      return matchSearch && matchCountry && matchRole && matchZero;
    });

    // Custom sorting
    list = [...list].sort((a, b) => {
      if (sortBy === 'points') {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return b.mainListBeatenCount - a.mainListBeatenCount;
      }
      if (sortBy === 'mainCount') {
        if (b.mainListBeatenCount !== a.mainListBeatenCount) return b.mainListBeatenCount - a.mainListBeatenCount;
        return b.totalPoints - a.totalPoints;
      }
      if (sortBy === 'legacyCount') {
        if (b.legacyListBeatenCount !== a.legacyListBeatenCount) return b.legacyListBeatenCount - a.legacyListBeatenCount;
        return b.totalPoints - a.totalPoints;
      }
      if (sortBy === 'alpha') {
        return a.username.localeCompare(b.username);
      }
      return 0;
    });

    return list;
  }, [leaderboard, searchQuery, selectedCountry, sortBy, roleFilter, hideZeroPoints]);

  const hasActiveFilters = searchQuery !== '' || selectedCountry !== 'all' || sortBy !== 'points' || roleFilter !== 'all' || hideZeroPoints;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCountry('all');
    setSortBy('points');
    setRoleFilter('all');
    setHideZeroPoints(false);
  };

  const top3 = useMemo(() => {
    // Only show podium from top of the unfiltered leaderboard if sorted by points
    return [
      leaderboard[0] || null,
      leaderboard[1] || null,
      leaderboard[2] || null,
    ];
  }, [leaderboard]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-black tracking-[0.2em] uppercase">
          <Trophy className="w-3.5 h-3.5" />
          <span>Global Leaderboard Ranking</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white italic uppercase tracking-tight">
          Top Demon Slayers
        </h1>
        <p className="text-xs sm:text-sm text-gray-400">
          Очки начисляются автоматически за верификацию и подтверждённые 100% прохождения демонов из Main List (Top 50).
        </p>
      </div>

      {/* Top 3 Podium (shown if at least 1 player has points) */}
      {top3[0] && top3[0].totalPoints > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 items-end">
          {/* #2 Silver */}
          {top3[1] && (
            <div
              id="podium-rank-2"
              onClick={() => onOpenProfile(top3[1]!.username)}
              className="order-2 md:order-1 bg-[#0c0c11] p-6 rounded-xl border border-[#ffffff15] shadow-2xl cursor-pointer hover:border-slate-400 transition-all group hover:-translate-y-1"
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="relative">
                  <div className="w-16 h-16 rounded-xl bg-[#08080a] border-2 border-slate-400 flex items-center justify-center text-2xl shadow-lg">
                    {top3[1].country || '🌐'}
                  </div>
                  <div className="absolute -bottom-2 -right-1 w-6 h-6 rounded-full bg-slate-300 text-black font-black text-xs flex items-center justify-center shadow-md">
                    2
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-lg text-white uppercase italic group-hover:text-slate-300 transition-colors">
                    {top3[1].username}
                  </h3>
                  <p className="text-xs text-gray-400">{top3[1].mainListBeatenCount} Main List Demons</p>
                </div>
                <div className="px-3 py-1 rounded bg-[#121217] border border-[#ffffff10] text-slate-200 font-black text-sm">
                  {top3[1].totalPoints.toLocaleString()} PTS
                </div>
                {top3[1].hardestDemon && (
                  <p className="text-[11px] text-gray-500 truncate max-w-full">
                    Hardest: <span className="text-gray-300 font-bold">#{top3[1].hardestDemon.position} {top3[1].hardestDemon.name}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* #1 Gold Champion */}
          {top3[0] && (
            <div
              id="podium-rank-1"
              onClick={() => onOpenProfile(top3[0]!.username)}
              className="order-1 md:order-2 bg-gradient-to-b from-amber-950/20 via-[#0c0c11] to-[#0c0c11] p-7 rounded-xl border-2 border-amber-500/80 shadow-2xl shadow-amber-950/40 cursor-pointer hover:border-amber-400 transition-all group hover:-translate-y-2 relative"
            >
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded bg-amber-500 text-black font-black text-[10px] tracking-widest flex items-center gap-1 shadow-lg uppercase">
                <Crown className="w-3 h-3 fill-current" />
                <span>RANK #1 SLAYER</span>
              </div>
              <div className="flex flex-col items-center text-center space-y-3 pt-2">
                <div className="relative">
                  <div className="w-20 h-20 rounded-xl bg-amber-950/40 border-2 border-amber-400 flex items-center justify-center text-3xl shadow-amber-500/20 shadow-xl">
                    {top3[0].country || '🌐'}
                  </div>
                  <div className="absolute -bottom-2 -right-1 w-7 h-7 rounded-full bg-amber-400 text-black font-black text-sm flex items-center justify-center shadow-md">
                    1
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-xl text-white uppercase italic group-hover:text-amber-300 transition-colors flex items-center justify-center gap-1.5">
                    <span>{top3[0].username}</span>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  </h3>
                  <p className="text-xs text-gray-400">{top3[0].mainListBeatenCount} Main List Demons</p>
                </div>
                <div className="px-4 py-1.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black text-base shadow-inner italic">
                  {top3[0].totalPoints.toLocaleString()} PTS
                </div>
                {top3[0].hardestDemon && (
                  <p className="text-xs text-gray-300">
                    Hardest: <span className="text-amber-400 font-bold">#{top3[0].hardestDemon.position} {top3[0].hardestDemon.name}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* #3 Bronze */}
          {top3[2] && (
            <div
              id="podium-rank-3"
              onClick={() => onOpenProfile(top3[2]!.username)}
              className="order-3 bg-[#0c0c11] p-6 rounded-xl border border-[#ffffff15] shadow-2xl cursor-pointer hover:border-amber-700 transition-all group hover:-translate-y-1"
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="relative">
                  <div className="w-16 h-16 rounded-xl bg-[#08080a] border-2 border-amber-700 flex items-center justify-center text-2xl shadow-lg">
                    {top3[2].country || '🌐'}
                  </div>
                  <div className="absolute -bottom-2 -right-1 w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs flex items-center justify-center shadow-md">
                    3
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-lg text-white uppercase italic group-hover:text-amber-500 transition-colors">
                    {top3[2].username}
                  </h3>
                  <p className="text-xs text-gray-400">{top3[2].mainListBeatenCount} Main List Demons</p>
                </div>
                <div className="px-3 py-1 rounded bg-[#121217] border border-[#ffffff10] text-amber-400 font-black text-sm">
                  {top3[2].totalPoints.toLocaleString()} PTS
                </div>
                {top3[2].hardestDemon && (
                  <p className="text-[11px] text-gray-500 truncate max-w-full">
                    Hardest: <span className="text-gray-300 font-bold">#{top3[2].hardestDemon.position} {top3[2].hardestDemon.name}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Leaderboard Filters Bar */}
      <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Title & Count */}
          <div className="flex items-center space-x-2">
            <Medal className="w-5 h-5 text-red-500" />
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white">
              Лидерборд ({filteredLeaderboard.length} / {leaderboard.length})
            </h2>
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="leaderboard-search-input"
              type="text"
              placeholder="Поиск по никнейму..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#ffffff08]">
          {/* Country Filter */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <Globe className="w-3 h-3 text-red-500" />
              <span>Страна / Регион</span>
            </label>
            <select
              id="leaderboard-country-filter"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="all">🌐 Все страны ({leaderboard.length})</option>
              {availableCountries.map((c) => {
                const count = leaderboard.filter((p) => p.country === c).length;
                return (
                  <option key={c} value={c}>
                    {c} ({count} игроков)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Sorting Method */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-amber-500" />
              <span>Сортировка</span>
            </label>
            <select
              id="leaderboard-sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="points">🔥 По очкам (Points)</option>
              <option value="mainCount">🏆 По демонам Main List (Top 50)</option>
              <option value="legacyCount">📜 По Legacy демонам</option>
              <option value="alpha">🔤 По алфавиту (Никнейм)</option>
            </select>
          </div>

          {/* Role Filter */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-blue-500" />
              <span>Роль / Статус</span>
            </label>
            <select
              id="leaderboard-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="all">Все роли</option>
              <option value="player">Только игроки</option>
              <option value="staff">Администраторы и модераторы</option>
            </select>
          </div>

          {/* Quick Actions */}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setHideZeroPoints(!hideZeroPoints)}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                hideZeroPoints
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-[#08080a] text-gray-400 border-[#ffffff10] hover:text-white'
              }`}
            >
              {hideZeroPoints ? '✓ Только с очками' : 'Скрыть 0 PTS'}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 transition-all flex items-center gap-1"
                title="Сбросить все фильтры"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сброс</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#08080a] text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] border-b border-[#ffffff08]">
                <th className="py-3.5 px-4 text-center w-16">Rank</th>
                <th className="py-3.5 px-4">Игрок</th>
                <th className="py-3.5 px-4 text-right">Очки</th>
                <th className="py-3.5 px-4 text-center hidden md:table-cell">Main (1-50)</th>
                <th className="py-3.5 px-4 text-center hidden md:table-cell">Legacy</th>
                <th className="py-3.5 px-4 hidden lg:table-cell">Hardest Demon</th>
                <th className="py-3.5 px-4 text-center w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ffffff05] text-sm">
              {filteredLeaderboard.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 text-xs">
                    <div className="flex flex-col items-center space-y-2">
                      <Filter className="w-6 h-6 text-gray-600" />
                      <p className="font-bold text-gray-400">Игроки не найдены по текущим фильтрам</p>
                      {hasActiveFilters && (
                        <button
                          onClick={resetFilters}
                          className="px-3 py-1.5 bg-[#121217] border border-[#ffffff10] rounded text-[11px] text-red-400 hover:text-white transition-colors"
                        >
                          Сбросить параметры поиска
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLeaderboard.map((player, idx) => {
                  const isCurrent = currentUser && currentUser.id === player.userId;
                  const displayRank = sortBy === 'points' ? player.rank : idx + 1;
                  const isTop1 = displayRank === 1 && player.totalPoints > 0;
                  const isTop2 = displayRank === 2 && player.totalPoints > 0;
                  const isTop3 = displayRank === 3 && player.totalPoints > 0;

                  return (
                    <tr
                      key={player.userId || player.username}
                      id={`leaderboard-row-${player.username}`}
                      onClick={() => onOpenProfile(player.username)}
                      className={`cursor-pointer transition-colors group ${
                        isCurrent
                          ? 'bg-red-950/30 hover:bg-red-950/50'
                          : 'hover:bg-[#121217]'
                      }`}
                    >
                      {/* Rank */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded font-black text-xs italic ${
                            isTop1
                              ? 'bg-amber-400 text-black shadow-md'
                              : isTop2
                              ? 'bg-slate-300 text-black'
                              : isTop3
                              ? 'bg-amber-700 text-white'
                              : displayRank <= 10 && player.totalPoints > 0
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : 'text-gray-500 font-bold'
                          }`}
                        >
                          #{displayRank}
                        </span>
                      </td>

                      {/* Player Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <span className="text-base">{player.country || '🌐'}</span>
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-xs text-white group-hover:text-red-400 transition-colors">
                                {player.username}
                              </span>
                              {isCurrent && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-red-600 text-white font-bold rounded uppercase">
                                  YOU
                                </span>
                              )}
                              {player.role === 'admin' && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-amber-950/80 text-amber-400 border border-amber-800/40 font-bold rounded uppercase">
                                  ADMIN
                                </span>
                              )}
                              {player.role === 'moderator' && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-blue-950/80 text-blue-400 border border-blue-800/40 font-bold rounded uppercase">
                                  MOD
                                </span>
                              )}
                            </div>
                            {player.bio && (
                              <p className="text-[11px] text-gray-500 truncate max-w-xs">{player.bio}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Points */}
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center space-x-1 text-xs font-black text-amber-400 bg-amber-950/20 px-2.5 py-1 rounded border border-amber-900/30">
                          <Flame className="w-3.5 h-3.5 text-red-500" />
                          <span>{player.totalPoints.toLocaleString()}</span>
                        </div>
                      </td>

                      {/* Main List Demonic count */}
                      <td className="py-3 px-4 text-center hidden md:table-cell">
                        <span className="text-xs font-bold text-white bg-[#08080a] px-2 py-0.5 rounded border border-[#ffffff08]">
                          {player.mainListBeatenCount} / 50
                        </span>
                      </td>

                      {/* Legacy Demons */}
                      <td className="py-3 px-4 text-center hidden md:table-cell">
                        <span className="text-xs font-semibold text-gray-400">
                          {player.legacyListBeatenCount}
                        </span>
                      </td>

                      {/* Hardest Demon */}
                      <td className="py-3 px-4 hidden lg:table-cell">
                        {player.hardestDemon ? (
                          <div className="flex items-center space-x-1 text-xs">
                            <span className="text-red-400 font-bold">#{player.hardestDemon.position}</span>
                            <span className="text-gray-300 font-medium truncate max-w-[160px]">{player.hardestDemon.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-600">—</span>
                        )}
                      </td>

                      {/* Profile Arrow */}
                      <td className="py-3 px-4 text-center">
                        <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-white transition-colors" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
