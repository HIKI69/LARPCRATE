import fs from 'fs';
import path from 'path';
import { DemonLevel, DemonRecord, User, PlayerStats, ChangelogEntry } from '../src/types';
import { calculatePoints, getInitialSeedData } from './seedData';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'demonlist.json');
const DATA_BACKUP_FILE = path.join(DATA_DIR, 'demonlist.backup.json');

export interface DatabaseSchema {
  levels: DemonLevel[];
  users: User[];
  records: DemonRecord[];
  changelog?: ChangelogEntry[];
}

export class StorageService {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.loadData();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadData(): DatabaseSchema {
    // 1. Try reading primary database file
    try {
      if (fs.existsSync(DATA_FILE)) {
        const fileContent = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        if (parsed && Array.isArray(parsed.levels) && Array.isArray(parsed.users)) {
          if (!Array.isArray(parsed.changelog)) {
            parsed.changelog = [];
          }
          if (!Array.isArray(parsed.records)) {
            parsed.records = [];
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error reading primary storage data, attempting backup:', e);
    }

    // 2. Try reading backup file if primary failed
    try {
      if (fs.existsSync(DATA_BACKUP_FILE)) {
        const backupContent = fs.readFileSync(DATA_BACKUP_FILE, 'utf-8');
        const parsed = JSON.parse(backupContent);
        if (parsed && Array.isArray(parsed.levels) && Array.isArray(parsed.users)) {
          if (!Array.isArray(parsed.changelog)) {
            parsed.changelog = [];
          }
          if (!Array.isArray(parsed.records)) {
            parsed.records = [];
          }
          console.log('Restored database from backup file successfully');
          this.saveData(parsed);
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error reading backup storage data:', e);
    }

    // 3. Fallback to seed data
    const seed = getInitialSeedData();
    const withChangelog: DatabaseSchema = { ...seed, changelog: [] };
    this.saveData(withChangelog);
    return withChangelog;
  }

  public saveData(dataToSave?: DatabaseSchema) {
    try {
      this.ensureDataDir();
      const content = JSON.stringify(dataToSave || this.data, null, 2);
      // Atomic write using temporary file
      const tempFile = path.join(DATA_DIR, `demonlist_${Date.now()}_tmp.json`);
      fs.writeFileSync(tempFile, content, 'utf-8');
      fs.renameSync(tempFile, DATA_FILE);

      // Also update backup file
      try {
        fs.writeFileSync(DATA_BACKUP_FILE, content, 'utf-8');
      } catch (backupErr) {
        console.error('Error writing backup file:', backupErr);
      }
    } catch (e) {
      console.error('Error saving storage data:', e);
    }
  }

  public exportDatabase(): DatabaseSchema & { exportedAt: string; totalLevels: number } {
    return {
      levels: this.data.levels,
      users: this.data.users,
      records: this.data.records,
      changelog: this.data.changelog || [],
      exportedAt: new Date().toISOString(),
      totalLevels: this.data.levels.length,
    };
  }

  public importDatabase(imported: Partial<DatabaseSchema>): { success: boolean; message: string; stats: any } {
    if (!imported || !Array.isArray(imported.levels)) {
      throw new Error('Некорректный формат файла базы: отсутствует массив уровней');
    }

    const newLevels = imported.levels.map((lvl, index) => ({
      ...lvl,
      position: typeof lvl.position === 'number' ? lvl.position : index + 1,
      records: Array.isArray(lvl.records) ? lvl.records : [],
    }));

    const newUsers = Array.isArray(imported.users) && imported.users.length > 0
      ? imported.users
      : this.data.users;

    const newRecords = Array.isArray(imported.records)
      ? imported.records
      : [];

    const newChangelog = Array.isArray(imported.changelog)
      ? imported.changelog
      : [];

    this.data = {
      levels: newLevels,
      users: newUsers,
      records: newRecords,
      changelog: newChangelog,
    };

    this.recalculateAllRecordsPoints();

    this.logChange({
      type: 'general',
      levelName: 'База данных',
      details: `Импортирована резервная копия базы данных: ${newLevels.length} уровней, ${newRecords.length} рекордов.`,
    });

    this.saveData();

    return {
      success: true,
      message: `База успешно восстановлена (${newLevels.length} уровней, ${newRecords.length} рекордов, ${newUsers.length} пользователей)`,
      stats: {
        levelsCount: newLevels.length,
        usersCount: newUsers.length,
        recordsCount: newRecords.length,
      }
    };
  }

  // --- Changelog ---
  getChangelog(): ChangelogEntry[] {
    if (!this.data.changelog) {
      this.data.changelog = [];
    }
    return [...this.data.changelog].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  private logChange(entry: Omit<ChangelogEntry, 'id' | 'timestamp'>) {
    if (!this.data.changelog) {
      this.data.changelog = [];
    }
    const newEntry: ChangelogEntry = {
      ...entry,
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.data.changelog.unshift(newEntry);
    // Keep max 200 log entries
    if (this.data.changelog.length > 200) {
      this.data.changelog = this.data.changelog.slice(0, 200);
    }
  }

  // --- Levels ---
  getLevels(): DemonLevel[] {
    return this.data.levels.sort((a, b) => a.position - b.position);
  }

  getLevelById(id: string): DemonLevel | undefined {
    return this.data.levels.find((l) => l.id.toLowerCase() === id.toLowerCase());
  }

  createLevel(levelData: Omit<DemonLevel, 'id' | 'records'>): DemonLevel {
    const id = levelData.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `demon-${Date.now()}`;

    // If position is specified, shift existing levels at >= position
    const targetPos = Math.max(1, levelData.position);
    for (const lvl of this.data.levels) {
      if (lvl.position >= targetPos) {
        lvl.position += 1;
      }
    }

    const newLevel: DemonLevel = {
      ...levelData,
      id,
      position: targetPos,
      records: [],
    };

    // Automatically register and credit verifier in the leaderboard
    const verifierName = (levelData.verifier || '').trim();
    if (verifierName) {
      let verifierUser = this.getUserByUsername(verifierName);
      if (!verifierUser) {
        const salt = bcrypt.genSaltSync(10);
        const defaultHash = bcrypt.hashSync('player123', salt);
        verifierUser = {
          id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          username: verifierName,
          passwordHash: defaultHash,
          role: 'player',
          country: '🌐',
          bio: `Verifier of ${newLevel.name}`,
          createdAt: new Date().toISOString(),
        };
        this.data.users.push(verifierUser);
      }

      const points = calculatePoints(targetPos);
      const verifierRecord: DemonRecord = {
        id: `rec_verif_${newLevel.id}_${verifierUser.id}`,
        levelId: newLevel.id,
        levelName: newLevel.name,
        userId: verifierUser.id,
        username: verifierUser.username,
        country: verifierUser.country || '🌐',
        percentage: 100,
        videoUrl: newLevel.videoUrl || '',
        status: 'approved',
        submittedAt: new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: 'System (Verification)',
        pointsAwarded: points,
      };

      newLevel.records.push(verifierRecord);
      this.data.records.push(verifierRecord);
    }

    this.data.levels.push(newLevel);
    this.recalculateAllRecordsPoints();

    this.logChange({
      type: 'level_added',
      levelName: newLevel.name,
      newPosition: targetPos,
      details: `Уровень "${newLevel.name}" добавлен на позицию #${targetPos} (верификатор: ${newLevel.verifier}, создатель: ${newLevel.publisher}).`,
    });

    this.saveData();
    return newLevel;
  }

  updateLevel(id: string, updateData: Partial<DemonLevel>): DemonLevel | null {
    const levelIndex = this.data.levels.findIndex((l) => l.id === id);
    if (levelIndex === -1) return null;

    const currentLevel = this.data.levels[levelIndex];
    const oldPosition = currentLevel.position;
    const oldVerifier = currentLevel.verifier;
    const newPosition = updateData.position !== undefined ? updateData.position : oldPosition;
    const newVerifier = updateData.verifier !== undefined ? updateData.verifier.trim() : oldVerifier;

    if (newPosition !== oldPosition) {
      // Re-position
      if (newPosition < oldPosition) {
        for (const lvl of this.data.levels) {
          if (lvl.id !== id && lvl.position >= newPosition && lvl.position < oldPosition) {
            lvl.position += 1;
          }
        }
      } else {
        for (const lvl of this.data.levels) {
          if (lvl.id !== id && lvl.position <= newPosition && lvl.position > oldPosition) {
            lvl.position -= 1;
          }
        }
      }

      this.logChange({
        type: 'level_moved',
        levelName: currentLevel.name,
        oldPosition,
        newPosition,
        details: `Уровень "${currentLevel.name}" перемещен с позиции #${oldPosition} на #${newPosition}.`,
      });
    }

    this.data.levels[levelIndex] = {
      ...currentLevel,
      ...updateData,
      id: currentLevel.id,
      position: newPosition,
      records: currentLevel.records,
    };

    // If verifier changed or verifier had no verification record yet
    if (newVerifier) {
      let verifierUser = this.getUserByUsername(newVerifier);
      if (!verifierUser) {
        const salt = bcrypt.genSaltSync(10);
        const defaultHash = bcrypt.hashSync('player123', salt);
        verifierUser = {
          id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          username: newVerifier,
          passwordHash: defaultHash,
          role: 'player',
          country: '🌐',
          bio: `Verifier of ${this.data.levels[levelIndex].name}`,
          createdAt: new Date().toISOString(),
        };
        this.data.users.push(verifierUser);
      }

      // Check if verifier record already exists for this level
      let verifierRecord = this.data.records.find((r) => r.levelId === id && r.reviewedBy === 'System (Verification)');
      if (verifierRecord) {
        verifierRecord.userId = verifierUser.id;
        verifierRecord.username = verifierUser.username;
        verifierRecord.country = verifierUser.country || '🌐';
        verifierRecord.levelName = this.data.levels[levelIndex].name;
        verifierRecord.videoUrl = this.data.levels[levelIndex].videoUrl;
        verifierRecord.pointsAwarded = calculatePoints(newPosition);
      } else {
        verifierRecord = {
          id: `rec_verif_${id}_${verifierUser.id}`,
          levelId: id,
          levelName: this.data.levels[levelIndex].name,
          userId: verifierUser.id,
          username: verifierUser.username,
          country: verifierUser.country || '🌐',
          percentage: 100,
          videoUrl: this.data.levels[levelIndex].videoUrl || '',
          status: 'approved',
          submittedAt: new Date().toISOString(),
          reviewedAt: new Date().toISOString(),
          reviewedBy: 'System (Verification)',
          pointsAwarded: calculatePoints(newPosition),
        };
        this.data.records.push(verifierRecord);
      }

      // Sync level's own records array
      this.data.levels[levelIndex].records = this.data.records.filter((r) => r.levelId === id && r.status === 'approved');
    }

    this.recalculateAllRecordsPoints();
    this.saveData();
    return this.data.levels[levelIndex];
  }

  deleteLevel(id: string): boolean {
    const levelIndex = this.data.levels.findIndex((l) => l.id === id);
    if (levelIndex === -1) return false;

    const removedLevel = this.data.levels[levelIndex];
    const removedPos = removedLevel.position;
    this.data.levels.splice(levelIndex, 1);

    // Shift up
    for (const lvl of this.data.levels) {
      if (lvl.position > removedPos) {
        lvl.position -= 1;
      }
    }

    // Remove associated records
    this.data.records = this.data.records.filter((r) => r.levelId !== id);

    this.logChange({
      type: 'level_deleted',
      levelName: removedLevel.name,
      oldPosition: removedPos,
      details: `Уровень "${removedLevel.name}" (позиция #${removedPos}) удален из списка.`,
    });

    this.saveData();
    return true;
  }


  private recalculateAllRecordsPoints() {
    for (const lvl of this.data.levels) {
      const pts = calculatePoints(lvl.position);
      for (const rec of lvl.records) {
        rec.pointsAwarded = pts;
      }
    }
    for (const rec of this.data.records) {
      const lvl = this.data.levels.find((l) => l.id === rec.levelId);
      if (lvl) {
        rec.pointsAwarded = calculatePoints(lvl.position);
      }
    }
  }

  // --- Users & Auth ---
  getUsers(): User[] {
    return this.data.users;
  }

  getUserById(id: string): User | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  getUserByUsername(username: string): User | undefined {
    return this.data.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  }

  createUser(username: string, passwordPlain: string, role: 'admin' | 'moderator' | 'player' = 'player', country?: string): User {
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(passwordPlain, salt);
    const newUser: User = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      username: username.trim(),
      passwordHash,
      role,
      country: country || '🌐',
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);
    this.saveData();
    return newUser;
  }

  updateUserProfile(userId: string, updates: Partial<Pick<User, 'country' | 'bio' | 'youtubeUrl' | 'twitchUrl'>>): User | null {
    const user = this.getUserById(userId);
    if (!user) return null;
    if (updates.country !== undefined) user.country = updates.country;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.youtubeUrl !== undefined) user.youtubeUrl = updates.youtubeUrl;
    if (updates.twitchUrl !== undefined) user.twitchUrl = updates.twitchUrl;
    this.saveData();
    return user;
  }

  updateUserRole(userId: string, role: 'admin' | 'moderator' | 'player'): User | null {
    const user = this.getUserById(userId);
    if (!user) return null;
    user.role = role;
    this.saveData();
    return user;
  }

  // --- Records Submission & Moderation ---
  getRecords(filter?: { status?: 'approved' | 'pending' | 'rejected'; userId?: string }): DemonRecord[] {
    let list = [...this.data.records];
    if (filter?.status) {
      list = list.filter((r) => r.status === filter.status);
    }
    if (filter?.userId) {
      list = list.filter((r) => r.userId === filter.userId);
    }
    return list.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  submitRecord(params: {
    levelId: string;
    userId: string;
    username: string;
    country?: string;
    percentage: number;
    videoUrl: string;
    rawFootageUrl?: string;
  }): DemonRecord {
    const level = this.getLevelById(params.levelId);
    if (!level) {
      throw new Error('Level not found');
    }

    const newRecord: DemonRecord = {
      id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      levelId: level.id,
      levelName: level.name,
      userId: params.userId,
      username: params.username,
      country: params.country || '🌐',
      percentage: params.percentage || 100,
      videoUrl: params.videoUrl,
      rawFootageUrl: params.rawFootageUrl,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      pointsAwarded: 0, // awarded once approved
    };

    this.data.records.push(newRecord);
    this.saveData();
    return newRecord;
  }

  reviewRecord(recordId: string, status: 'approved' | 'rejected', reviewerUsername: string, rejectReason?: string): DemonRecord | null {
    const record = this.data.records.find((r) => r.id === recordId);
    if (!record) return null;

    record.status = status;
    record.reviewedAt = new Date().toISOString();
    record.reviewedBy = reviewerUsername;
    if (rejectReason) record.rejectReason = rejectReason;

    const level = this.getLevelById(record.levelId);
    if (level) {
      if (status === 'approved') {
        record.pointsAwarded = calculatePoints(level.position);
        // Add to level records if not already present
        const existingInLevel = level.records.find((r) => r.userId === record.userId || r.username.toLowerCase() === record.username.toLowerCase());
        if (!existingInLevel) {
          level.records.push({ ...record });
        } else {
          // update
          existingInLevel.status = 'approved';
          existingInLevel.pointsAwarded = record.pointsAwarded;
          existingInLevel.videoUrl = record.videoUrl;
        }

        this.logChange({
          type: 'record_approved',
          levelName: level.name,
          details: `Рекорд игрока ${record.username} на уровне "${level.name}" (100%) одобрен модератором ${reviewerUsername}.`,
        });
      } else {
        record.pointsAwarded = 0;
        // remove from level records if rejected
        level.records = level.records.filter((r) => r.id !== record.id && r.userId !== record.userId);
      }
    }

    this.saveData();
    return record;
  }

  // --- Dynamic Leaderboard & Player Stats ---
  getLeaderboard(): PlayerStats[] {
    const playerMap = new Map<string, PlayerStats>();

    // Initialise all registered users
    for (const u of this.data.users) {
      playerMap.set(u.username.toLowerCase(), {
        userId: u.id,
        username: u.username,
        country: u.country,
        role: u.role,
        bio: u.bio,
        youtubeUrl: u.youtubeUrl,
        twitchUrl: u.twitchUrl,
        totalPoints: 0,
        rank: 0,
        mainListBeatenCount: 0,
        legacyListBeatenCount: 0,
        hardestDemon: null,
        records: [],
      });
    }

    // Process approved 100% records
    for (const rec of this.data.records) {
      if (rec.status !== 'approved' || rec.percentage < 100) continue;

      const userKey = rec.username.toLowerCase();
      let pStat = playerMap.get(userKey);
      if (!pStat) {
        pStat = {
          userId: rec.userId,
          username: rec.username,
          country: rec.country,
          role: 'player',
          totalPoints: 0,
          rank: 0,
          mainListBeatenCount: 0,
          legacyListBeatenCount: 0,
          hardestDemon: null,
          records: [],
        };
        playerMap.set(userKey, pStat);
      }

      // Avoid double counting same level completion for same user
      const alreadyHas = pStat.records.some((r) => r.levelId === rec.levelId);
      if (!alreadyHas) {
        pStat.records.push(rec);
        const level = this.getLevelById(rec.levelId);
        if (level) {
          if (level.position <= 50) {
            pStat.mainListBeatenCount += 1;
            pStat.totalPoints += calculatePoints(level.position);
          } else {
            pStat.legacyListBeatenCount += 1;
          }

          if (!pStat.hardestDemon || level.position < pStat.hardestDemon.position) {
            pStat.hardestDemon = {
              id: level.id,
              name: level.name,
              position: level.position,
            };
          }
        }
      }
    }

    // Sort by points descending, then by main list completions count
    const sorted = Array.from(playerMap.values()).sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return b.mainListBeatenCount - a.mainListBeatenCount;
    });

    // Assign ranking positions
    sorted.forEach((player, index) => {
      player.rank = index + 1;
    });

    return sorted;
  }

  getPlayerProfile(username: string): PlayerStats | null {
    const lb = this.getLeaderboard();
    const found = lb.find((p) => p.username.toLowerCase() === username.trim().toLowerCase());
    return found || null;
  }
}

export const storage = new StorageService();
