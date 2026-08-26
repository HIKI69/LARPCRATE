import React, { useState, useMemo } from 'react';
import { DemonLevel, User } from '../types';
import { 
  Flame, 
  Trophy, 
  Search, 
  ExternalLink, 
  Copy, 
  Check, 
  Sparkles, 
  Play, 
  UserCheck, 
  Award,
  Video,
  Send
} from 'lucide-react';

interface DemonListViewProps {
  levels: DemonLevel[];
  selectedLevelId: string | null;
  onSelectLevel: (id: string) => void;
  onOpenSubmitForLevel: (levelId: string) => void;
  onOpenProfile: (username: string) => void;
  currentUser: User | null;
}

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? `https://www.youtube.com/embed/${match[2]}` : null;
}

export const DemonListView: React.FC<DemonListViewProps> = ({
  levels,
  selectedLevelId,
  onSelectLevel,
  onOpenSubmitForLevel,
  onOpenProfile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'main' | 'legacy'>('all');
  const [copiedId, setCopiedId] = useState(false);

  // Filter levels
  const filteredLevels = useMemo(() => {
    return levels.filter((lvl) => {
      const matchesSearch = 
        lvl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lvl.publisher.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lvl.verifier.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lvl.position.toString() === searchQuery.trim();

      if (!matchesSearch) return false;

      if (activeFilter === 'main') return lvl.position <= 50;
      if (activeFilter === 'legacy') return lvl.position > 50;
      return true;
    });
  }, [levels, searchQuery, activeFilter]);

  // Selected level or fallback to first
  const selectedLevel = useMemo(() => {
    if (selectedLevelId) {
      const found = levels.find((l) => l.id === selectedLevelId);
      if (found) return found;
    }
    return filteredLevels[0] || levels[0] || null;
  }, [levels, selectedLevelId, filteredLevels]);

  const handleCopyLevelId = (id: string) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const isMainList = selectedLevel && selectedLevel.position <= 50;
  const embedUrl = selectedLevel ? getYouTubeEmbedUrl(selectedLevel.videoUrl) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header / Announcement Bar */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#0c0c11] border border-[#ffffff08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center space-x-3.5">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-600/10 border border-red-500/20 text-red-500 shrink-0">
            <Flame className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white uppercase italic">
                Official Demonlist Ranking
              </h1>
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
                Top 50 + Legacy
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Positions <span className="text-red-400 font-bold">#1–#50</span> constitute the Main List and award list points. Positions <span className="text-gray-300 font-bold">#51+</span> are Legacy.
            </p>
          </div>
        </div>

        {/* Quick Filter pills */}
        <div className="flex items-center space-x-1.5 bg-[#08080a] p-1 rounded-lg border border-[#ffffff08] self-stretch sm:self-auto">
          <button
            id="filter-btn-all"
            onClick={() => setActiveFilter('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded text-xs font-bold transition-all uppercase tracking-wider ${
              activeFilter === 'all'
                ? 'bg-red-600 text-white shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            All ({levels.length})
          </button>
          <button
            id="filter-btn-main"
            onClick={() => setActiveFilter('main')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded text-xs font-bold transition-all uppercase tracking-wider ${
              activeFilter === 'main'
                ? 'bg-red-600 text-white shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Main List (1-50)
          </button>
          <button
            id="filter-btn-legacy"
            onClick={() => setActiveFilter('legacy')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded text-xs font-bold transition-all uppercase tracking-wider ${
              activeFilter === 'legacy'
                ? 'bg-[#1f1f26] text-white shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Legacy ({levels.filter((l) => l.position > 50).length})
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Demon list sidebar */}
        <aside className="lg:col-span-5 flex flex-col space-y-3 bg-[#08080a] border border-[#ffffff08] rounded-xl p-3 sm:p-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="demon-search-input"
              type="text"
              placeholder="Search level, publisher, or #rank..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#0c0c11] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 hover:text-gray-300 font-bold uppercase"
              >
                Clear
              </button>
            )}
          </div>

          {/* Level List Items */}
          <div className="h-[680px] overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
            {filteredLevels.length === 0 ? (
              <div className="p-8 text-center bg-[#0c0c11] rounded-lg border border-[#ffffff05]">
                <p className="text-xs text-gray-400">No demons found matching query</p>
              </div>
            ) : (
              filteredLevels.map((lvl) => {
                const isSelected = selectedLevel?.id === lvl.id;
                const isMain = lvl.position <= 50;

                return (
                  <button
                    key={lvl.id}
                    id={`demon-item-${lvl.id}`}
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`w-full text-left p-3 transition-all flex items-center justify-between group ${
                      isSelected
                        ? 'bg-[#121217] border-l-4 border-red-600 rounded-r-lg shadow-md'
                        : 'hover:bg-[#0c0c11] border-l-4 border-transparent rounded-r-lg'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      {/* Rank number */}
                      <span className={`text-xl font-black italic shrink-0 w-8 ${
                        isSelected 
                          ? 'text-red-500' 
                          : lvl.position <= 3 
                          ? 'text-amber-400' 
                          : 'text-gray-600 group-hover:text-gray-400'
                      }`}>
                        #{lvl.position}
                      </span>

                      {/* Level Name & Publisher */}
                      <div className="min-w-0">
                        <div className="flex items-center space-x-1.5">
                          <p className={`font-black text-sm truncate uppercase tracking-tight ${
                            isSelected ? 'text-white' : 'text-gray-300 group-hover:text-white'
                          }`}>
                            {lvl.name}
                          </p>
                          {lvl.position === 1 && (
                            <span className="w-2 h-2 rounded-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)]"></span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">
                          by <span className="text-gray-400 font-semibold">{lvl.publisher}</span>
                        </p>
                      </div>
                    </div>

                    {/* Right: Points or Legacy badge */}
                    <div className="shrink-0 pl-2 text-right">
                      {isMain ? (
                        <div className="flex items-center space-x-1 text-xs font-black text-amber-400 bg-amber-950/20 px-2 py-0.5 rounded border border-amber-900/30">
                          <Flame className="w-3 h-3 text-red-500" />
                          <span>{(lvl as any).points || 100} pts</span>
                        </div>
                      ) : (
                        <span className="text-[10px] uppercase font-bold text-gray-500 bg-[#121217] px-1.5 py-0.5 rounded border border-[#ffffff05]">
                          Legacy
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Column: Selected Level Inspection View */}
        <main className="lg:col-span-7 space-y-6">
          {selectedLevel ? (
            <div className="space-y-6">
              {/* Level Title & Header */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded ${
                    isMainList ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-gray-800 text-gray-400'
                  }`}>
                    {isMainList ? `RANK #${selectedLevel.position} • MAIN LIST` : `RANK #${selectedLevel.position} • LEGACY`}
                  </span>
                  <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">
                    {selectedLevel.difficulty}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <h2 className="text-4xl sm:text-6xl font-black tracking-tighter text-white italic uppercase">
                    {selectedLevel.name}
                  </h2>
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest block">Points Awarded</span>
                    <span className="text-2xl font-black text-amber-400 italic">
                      {isMainList ? `${(selectedLevel as any).points} PTS` : '0 PTS'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-400">
                  Published by <span className="text-white font-bold">{selectedLevel.publisher}</span> • Verified by <span className="text-white font-bold">{selectedLevel.verifier}</span>
                </p>
              </div>

              {/* Video Player Frame with Red Ambient Glow */}
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-red-600/30 via-red-900/10 to-transparent opacity-40 blur-xl rounded-xl -z-10"></div>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-[#ffffff10] shadow-2xl">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={selectedLevel.name}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                      <Video className="w-12 h-12 text-gray-600 mb-3" />
                      <p className="text-gray-300 font-semibold mb-2">Verification Footage</p>
                      <a
                        href={selectedLevel.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-red-600 hover:bg-red-500 text-white font-black px-4 py-2 rounded text-xs tracking-widest shadow-lg transition-all flex items-center gap-1.5 uppercase"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Watch on YouTube</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Level Metadata Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#0c0c11] border border-[#ffffff08] rounded-xl p-4">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block">Publisher</span>
                  <span className="text-sm font-black text-white truncate block mt-1">{selectedLevel.publisher}</span>
                </div>

                <div className="bg-[#0c0c11] border border-[#ffffff08] rounded-xl p-4">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block">Verifier</span>
                  <span className="text-sm font-black text-white truncate block mt-1">{selectedLevel.verifier}</span>
                </div>

                <div className="bg-[#0c0c11] border border-[#ffffff08] rounded-xl p-4">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block">Level ID</span>
                  <button
                    onClick={() => handleCopyLevelId(selectedLevel.levelId)}
                    className="flex items-center space-x-1.5 text-sm font-black text-white hover:text-red-400 transition-colors mt-1"
                    title="Click to copy ID"
                  >
                    <span>{selectedLevel.levelId || '—'}</span>
                    {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-gray-500" />}
                  </button>
                </div>

                <div className="bg-[#0c0c11] border border-[#ffffff08] rounded-xl p-4">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block">Requirement</span>
                  <span className="text-sm font-black text-white block mt-1">100% (Beat)</span>
                </div>
              </div>

              {/* Description if available */}
              {selectedLevel.description && (
                <div className="p-4 bg-[#0c0c11] rounded-xl border border-[#ffffff08] text-xs text-gray-300 leading-relaxed">
                  <span className="font-bold text-gray-400">Description: </span>
                  {selectedLevel.description}
                </div>
              )}

              {/* Submit CTA Banner */}
              <div className="p-5 rounded-xl bg-gradient-to-r from-red-950/40 via-[#0c0c11] to-[#0c0c11] border border-red-900/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black text-white uppercase italic">Did you conquer {selectedLevel.name}?</h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Submit valid video verification to claim {isMainList ? `${(selectedLevel as any).points} points` : 'your victor record'} on the leaderboard.
                  </p>
                </div>
                <button
                  id="submit-record-for-level-btn"
                  onClick={() => onOpenSubmitForLevel(selectedLevel.id)}
                  className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white font-black px-5 py-2.5 rounded text-xs tracking-widest shadow-lg shadow-red-900/20 active:scale-95 transition-all shrink-0 uppercase flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Record</span>
                </button>
              </div>

              {/* Verified Victors Table */}
              <div className="bg-[#0c0c11] border border-[#ffffff08] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#ffffff08] pb-3">
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                      Verified Victors ({selectedLevel.records?.length || 0})
                    </h3>
                  </div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">100% Progress Only</span>
                </div>

                {selectedLevel.records && selectedLevel.records.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedLevel.records.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 bg-[#08080a] rounded-lg border border-[#ffffff05] hover:border-[#ffffff15] flex items-center justify-between transition-colors"
                      >
                        <button
                          onClick={() => onOpenProfile(rec.username)}
                          className="flex items-center space-x-2 text-left hover:text-red-400 transition-colors min-w-0"
                        >
                          <span className="text-base">{rec.country || '🌐'}</span>
                          <span className="text-xs font-bold text-white truncate hover:text-red-400">
                            {rec.username}
                          </span>
                        </button>

                        <div className="flex items-center space-x-2 shrink-0">
                          <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded bg-green-950/30 border border-green-800/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]"></span>
                            <span className="text-[10px] font-black text-green-400">100%</span>
                          </div>
                          {rec.videoUrl && (
                            <a
                              href={rec.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-blue-400 hover:text-blue-300 font-bold uppercase tracking-wider p-1 bg-[#121217] rounded transition-colors"
                              title="Watch proof video"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-[#08080a] rounded-lg border border-[#ffffff05]">
                    <UserCheck className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-xs text-gray-400">No verified player victors recorded yet</p>
                    <p className="text-[10px] text-gray-600 mt-0.5">Be the first to submit a 100% completion!</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-[#0c0c11] rounded-xl border border-[#ffffff08]">
              <p className="text-gray-400">Select a demon level from the list</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

