import { DemonLevel, User, DemonRecord } from '../src/types';
import bcrypt from 'bcryptjs';

export function calculatePoints(position: number): number {
  if (position <= 0) return 0;
  if (position > 50) return 0; // Legacy list levels give 0 list points on Pointercrate
  // Rank 1 gives ~350, Rank 50 gives ~30
  const pts = Math.round(320 * Math.exp(-0.048 * (position - 1)) + 30);
  return pts;
}

export function getInitialSeedData(): {
  levels: DemonLevel[];
  users: User[];
  records: DemonRecord[];
} {
  const salt = bcrypt.genSaltSync(10);
  const adminPasswordHash = bcrypt.hashSync('adminpassword123', salt);

  const users: User[] = [
    {
      id: 'usr_admin',
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'admin',
      country: '🇷🇺',
      bio: 'Administrator of Larpcrate',
      youtubeUrl: 'https://youtube.com',
      createdAt: new Date('2025-01-01').toISOString(),
    },
  ];

  return { levels: [], users, records: [] };
}
