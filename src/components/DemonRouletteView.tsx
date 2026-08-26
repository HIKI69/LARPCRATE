import React, { useState, useEffect } from 'react';
import { DemonLevel } from '../types';
import { Dices, Flame, Sparkles, Trophy, Play, RotateCcw, FastForward, CheckCircle2, XCircle, Copy, Check, ExternalLink, HelpCircle, Target } from 'lucide-react';

interface DemonRouletteViewProps {
  levels: DemonLevel[];
  onOpenLevel?: (level: DemonLevel) => void;
}

interface RoundRecord {
  round: number;
  level: DemonLevel;
  requiredPercent: number;
  achievedPercent: number;
  success: boolean;
  skipped: boolean;
}

export const DemonRouletteView: React.FC<DemonRouletteViewProps> = ({ levels }) => {
  const [activeTab, setActiveTab] = useState<'progressive' | 'random_picker'>('progressive');

  // Progressive Roulette state
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [targetPercent, setTargetPercent] = useState<number>(1);
  const [stepPercent, setStepPercent] = useState<number>(1);
  const [skipsRemaining, setSkipsRemaining] = useState<number>(2);
  const [currentLevel, setCurrentLevel] = useState<DemonLevel | null>(null);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [inputPercent, setInputPercent] = useState<string>('');
  const [gameHistory, setGameHistory] = useState<RoundRecord[]>([]);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [roundFeedback, setRoundFeedback] = useState<{ type: 'win' | 'fail' | 'skip'; msg: string } | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [excludedLevelIds, setExcludedLevelIds] = useState<string[]>([]);

  // Random Single Picker state
  const [singlePickedLevel, setSinglePickedLevel] = useState<DemonLevel | null>(null);
  const [singleFilter, setSingleFilter] = useState<'main' | 'legacy' | 'all'>('main');
  const [singleTargetPercent, setSingleTargetPercent] = useState<number | null>(null);
  const [singleIsSpinning, setSingleIsSpinning] = useState<boolean>(false);
  const [singleCopied, setSingleCopied] = useState<boolean>(false);

  // Load high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('larpcrate_roulette_best_streak');
      if (saved) {
        setBestStreak(Number(saved) || 0);
      }
    } catch {
      // ignore
    }
  }, []);

  const availableLevelsForRoulette = levels.filter(
    (l) => !excludedLevelIds.includes(l.id)
  );

  // Pick random level
  const pickRandomLevel = (pool: DemonLevel[]): DemonLevel | null => {
    if (pool.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * pool.length);
    return pool[randomIndex];
  };

  // Start Progressive Roulette
  const startNewGame = () => {
    if (levels.length === 0) return;
    setGameStarted(true);
    setCurrentRound(1);
    setTargetPercent(1);
    setSkipsRemaining(2);
    setGameHistory([]);
    setRoundFeedback(null);
    setInputPercent('');
    setExcludedLevelIds([]);

    spinNextDemon(1, []);
  };

  const spinNextDemon = (target: number, currentExcluded: string[]) => {
    setIsSpinning(true);
    setRoundFeedback(null);
    setInputPercent('');

    // Filter available pool
    const pool = levels.filter((l) => !currentExcluded.includes(l.id));
    const finalPool = pool.length > 0 ? pool : levels;

    // Simulate roulette animation
    let count = 0;
    const interval = setInterval(() => {
      const temp = pickRandomLevel(finalPool);
      if (temp) setCurrentLevel(temp);
      count++;
      if (count > 12) {
        clearInterval(interval);
        const chosen = pickRandomLevel(finalPool);
        setCurrentLevel(chosen);
        setIsSpinning(false);
      }
    }, 80);
  };

  // Submit percentage achieved
  const handlePercentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLevel || inputPercent.trim() === '') return;

    const achieved = Number(inputPercent);
    if (isNaN(achieved) || achieved < 0 || achieved > 100) return;

    if (achieved >= targetPercent) {
      // SUCCESS!
      const newRound = currentRound + 1;
      const nextTarget = Math.min(100, targetPercent + stepPercent);
      const newExcluded = [...excludedLevelIds, currentLevel.id];

      setRoundFeedback({
        type: 'win',
        msg: `🎉 Отлично! Вы набрали ${achieved}% (нужно было ${targetPercent}%). Переход к раунду ${newRound}!`,
      });

      setGameHistory((prev) => [
        ...prev,
        {
          round: currentRound,
          level: currentLevel,
          requiredPercent: targetPercent,
          achievedPercent: achieved,
          success: true,
          skipped: false,
        },
      ]);

      if (currentRound > bestStreak) {
        setBestStreak(currentRound);
        try {
          localStorage.setItem('larpcrate_roulette_best_streak', String(currentRound));
        } catch {
          // ignore
        }
      }

      setExcludedLevelIds(newExcluded);
      setCurrentRound(newRound);
      setTargetPercent(nextTarget);

      setTimeout(() => {
        spinNextDemon(nextTarget, newExcluded);
      }, 1200);
    } else {
      // FAILED
      setRoundFeedback({
        type: 'fail',
        msg: `❌ Набрано ${achieved}%, а требовалось ${targetPercent}%. Попробуйте еще раз или используйте пропуск.`,
      });
    }
  };

  // Skip Demon
  const handleSkip = () => {
    if (skipsRemaining <= 0 || !currentLevel) return;

    setSkipsRemaining((prev) => prev - 1);
    setGameHistory((prev) => [
      ...prev,
      {
        round: currentRound,
        level: currentLevel,
        requiredPercent: targetPercent,
        achievedPercent: 0,
        success: false,
        skipped: true,
      },
    ]);

    setRoundFeedback({
      type: 'skip',
      msg: `Пропущен уровень "${currentLevel.name}". Осталось пропусков: ${skipsRemaining - 1}`,
    });

    const newExcluded = [...excludedLevelIds, currentLevel.id];
    setExcludedLevelIds(newExcluded);

    spinNextDemon(targetPercent, newExcluded);
  };

  // Copy GD ID
  const copyLevelId = (id: string, isSingle = false) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    if (isSingle) {
      setSingleCopied(true);
      setTimeout(() => setSingleCopied(false), 2000);
    } else {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Random Single Spin
  const handleSingleSpin = () => {
    let pool = levels;
    if (singleFilter === 'main') {
      pool = levels.filter((l) => l.position <= 50);
    } else if (singleFilter === 'legacy') {
      pool = levels.filter((l) => l.position > 50);
    }

    if (pool.length === 0) pool = levels;
    if (pool.length === 0) return;

    setSingleIsSpinning(true);
    let count = 0;
    const interval = setInterval(() => {
      setSinglePickedLevel(pickRandomLevel(pool));
      count++;
      if (count > 14) {
        clearInterval(interval);
        const chosen = pickRandomLevel(pool);
        setSinglePickedLevel(chosen);
        // Random target percent between 1% and 100%
        setSingleTargetPercent(Math.floor(Math.random() * 95) + 5);
        setSingleIsSpinning(false);
      }
    }, 70);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black tracking-[0.2em] uppercase">
          <Dices className="w-3.5 h-3.5 text-red-500" />
          <span>Mini Game & Challenge</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white italic uppercase tracking-tight">
          Рулетка Демонов
        </h1>
        <p className="text-xs sm:text-sm text-gray-400">
          Испытайте свой скилл в режиме лёгкой прогрессивной рулетки: набирайте нужный процент, крутите колесо и ставьте новые рекорды!
        </p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center">
        <div className="bg-[#0c0c11] p-1.5 rounded-xl border border-[#ffffff10] inline-flex space-x-2 shadow-xl">
          <button
            onClick={() => setActiveTab('progressive')}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${
              activeTab === 'progressive'
                ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Легкая рулетка (Прогресс)</span>
          </button>
          <button
            onClick={() => setActiveTab('random_picker')}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${
              activeTab === 'random_picker'
                ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Dices className="w-4 h-4" />
            <span>Быстрый рандомный демон</span>
          </button>
        </div>
      </div>

      {levels.length === 0 ? (
        <div className="bg-[#0c0c11] rounded-2xl border border-[#ffffff08] p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-950/40 border border-red-800/40 flex items-center justify-center mx-auto text-red-400">
            <Dices className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white uppercase">Список демонов пуст</h2>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            Для запуска рулетки добавьте несколько демонов через вкладку <strong>Админ-панель</strong>.
          </p>
        </div>
      ) : activeTab === 'progressive' ? (
        /* --- PROGRESSIVE EASY ROULETTE --- */
        <div className="space-y-6">
          {/* Status Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#0c0c11] p-3.5 rounded-xl border border-[#ffffff08] shadow-lg flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 font-black">
                #{currentRound}
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider">Текущий раунд</p>
                <p className="text-sm font-black text-white">{currentRound}</p>
              </div>
            </div>

            <div className="bg-[#0c0c11] p-3.5 rounded-xl border border-[#ffffff08] shadow-lg flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-black">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider">Цель %</p>
                <p className="text-sm font-black text-amber-400">{targetPercent}%</p>
              </div>
            </div>

            <div className="bg-[#0c0c11] p-3.5 rounded-xl border border-[#ffffff08] shadow-lg flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-black">
                <FastForward className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider">Пропусков</p>
                <p className="text-sm font-black text-blue-300">{skipsRemaining} осталось</p>
              </div>
            </div>

            <div className="bg-[#0c0c11] p-3.5 rounded-xl border border-[#ffffff08] shadow-lg flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-black">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider">Лучший стрик</p>
                <p className="text-sm font-black text-emerald-400">{bestStreak} раундов</p>
              </div>
            </div>
          </div>

          {/* Main Game Screen */}
          {!gameStarted ? (
            <div className="bg-[#0c0c11] rounded-2xl border border-[#ffffff08] p-8 sm:p-12 text-center space-y-6 shadow-2xl">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600 to-orange-600 flex items-center justify-center mx-auto text-white shadow-xl shadow-red-900/40">
                <Dices className="w-10 h-10" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-white uppercase italic tracking-tight">
                  Готовы крутить рулетку?
                </h2>
                <p className="text-xs sm:text-sm text-gray-400">
                  Правила просты: каждый раунд вам выпадает случайный демон. Наберите хотя бы требуемый процент (начиная с 1%), чтобы перейти на следующий уровень сложности.
                </p>
              </div>

              {/* Step setting */}
              <div className="inline-flex items-center space-x-3 bg-[#08080a] px-4 py-2 rounded-xl border border-[#ffffff10] text-xs">
                <span className="text-gray-400 font-medium">Шаг увеличения цели:</span>
                <button
                  type="button"
                  onClick={() => setStepPercent(1)}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    stepPercent === 1 ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  +1% (Лёгкий)
                </button>
                <button
                  type="button"
                  onClick={() => setStepPercent(2)}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    stepPercent === 2 ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  +2% (Средний)
                </button>
                <button
                  type="button"
                  onClick={() => setStepPercent(5)}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    stepPercent === 5 ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  +5% (Хардкор)
                </button>
              </div>

              <div>
                <button
                  id="start-roulette-btn"
                  onClick={startNewGame}
                  className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 text-white font-black text-sm uppercase tracking-wider hover:from-red-500 hover:to-orange-500 transition-all shadow-xl shadow-red-900/40 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Начать рулетку 🚀
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#0c0c11] rounded-2xl border border-[#ffffff08] p-6 sm:p-8 shadow-2xl space-y-6">
              {/* Level Display Card */}
              {currentLevel && (
                <div
                  className={`bg-[#08080a] rounded-xl border p-6 sm:p-8 transition-all ${
                    isSpinning ? 'border-red-500/50 blur-[0.5px] scale-[0.99]' : 'border-[#ffffff15]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
                    <div className="space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-red-600 text-white font-black text-xs uppercase tracking-wider shadow-md">
                          #{currentLevel.position}
                        </span>
                        <span className="px-2.5 py-0.5 rounded bg-[#121217] border border-[#ffffff10] text-gray-300 text-xs font-bold">
                          {currentLevel.difficulty}
                        </span>
                        {currentLevel.levelId && (
                          <button
                            type="button"
                            onClick={() => copyLevelId(currentLevel.levelId)}
                            className="px-2 py-0.5 rounded bg-[#121217] border border-[#ffffff10] text-gray-400 text-xs font-mono hover:text-white flex items-center space-x-1"
                            title="Скопировать GD ID"
                          >
                            <span>ID: {currentLevel.levelId}</span>
                            {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        )}
                      </div>

                      <h3 className="text-2xl sm:text-4xl font-black text-white uppercase italic tracking-tight">
                        {currentLevel.name}
                      </h3>

                      <p className="text-xs text-gray-400">
                        Создатель: <span className="text-gray-200 font-bold">{currentLevel.publisher}</span> • Верификатор: <span className="text-red-400 font-bold">{currentLevel.verifier}</span>
                      </p>
                    </div>

                    {/* Target Percent Callout */}
                    <div className="bg-[#121217] border border-amber-500/30 p-4 rounded-xl text-center min-w-[140px] shadow-lg">
                      <p className="text-[10px] uppercase font-black tracking-widest text-gray-400">Нужно набрать</p>
                      <p className="text-3xl sm:text-4xl font-black text-amber-400 italic mt-0.5">
                        {targetPercent}%
                      </p>
                    </div>
                  </div>

                  {/* Video Link */}
                  {currentLevel.videoUrl && (
                    <div className="mt-4 pt-4 border-t border-[#ffffff08] flex items-center justify-between">
                      <a
                        href={currentLevel.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1.5 text-xs text-red-400 hover:text-red-300 font-bold"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Смотреть прохождение на YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Feedback Alert */}
              {roundFeedback && (
                <div
                  className={`p-4 rounded-xl text-xs font-bold flex items-center space-x-2.5 transition-all ${
                    roundFeedback.type === 'win'
                      ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                      : roundFeedback.type === 'fail'
                      ? 'bg-red-950/40 text-red-300 border border-red-500/30'
                      : 'bg-blue-950/40 text-blue-300 border border-blue-500/30'
                  }`}
                >
                  {roundFeedback.type === 'win' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                  )}
                  <span>{roundFeedback.msg}</span>
                </div>
              )}

              {/* Input Form */}
              <form onSubmit={handlePercentSubmit} className="space-y-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex-1 relative">
                    <input
                      id="roulette-percent-input"
                      type="number"
                      min="0"
                      max="100"
                      required
                      placeholder={`Сколько % вы набрали на ${currentLevel?.name || 'уровне'}?`}
                      value={inputPercent}
                      disabled={isSpinning}
                      onChange={(e) => setInputPercent(e.target.value)}
                      className="w-full px-4 py-3 bg-[#08080a] border border-[#ffffff15] rounded-xl text-sm font-bold text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-black text-sm">
                      %
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSpinning || inputPercent.trim() === ''}
                    className="px-6 py-3 rounded-xl bg-red-600 text-white font-black text-xs uppercase tracking-wider hover:bg-red-500 transition-all disabled:opacity-50 shadow-lg shadow-red-600/30 whitespace-nowrap"
                  >
                    Засчитать рекорд ✓
                  </button>

                  <button
                    type="button"
                    disabled={isSpinning || skipsRemaining <= 0}
                    onClick={handleSkip}
                    className="px-4 py-3 rounded-xl bg-[#08080a] border border-[#ffffff15] text-gray-300 font-bold text-xs hover:text-white hover:border-blue-500 transition-all disabled:opacity-40 whitespace-nowrap flex items-center justify-center space-x-1.5"
                  >
                    <FastForward className="w-3.5 h-3.5 text-blue-400" />
                    <span>Пропуск ({skipsRemaining})</span>
                  </button>
                </div>
              </form>

              {/* Action Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-[#ffffff08] text-xs">
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="text-gray-400 hover:text-white flex items-center space-x-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Начать заново</span>
                </button>

                <div className="text-gray-500">
                  Пройдено в этом забеге:{' '}
                  <span className="text-white font-bold">
                    {gameHistory.filter((h) => h.success).length} демонов
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Run History Table */}
          {gameHistory.length > 0 && (
            <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] p-5 shadow-xl space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-400">
                История текущего забега
              </h4>
              <div className="space-y-2">
                {gameHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-[#08080a] p-3 rounded-lg border border-[#ffffff05] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="text-gray-500 font-bold">#{item.round}</span>
                      <span className="font-bold text-white">{item.level.name}</span>
                      <span className="text-gray-500">({item.level.difficulty})</span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="text-gray-400">
                        Цель: <span className="font-bold text-amber-400">{item.requiredPercent}%</span>
                      </span>
                      {item.skipped ? (
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase">
                          Пропущен
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase">
                          {item.achievedPercent}% ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* --- RANDOM SINGLE DEMON PICKER --- */
        <div className="bg-[#0c0c11] rounded-2xl border border-[#ffffff08] p-8 sm:p-12 shadow-2xl space-y-8 text-center max-w-3xl mx-auto">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase italic tracking-tight">
              Случайный демон для тренировки
            </h2>
            <p className="text-xs sm:text-sm text-gray-400">
              Нажмите кнопку, чтобы мгновенно сгенерировать случайный уровень и челлендж-процент.
            </p>
          </div>

          {/* Filter options */}
          <div className="flex justify-center">
            <div className="inline-flex bg-[#08080a] p-1 rounded-xl border border-[#ffffff10] text-xs">
              <button
                type="button"
                onClick={() => setSingleFilter('main')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  singleFilter === 'main' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Top 50 Main List
              </button>
              <button
                type="button"
                onClick={() => setSingleFilter('legacy')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  singleFilter === 'legacy' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Legacy List (#51+)
              </button>
              <button
                type="button"
                onClick={() => setSingleFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  singleFilter === 'all' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Все демоны ({levels.length})
              </button>
            </div>
          </div>

          {/* Picked Card */}
          {singlePickedLevel ? (
            <div
              className={`bg-[#08080a] p-6 sm:p-8 rounded-2xl border border-[#ffffff15] text-left space-y-4 shadow-2xl transition-all ${
                singleIsSpinning ? 'blur-sm scale-[0.98]' : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start space-x-2">
                    <span className="px-2 py-0.5 rounded bg-red-600 text-white font-black text-xs">
                      #{singlePickedLevel.position}
                    </span>
                    <span className="text-xs text-gray-400 font-bold">{singlePickedLevel.difficulty}</span>
                  </div>
                  <h3 className="text-2xl sm:text-4xl font-black text-white uppercase italic tracking-tight">
                    {singlePickedLevel.name}
                  </h3>
                  <p className="text-xs text-gray-400">
                    Паблишер: <span className="text-gray-200 font-bold">{singlePickedLevel.publisher}</span> • Верификатор: <span className="text-red-400 font-bold">{singlePickedLevel.verifier}</span>
                  </p>
                </div>

                {singleTargetPercent && (
                  <div className="bg-[#121217] border border-amber-500/30 p-3.5 rounded-xl text-center min-w-[120px]">
                    <p className="text-[9px] uppercase font-black text-gray-400">Случайная цель</p>
                    <p className="text-2xl sm:text-3xl font-black text-amber-400 italic">
                      {singleTargetPercent}%
                    </p>
                  </div>
                )}
              </div>

              {/* Level Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#ffffff08]">
                {singlePickedLevel.levelId && (
                  <button
                    type="button"
                    onClick={() => copyLevelId(singlePickedLevel.levelId, true)}
                    className="px-3 py-1.5 rounded-lg bg-[#121217] border border-[#ffffff10] text-xs font-bold text-gray-300 hover:text-white flex items-center space-x-1.5"
                  >
                    <span>ID: {singlePickedLevel.levelId}</span>
                    {singleCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}

                {singlePickedLevel.videoUrl && (
                  <a
                    href={singlePickedLevel.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-red-600/10 border border-red-500/30 text-xs font-bold text-red-400 hover:text-red-300 flex items-center space-x-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>YouTube Видео</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#08080a] p-10 rounded-2xl border border-dashed border-[#ffffff15] text-gray-500 text-xs">
              Нажмите кнопку ниже, чтобы запустить генерацию уровня
            </div>
          )}

          {/* Spin Button */}
          <div>
            <button
              id="single-spin-btn"
              onClick={handleSingleSpin}
              disabled={singleIsSpinning}
              className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 text-white font-black text-sm uppercase tracking-wider hover:from-red-500 hover:to-orange-500 transition-all shadow-xl shadow-red-900/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              {singleIsSpinning ? 'Крутим колесо...' : '🎲 Сгенерировать демона!'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
