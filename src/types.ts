export interface DemonLevel {
  id: string;
  name: string;
  position: number; // 1-50 is Main List, 51+ is Legacy
  publisher: string;
  verifier: string;
  creators: string[];
  videoUrl: string; // YouTube URL or embed
  difficulty: string;
  levelId: string; // GD ID
  description: string;
  requirement: number; // usually 100%
  thumbnailUrl?: string;
  records: DemonRecord[];
}

export interface DemonRecord {
  id: string;
  levelId: string;
  levelName: string;
  userId: string;
  username: string;
  country?: string;
  percentage: number;
  videoUrl: string;
  rawFootageUrl?: string;
  status: 'approved' | 'pending' | 'rejected';
  rejectReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  pointsAwarded: number;
}

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: 'admin' | 'moderator' | 'player';
  country?: string;
  bio?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  createdAt: string;
}

export interface PlayerStats {
  userId: string;
  username: string;
  country?: string;
  role: 'admin' | 'moderator' | 'player';
  bio?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  totalPoints: number;
  rank: number;
  mainListBeatenCount: number;
  legacyListBeatenCount: number;
  hardestDemon: {
    id: string;
    name: string;
    position: number;
  } | null;
  records: DemonRecord[];
}

export interface ChangelogEntry {
  id: string;
  timestamp: string;
  type: 'level_added' | 'level_moved' | 'level_deleted' | 'record_approved' | 'general';
  levelName?: string;
  details: string;
  oldPosition?: number;
  newPosition?: number;
}

