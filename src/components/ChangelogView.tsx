import React, { useState, useMemo } from 'react';
import { ChangelogEntry } from '../types';
import { History, PlusCircle, ArrowUpDown, Trash2, CheckCircle2, Search, Filter, Calendar, Sparkles } from 'lucide-react';

interface ChangelogViewProps {
  changelog: ChangelogEntry[];
  onSelectLevel?: (levelName: string) => void;
}

export const ChangelogView: React.FC<ChangelogViewProps> = ({
  changelog,
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredEntries = useMemo(() => {
    return changelog.filter((entry) => {
      const matchType = filterType === 'all' || entry.type === filterType;
      const matchSearch =
        entry.details.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        (entry.levelName && entry.levelName.toLowerCase().includes(searchQuery.toLowerCase().trim()));
      return matchType && matchSearch;
    });
  }, [changelog, filterType, searchQuery]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const getEntryIcon = (type: ChangelogEntry['type']) => {
    switch (type) {
      case 'level_added':
        return <PlusCircle className="w-4 h-4 text-emerald-400" />;
      case 'level_moved':
        return <ArrowUpDown className="w-4 h-4 text-amber-400" />;
      case 'level_deleted':
        return <Trash2 className="w-4 h-4 text-red-400" />;
      case 'record_approved':
        return <CheckCircle2 className="w-4 h-4 text-blue-400" />;
      default:
        return <History className="w-4 h-4 text-gray-400" />;
    }
  };

  const getBadgeStyle = (type: ChangelogEntry['type']) => {
    switch (type) {
      case 'level_added':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'level_moved':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'level_deleted':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'record_approved':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getTypeLabel = (type: ChangelogEntry['type']) => {
    switch (type) {
      case 'level_added':
        return 'Уровень добавлен';
      case 'level_moved':
        return 'Смена позиции';
      case 'level_deleted':
        return 'Уровень удален';
      case 'record_approved':
        return 'Рекорд подтвержден';
      default:
        return 'Изменение';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black tracking-[0.2em] uppercase">
          <History className="w-3.5 h-3.5" />
          <span>List Changelog</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white italic uppercase tracking-tight">
          История изменений
        </h1>
        <p className="text-xs sm:text-sm text-gray-400">
          Хронология добавлений новых демонов, изменений позиций в Топе и подтверждений рекордов в реальном времени.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] p-4 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Type Filter */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              filterType === 'all'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'bg-[#08080a] text-gray-400 border border-[#ffffff08] hover:text-white'
            }`}
          >
            Все ({changelog.length})
          </button>
          <button
            onClick={() => setFilterType('level_added')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              filterType === 'level_added'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'bg-[#08080a] text-gray-400 border border-[#ffffff08] hover:text-emerald-400'
            }`}
          >
            + Добавления
          </button>
          <button
            onClick={() => setFilterType('level_moved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              filterType === 'level_moved'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                : 'bg-[#08080a] text-gray-400 border border-[#ffffff08] hover:text-amber-400'
            }`}
          >
            ↕ Сдвиги
          </button>
          <button
            onClick={() => setFilterType('record_approved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              filterType === 'record_approved'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'bg-[#08080a] text-gray-400 border border-[#ffffff08] hover:text-blue-400'
            }`}
          >
            ✓ Рекорды
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Поиск по уровню или игроку..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
          />
        </div>
      </div>

      {/* Timeline Container */}
      <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] p-5 shadow-2xl">
        {filteredEntries.length === 0 ? (
          <div className="py-14 text-center text-gray-500 space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#08080a] border border-[#ffffff08] flex items-center justify-center mx-auto text-gray-600">
              <History className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-gray-400">История изменений пока пуста</p>
            <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
              Здесь будут автоматически появляться записи при добавлении новых демонов, изменении их позиций и подтверждении рекордов игроков.
            </p>
          </div>
        ) : (
          <div className="relative border-l border-[#ffffff10] ml-3 sm:ml-4 pl-4 sm:pl-6 space-y-6">
            {filteredEntries.map((entry) => (
              <div key={entry.id} className="relative group">
                {/* Bullet Node */}
                <div className="absolute -left-[25px] sm:-left-[33px] top-1.5 w-6 h-6 rounded-full bg-[#08080a] border border-[#ffffff15] flex items-center justify-center shadow-lg group-hover:border-red-500 transition-colors">
                  {getEntryIcon(entry.type)}
                </div>

                {/* Card */}
                <div className="bg-[#08080a] p-4 rounded-xl border border-[#ffffff08] group-hover:border-[#ffffff18] transition-all space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${getBadgeStyle(entry.type)}`}>
                      {getTypeLabel(entry.type)}
                    </span>
                    <div className="flex items-center space-x-1 text-[11px] text-gray-500">
                      <Calendar className="w-3 h-3 text-gray-600" />
                      <span>{formatDate(entry.timestamp)}</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-gray-200 font-medium leading-relaxed">
                    {entry.details}
                  </p>

                  {entry.levelName && (
                    <div className="pt-1 flex items-center space-x-2 text-[11px] text-gray-400">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Уровень:</span>
                      <span className="font-bold text-white uppercase italic">{entry.levelName}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
