import React, { useState, useEffect, useRef } from 'react';
import { DemonLevel, DemonRecord, User } from '../types';
import { api } from '../services/api';
import { 
  Shield, 
  Check, 
  X, 
  Plus, 
  Edit, 
  Trash2, 
  ExternalLink, 
  Users, 
  Clock, 
  Flame, 
  AlertCircle, 
  Sparkles, 
  UserCheck, 
  ShieldCheck, 
  Video,
  ListOrdered,
  Database,
  Download,
  Upload,
  HardDrive,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface AdminPanelViewProps {
  levels: DemonLevel[];
  onRefreshLevels: () => void;
  currentUser: User;
  onOpenProfile: (username: string) => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  levels,
  onRefreshLevels,
  currentUser,
  onOpenProfile,
}) => {
  const [activeTab, setActiveTab] = useState<'submissions' | 'levels' | 'users' | 'database'>('submissions');
  const [submissions, setSubmissions] = useState<DemonRecord[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reject modal state
  const [rejectingRecordId, setRejectingRecordId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Add / Edit Level Modal State
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [editingLevel, setEditingLevel] = useState<DemonLevel | null>(null);
  const [levelForm, setLevelForm] = useState({
    name: '',
    position: 1,
    publisher: '',
    verifier: '',
    creators: '',
    videoUrl: '',
    difficulty: 'Extreme Demon',
    levelId: '',
    description: '',
  });

  const loadSubmissions = async () => {
    setLoadingSubmissions(true);
    try {
      const data = await api.getAdminRecords(statusFilter === 'all' ? undefined : statusFilter);
      setSubmissions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const data = await api.getAdminUsers();
      setUsersList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'submissions') {
      loadSubmissions();
    } else if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab, statusFilter]);

  const handleApprove = async (recordId: string) => {
    try {
      await api.reviewRecord(recordId, 'approved');
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      loadSubmissions();
      onRefreshLevels();
    } catch (e: any) {
      alert(e.message || 'Ошибка одобрения');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectingRecordId) return;
    try {
      await api.reviewRecord(rejectingRecordId, 'rejected', rejectReason || 'Недостаточно доказательств');
      setRejectingRecordId(null);
      setRejectReason('');
      loadSubmissions();
      onRefreshLevels();
    } catch (e: any) {
      alert(e.message || 'Ошибка отклонения');
    }
  };

  const handleOpenAddLevel = () => {
    setEditingLevel(null);
    setLevelForm({
      name: '',
      position: levels.length + 1,
      publisher: '',
      verifier: '',
      creators: '',
      videoUrl: '',
      difficulty: 'Extreme Demon',
      levelId: '',
      description: '',
    });
    setShowLevelModal(true);
  };

  const handleOpenEditLevel = (lvl: DemonLevel) => {
    setEditingLevel(lvl);
    setLevelForm({
      name: lvl.name,
      position: lvl.position,
      publisher: lvl.publisher,
      verifier: lvl.verifier,
      creators: lvl.creators?.join(', ') || lvl.publisher,
      videoUrl: lvl.videoUrl,
      difficulty: lvl.difficulty || 'Extreme Demon',
      levelId: lvl.levelId || '',
      description: lvl.description || '',
    });
    setShowLevelModal(true);
  };

  const handleSaveLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: levelForm.name,
        position: Number(levelForm.position),
        publisher: levelForm.publisher,
        verifier: levelForm.verifier,
        creators: levelForm.creators.split(',').map((s) => s.trim()).filter(Boolean),
        videoUrl: levelForm.videoUrl,
        difficulty: levelForm.difficulty,
        levelId: levelForm.levelId,
        description: levelForm.description,
      };

      if (editingLevel) {
        await api.updateLevel(editingLevel.id, payload);
      } else {
        await api.createLevel(payload);
      }

      setShowLevelModal(false);
      onRefreshLevels();
    } catch (e: any) {
      alert(e.message || 'Ошибка сохранения уровня');
    }
  };

  const handleDeleteLevel = async (lvl: DemonLevel) => {
    if (!window.confirm(`Вы уверены, что хотите удалить уровень "${lvl.name}"?`)) return;
    try {
      await api.deleteLevel(lvl.id);
      onRefreshLevels();
    } catch (e: any) {
      alert(e.message || 'Ошибка удаления');
    }
  };

  const handleChangeRole = async (userId: string, newRole: 'admin' | 'moderator' | 'player') => {
    try {
      await api.updateUserRole(userId, newRole);
      loadUsers();
    } catch (e: any) {
      alert(e.message || 'Ошибка обновления роли');
    }
  };

  const handleExportDatabase = async () => {
    setExporting(true);
    try {
      const data = await api.exportDatabase();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `larpcrate_demonlist_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      confetti({ particleCount: 30, spread: 45 });
    } catch (e: any) {
      alert(e.message || 'Ошибка экспорта базы');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const res = await api.importDatabase(parsed);
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
        alert(`✓ ${res.message || 'База успешно импортирована!'}`);
        onRefreshLevels();
        if (activeTab === 'submissions') loadSubmissions();
        if (activeTab === 'users') loadUsers();
      } catch (err: any) {
        alert(`Ошибка импорта: ${err.message || 'Неверный формат JSON файла'}`);
      } finally {
        setImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Hidden File Input for Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportFile}
        accept=".json"
        className="hidden"
      />

      {/* Admin Header */}
      <div className="p-6 rounded-xl bg-[#0c0c11] border border-[#ffffff08] shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-red-600/10 border border-red-600/20 text-red-500 rounded-lg shadow-lg">
            <Shield className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white italic uppercase tracking-tight flex items-center gap-2">
              Admin & Review Console
              <span className="text-[10px] px-2 py-0.5 bg-red-600 text-white font-black rounded uppercase tracking-wider">
                {currentUser.role === 'admin' ? 'Administrator' : 'Moderator'}
              </span>
            </h1>
            <p className="text-xs text-gray-400">
              Управление демонами, верификация рекордов и постоянное хранение базы данных.
            </p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex flex-wrap items-center gap-1 bg-[#08080a] p-1 rounded-lg border border-[#ffffff08] self-stretch md:self-auto">
          <button
            id="admin-tab-submissions"
            onClick={() => setActiveTab('submissions')}
            className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'submissions'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Submissions
          </button>
          <button
            id="admin-tab-levels"
            onClick={() => setActiveTab('levels')}
            className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === 'levels'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Demon Levels ({levels.length})
          </button>
          {currentUser.role === 'admin' && (
            <button
              id="admin-tab-users"
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'users'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Users & Roles
            </button>
          )}
          <button
            id="admin-tab-database"
            onClick={() => setActiveTab('database')}
            className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              activeTab === 'database'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-amber-400/80 hover:text-amber-300'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Бэкап & База</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Submissions */}
      {activeTab === 'submissions' && (
        <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] overflow-hidden shadow-2xl space-y-4 p-5">
          {/* Submissions Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ffffff08]">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-500" />
              <span>Record Verification Queue</span>
            </h2>

            {/* Status Filter */}
            <div className="flex items-center space-x-1 bg-[#08080a] p-1 rounded-lg border border-[#ffffff08]">
              <button
                onClick={() => setStatusFilter('pending')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  statusFilter === 'pending'
                    ? 'bg-amber-500 text-black font-black'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Pending ({submissions.filter((s) => s.status === 'pending').length})
              </button>
              <button
                onClick={() => setStatusFilter('approved')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  statusFilter === 'approved'
                    ? 'bg-emerald-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Approved
              </button>
              <button
                onClick={() => setStatusFilter('rejected')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  statusFilter === 'rejected'
                    ? 'bg-rose-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Rejected
              </button>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-[#121217] text-white border border-[#ffffff10]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                All
              </button>
            </div>
          </div>

          {/* Submissions List */}
          {loadingSubmissions ? (
            <div className="py-12 text-center text-gray-500 text-xs uppercase tracking-widest">Loading submissions...</div>
          ) : submissions.length === 0 ? (
            <div className="py-12 text-center bg-[#08080a] rounded-xl border border-[#ffffff08]">
              <UserCheck className="w-10 h-10 text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No submissions found with selected status</p>
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((rec) => {
                const targetLvl = levels.find((l) => l.id === rec.levelId);
                const isMain = targetLvl && targetLvl.position <= 50;

                return (
                  <div
                    key={rec.id}
                    id={`admin-submission-${rec.id}`}
                    className="p-4 bg-[#08080a] rounded-xl border border-[#ffffff08] hover:border-[#ffffff15] transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => onOpenProfile(rec.username)}
                          className="font-bold text-sm text-white hover:text-red-400 transition-colors flex items-center gap-1.5"
                        >
                          <span>{rec.country || '🌐'}</span>
                          <span>{rec.username}</span>
                        </button>
                        <span className="text-xs text-gray-400">completed</span>
                        <span className="font-bold text-sm text-red-400">
                          {targetLvl ? `#${targetLvl.position} ${targetLvl.name}` : rec.levelName}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 font-bold border border-emerald-900/60">
                          {rec.percentage}%
                        </span>
                        {isMain && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950/80 text-amber-400 font-bold border border-amber-900/60">
                            +{(targetLvl as any)?.points || 100} PTS
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 pt-1">
                        <span>Submitted: {new Date(rec.submittedAt).toLocaleDateString()}</span>
                        {rec.videoUrl && (
                          <a
                            href={rec.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Video Proof</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {rec.rawFootageUrl && (
                          <a
                            href={rec.rawFootageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-semibold"
                          >
                            <span>Raw Footage</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {rec.reviewedBy && (
                          <span className="text-gray-500">
                            Reviewed by: <span className="text-gray-300">{rec.reviewedBy}</span>
                          </span>
                        )}
                      </div>

                      {rec.rejectReason && (
                        <p className="text-xs text-rose-400 bg-rose-950/30 px-2.5 py-1 rounded border border-rose-900/40 mt-1">
                          Reject Reason: {rec.rejectReason}
                        </p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                      {rec.status === 'pending' ? (
                        <>
                          <button
                            id={`approve-rec-btn-${rec.id}`}
                            onClick={() => handleApprove(rec.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded shadow transition-colors flex items-center space-x-1 active:scale-95"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            id={`reject-rec-btn-${rec.id}`}
                            onClick={() => setRejectingRecordId(rec.id)}
                            className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs rounded shadow transition-colors flex items-center space-x-1 active:scale-95"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded border ${
                            rec.status === 'approved'
                              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                              : 'bg-rose-950/60 text-rose-400 border-rose-800/60'
                          }`}
                        >
                          {rec.status === 'approved' ? '✓ Approved' : '✗ Rejected'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Levels Management */}
      {activeTab === 'levels' && (
        <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] overflow-hidden shadow-2xl space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ffffff08]">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-red-500" />
                  <span>Demonlist Levels Catalog ({levels.length})</span>
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  Auto-Saved to Disk
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">Main List: #1–#50. Legacy List: #51+ • Все изменения сохраняются навсегда</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportDatabase}
                title="Скачать резервную копию JSON"
                className="px-2.5 py-1.5 bg-[#14141d] hover:bg-[#1f1f2c] text-gray-300 hover:text-white border border-[#ffffff10] text-xs font-bold rounded shadow transition-all flex items-center space-x-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline">Бэкап JSON</span>
              </button>

              <button
                id="admin-add-level-btn"
                onClick={handleOpenAddLevel}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded shadow transition-all flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Добавить демон</span>
              </button>
            </div>
          </div>

          {/* Levels Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#08080a] text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] border-b border-[#ffffff08]">
                  <th className="py-2.5 px-3 text-center w-16">Rank</th>
                  <th className="py-2.5 px-3">Level Name</th>
                  <th className="py-2.5 px-3">Publisher & Verifier</th>
                  <th className="py-2.5 px-3 text-center">Section</th>
                  <th className="py-2.5 px-3 text-center">Points</th>
                  <th className="py-2.5 px-3 text-center">Victors</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ffffff05] text-xs">
                {levels.map((lvl) => {
                  const isMain = lvl.position <= 50;

                  return (
                    <tr key={lvl.id} className="hover:bg-[#121217] transition-colors">
                      <td className="py-2.5 px-3 text-center font-black">
                        <span className={`px-2 py-0.5 rounded text-[11px] ${
                          isMain ? 'bg-red-950/80 text-red-400 border border-red-900/50' : 'bg-[#121217] text-gray-400'
                        }`}>
                          #{lvl.position}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white">
                        {lvl.name}
                        {lvl.levelId && (
                          <span className="text-[10px] text-gray-500 block font-mono">ID: {lvl.levelId}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-gray-300">
                        <span>{lvl.publisher}</span>
                        <span className="text-gray-500 block text-[11px]">Verif: {lvl.verifier}</span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          isMain ? 'bg-red-950/80 text-red-400' : 'bg-[#121217] text-gray-400'
                        }`}>
                          {isMain ? 'Main List' : 'Legacy'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-black text-amber-400">
                        {isMain ? `${(lvl as any).points} PTS` : '0 PTS'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-gray-300">
                        {lvl.records?.length || 0}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5">
                        <button
                          onClick={() => handleOpenEditLevel(lvl)}
                          className="p-1.5 text-gray-400 hover:text-white bg-[#08080a] hover:bg-[#121217] rounded border border-[#ffffff10] transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteLevel(lvl)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 bg-[#08080a] hover:bg-rose-950 rounded border border-[#ffffff10] transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Users & Roles */}
      {activeTab === 'users' && currentUser.role === 'admin' && (
        <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] overflow-hidden shadow-2xl space-y-4 p-5">
          <div className="pb-3 border-b border-[#ffffff08]">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-red-500" />
              <span>Demonlist Users ({usersList.length})</span>
            </h2>
            <p className="text-xs text-gray-400">Manage administrator and moderator privileges</p>
          </div>

          {loadingUsers ? (
            <div className="py-12 text-center text-gray-500 text-xs uppercase tracking-widest">Loading users...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#08080a] text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] border-b border-[#ffffff08]">
                    <th className="py-2.5 px-3">Player</th>
                    <th className="py-2.5 px-3">Current Role</th>
                    <th className="py-2.5 px-3">Registered</th>
                    <th className="py-2.5 px-3 text-right">Assign Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ffffff05] text-xs">
                  {usersList.map((usr) => (
                    <tr key={usr.id} className="hover:bg-[#121217] transition-colors">
                      <td className="py-3 px-3">
                        <button
                          onClick={() => onOpenProfile(usr.username)}
                          className="flex items-center space-x-2 font-bold text-white hover:text-red-400 transition-colors"
                        >
                          <span>{usr.country || '🌐'}</span>
                          <span>{usr.username}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        {usr.role === 'admin' && (
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-950/80 text-amber-400 border border-amber-800/60 rounded">
                            Administrator
                          </span>
                        )}
                        {usr.role === 'moderator' && (
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-blue-950/80 text-blue-400 border border-blue-800/60 rounded">
                            Moderator
                          </span>
                        )}
                        {usr.role === 'player' && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#121217] text-gray-400 rounded">
                            Player
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-gray-400">
                        {new Date(usr.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 text-right space-x-1.5">
                        {usr.role !== 'admin' && (
                          <button
                            onClick={() => handleChangeRole(usr.id, 'admin')}
                            className="px-2.5 py-1 bg-amber-950/60 hover:bg-amber-900 text-amber-300 font-bold rounded border border-amber-800/50 transition-colors text-[11px]"
                          >
                            Set Admin
                          </button>
                        )}
                        {usr.role !== 'moderator' && (
                          <button
                            onClick={() => handleChangeRole(usr.id, 'moderator')}
                            className="px-2.5 py-1 bg-blue-950/60 hover:bg-blue-900 text-blue-300 font-bold rounded border border-blue-800/50 transition-colors text-[11px]"
                          >
                            Set Moderator
                          </button>
                        )}
                        {usr.role !== 'player' && usr.username.toLowerCase() !== 'admin' && (
                          <button
                            onClick={() => handleChangeRole(usr.id, 'player')}
                            className="px-2.5 py-1 bg-[#121217] hover:bg-[#1a1a22] text-gray-300 font-bold rounded border border-[#ffffff10] transition-colors text-[11px]"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Database & Backup Management */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          {/* Main Persistence Status Banner */}
          <div className="bg-gradient-to-r from-[#0c0c11] via-[#14141c] to-[#0c0c11] rounded-xl border border-emerald-500/30 p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
              <div className="flex items-start space-x-4">
                <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 rounded-xl shadow-lg shrink-0">
                  <HardDrive className="w-7 h-7 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                    <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-tight flex items-center gap-2">
                      Постоянное сохранение активно
                    </h2>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Auto-Save
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 max-w-2xl leading-relaxed">
                    Все добавленные уровни, изменения позиций, учетные записи и рекорды мгновенно записываются на сервере в файл <code className="px-1.5 py-0.5 rounded bg-black/50 text-emerald-400 font-mono text-[11px] border border-white/10">data/demonlist.json</code> и сохраняются при любых перезагрузках страницы и перезапусках сервиса.
                  </p>
                </div>
              </div>

              {/* Fast action buttons */}
              <div className="flex flex-wrap items-center gap-3 shrink-0 self-stretch md:self-auto">
                <button
                  id="admin-export-backup-btn"
                  onClick={handleExportDatabase}
                  disabled={exporting}
                  className="flex-1 md:flex-initial px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-lg shadow-lg shadow-emerald-950/50 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>{exporting ? 'Экспорт...' : 'Экспорт базы (JSON)'}</span>
                </button>
                <button
                  id="admin-import-backup-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importing}
                  className="flex-1 md:flex-initial px-4 py-2.5 bg-[#181824] hover:bg-[#222232] border border-[#ffffff15] active:scale-95 text-amber-300 font-black text-xs uppercase tracking-wider rounded-lg shadow transition-all flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>{importing ? 'Импорт...' : 'Импорт из файла'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Database Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#0c0c11] border border-[#ffffff08] space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center justify-between">
                <span>Уровней в Топе</span>
                <ListOrdered className="w-3.5 h-3.5 text-red-500" />
              </div>
              <p className="text-2xl font-black text-white">{levels.length}</p>
              <p className="text-[11px] text-gray-500">
                {levels.filter((l) => l.position <= 50).length} в Main List / {levels.filter((l) => l.position > 50).length} в Legacy
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0c0c11] border border-[#ffffff08] space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center justify-between">
                <span>Игроков в системе</span>
                <Users className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <p className="text-2xl font-black text-white">{usersList.length || '—'}</p>
              <p className="text-[11px] text-gray-500">Зарегистрировано в базе</p>
            </div>

            <div className="p-4 rounded-xl bg-[#0c0c11] border border-[#ffffff08] space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center justify-between">
                <span>Резервная копия</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-sm font-black text-emerald-400">Авто-бэкап активен</p>
              <p className="text-[11px] text-gray-500 font-mono">demonlist.backup.json</p>
            </div>

            <div className="p-4 rounded-xl bg-[#0c0c11] border border-[#ffffff08] space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center justify-between">
                <span>Синхронизация</span>
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-sm font-black text-white">Атомарная запись</p>
              <p className="text-[11px] text-gray-500">Защита от сбоев и отключений</p>
            </div>
          </div>

          {/* Database Instructions & Safeguards */}
          <div className="bg-[#0c0c11] rounded-xl border border-[#ffffff08] p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-500" />
              <span>Правила и гарантии сохранности данных</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-300">
              <div className="p-4 rounded-lg bg-[#08080a] border border-[#ffffff05] space-y-2">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <span className="text-emerald-400">✓</span> Автоматическая запись при каждом действии
                </p>
                <p className="text-gray-400 text-[11px] leading-relaxed">
                  Когда вы добавляете новый уровень, меняете его позицию, одобряете запись или удаляете уровень, сервер сразу обновляет файл на диске с защитой от повреждений.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#08080a] border border-[#ffffff05] space-y-2">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <span className="text-amber-400">★</span> Резервное копирование в 1 клик
                </p>
                <p className="text-gray-400 text-[11px] leading-relaxed">
                  Вы можете в любой момент скачать файл резервной копии (JSON) на свой компьютер и при необходимости восстановить весь список демонов одним нажатием кнопки.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {rejectingRecordId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0c0c11] border border-[#ffffff10] rounded-xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-black uppercase tracking-wider text-white">Specify Reason for Rejection</h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. No click sounds, suspicious cuts at 74%, raw footage missing..."
              className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-rose-600"
            />
            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={() => setRejectingRecordId(null)}
                className="px-3.5 py-1.5 bg-[#121217] text-gray-300 text-xs font-bold rounded hover:bg-[#1a1a22] border border-[#ffffff10]"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectConfirm}
                className="px-3.5 py-1.5 bg-rose-600 text-white text-xs font-bold rounded hover:bg-rose-500 shadow"
              >
                Reject Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Level Modal */}
      {showLevelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#0c0c11] border border-[#ffffff10] rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff08] bg-[#08080a]">
              <h3 className="font-black text-white text-sm uppercase italic tracking-wider">
                {editingLevel ? `Edit Demon: ${editingLevel.name}` : 'Add New Demon to List'}
              </h3>
              <button onClick={() => setShowLevelModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLevel} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Level Name *</label>
                  <input
                    type="text"
                    required
                    value={levelForm.name}
                    onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Position (#) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={levelForm.position}
                    onChange={(e) => setLevelForm({ ...levelForm, position: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Publisher / Host *</label>
                  <input
                    type="text"
                    required
                    value={levelForm.publisher}
                    onChange={(e) => setLevelForm({ ...levelForm, publisher: e.target.value })}
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Verifier *</label>
                  <input
                    type="text"
                    required
                    value={levelForm.verifier}
                    onChange={(e) => setLevelForm({ ...levelForm, verifier: e.target.value })}
                    placeholder="Nickname (e.g. Zoink, Trick, Doggie)"
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                  <span className="text-[10px] text-amber-400/80 block mt-1">
                    ⚡ Верификатор автоматически добавляется в лидерборды с начислением очков за этот уровень.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Creators (comma-separated)</label>
                <input
                  type="text"
                  value={levelForm.creators}
                  onChange={(e) => setLevelForm({ ...levelForm, creators: e.target.value })}
                  placeholder="Onilink, Spu7Nix, Viprin..."
                  className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">YouTube Verification URL *</label>
                <input
                  type="url"
                  required
                  value={levelForm.videoUrl}
                  onChange={(e) => setLevelForm({ ...levelForm, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">GD Level ID</label>
                  <input
                    type="text"
                    value={levelForm.levelId}
                    onChange={(e) => setLevelForm({ ...levelForm, levelId: e.target.value })}
                    placeholder="94247833"
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Difficulty</label>
                  <input
                    type="text"
                    value={levelForm.difficulty}
                    onChange={(e) => setLevelForm({ ...levelForm, difficulty: e.target.value })}
                    placeholder="Extreme Demon"
                    className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={levelForm.description}
                  onChange={(e) => setLevelForm({ ...levelForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-[#08080a] border border-[#ffffff10] rounded-lg text-xs text-white focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLevelModal(false)}
                  className="px-3.5 py-1.5 bg-[#121217] text-gray-300 text-xs font-bold rounded border border-[#ffffff10]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded hover:bg-red-500 shadow"
                >
                  Save Level
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
