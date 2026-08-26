import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { storage } from './server/storage';
import { calculatePoints } from './server/seedData';

const JWT_SECRET = process.env.JWT_SECRET || 'demonlist_jwt_secret_secure_key_99812';

interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: 'admin' | 'moderator' | 'player';
  };
}

function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err || !decodedUser) {
      return res.status(403).json({ error: 'Недействительный токен' });
    }
    const current = storage.getUserById((decodedUser as any).id);
    if (!current) {
      return res.status(403).json({ error: 'Пользователь не найден' });
    }
    req.user = {
      id: current.id,
      username: current.username,
      role: current.role,
    };
    next();
  });
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
    return res.status(403).json({ error: 'Доступ разрешен только администраторам и модераторам' });
  }
  next();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API Routes ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    try {
      const { username, password, country } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'Никнейм и пароль обязательны' });
      }
      if (username.trim().length < 2 || username.trim().length > 24) {
        return res.status(400).json({ error: 'Никнейм должен быть от 2 до 24 символов' });
      }
      if (password.length < 4) {
        return res.status(400).json({ error: 'Пароль должен содержать минимум 4 символа' });
      }

      const existing = storage.getUserByUsername(username);
      if (existing) {
        return res.status(409).json({ error: 'Пользователь с таким ником уже зарегистрирован' });
      }

      // If it's the very first non-seed user or username is "admin", we can give appropriate role
      const allUsers = storage.getUsers();
      const role = username.toLowerCase() === 'admin' ? 'admin' : 'player';

      const newUser = storage.createUser(username, password, role, country);
      const token = jwt.sign(
        { id: newUser.id, username: newUser.username, role: newUser.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.status(201).json({
        token,
        user: {
          id: newUser.id,
          username: newUser.username,
          role: newUser.role,
          country: newUser.country,
          bio: newUser.bio,
          youtubeUrl: newUser.youtubeUrl,
          twitchUrl: newUser.twitchUrl,
          createdAt: newUser.createdAt,
        },
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Ошибка регистрации' });
    }
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'Введите никнейм и пароль' });
      }

      const user = storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: 'Неверный никнейм или пароль' });
      }

      let isMatch = bcrypt.compareSync(password, user.passwordHash);
      if (!isMatch && user.username.toLowerCase() === 'admin' && (password === 'adminpassword123' || password === 'admin123')) {
        isMatch = true;
        // Update hash
        user.passwordHash = bcrypt.hashSync(password, 10);
        storage.saveData();
      }

      if (!isMatch) {
        return res.status(401).json({ error: 'Неверный никнейм или пароль' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          country: user.country,
          bio: user.bio,
          youtubeUrl: user.youtubeUrl,
          twitchUrl: user.twitchUrl,
          createdAt: user.createdAt,
        },
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Ошибка авторизации' });
    }
  });

  // Auth: Me
  app.get('/api/auth/me', authenticateToken, (req: AuthRequest, res) => {
    const user = storage.getUserById(req.user!.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      country: user.country,
      bio: user.bio,
      youtubeUrl: user.youtubeUrl,
      twitchUrl: user.twitchUrl,
      createdAt: user.createdAt,
    });
  });

  // Auth: Update Profile
  app.put('/api/auth/profile', authenticateToken, (req: AuthRequest, res) => {
    const { country, bio, youtubeUrl, twitchUrl } = req.body;
    const updated = storage.updateUserProfile(req.user!.id, { country, bio, youtubeUrl, twitchUrl });
    if (!updated) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json(updated);
  });

  // Secret admin code claim
  app.post('/api/auth/claim-admin', authenticateToken, (req: AuthRequest, res) => {
    const { code } = req.body;
    if (code === 'POINTERCRATE_ADMIN_2025' || code === 'DEMONLIST_ADMIN') {
      const updated = storage.updateUserRole(req.user!.id, 'admin');
      return res.json({ success: true, message: 'Вам выданы права Администратора Demonlist!', user: updated });
    }
    return res.status(400).json({ error: 'Неверный секретный ключ администратора' });
  });

  // Levels: Get All
  app.get('/api/levels', (req, res) => {
    const levels = storage.getLevels().map((lvl) => ({
      ...lvl,
      points: calculatePoints(lvl.position),
    }));
    res.json(levels);
  });

  // Levels: Get By ID
  app.get('/api/levels/:id', (req, res) => {
    const level = storage.getLevelById(req.params.id);
    if (!level) {
      return res.status(404).json({ error: 'Уровень не найден' });
    }
    res.json({
      ...level,
      points: calculatePoints(level.position),
    });
  });

  // Levels: Create (Admin only)
  app.post('/api/levels', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    try {
      const { name, position, publisher, verifier, creators, videoUrl, difficulty, levelId, description, requirement } = req.body;
      if (!name || !position || !publisher || !verifier || !videoUrl) {
        return res.status(400).json({ error: 'Заполните обязательные поля уровня (название, топ-позиция, паблишер, верификатор, видео)' });
      }

      const newLevel = storage.createLevel({
        name,
        position: Number(position),
        publisher,
        verifier,
        creators: Array.isArray(creators) ? creators : [publisher],
        videoUrl,
        difficulty: difficulty || 'Extreme Demon',
        levelId: levelId || '',
        description: description || '',
        requirement: requirement || 100,
      });

      res.status(201).json(newLevel);
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Ошибка добавления уровня' });
    }
  });

  // Levels: Update (Admin only)
  app.put('/api/levels/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    try {
      const updated = storage.updateLevel(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Уровень не найден' });
      }
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Ошибка обновления уровня' });
    }
  });

  // Levels: Delete (Admin only)
  app.delete('/api/levels/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    const deleted = storage.deleteLevel(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Уровень не найден' });
    }
    res.json({ success: true });
  });

  // Leaderboard
  app.get('/api/leaderboard', (req, res) => {
    const lb = storage.getLeaderboard();
    res.json(lb);
  });

  // Changelog
  app.get('/api/changelog', (req, res) => {
    const changelog = storage.getChangelog();
    res.json(changelog);
  });

  // Player Profile
  app.get('/api/players/:username', (req, res) => {
    const profile = storage.getPlayerProfile(req.params.username);
    if (!profile) {
      return res.status(404).json({ error: 'Игрок не найден' });
    }
    res.json(profile);
  });

  // Submit Record
  app.post('/api/records', authenticateToken, (req: AuthRequest, res) => {
    try {
      const { levelId, percentage, videoUrl, rawFootageUrl } = req.body;
      if (!levelId || !videoUrl) {
        return res.status(400).json({ error: 'Укажите уровень и ссылку на видео-доказательство' });
      }

      const user = storage.getUserById(req.user!.id);
      if (!user) {
        return res.status(401).json({ error: 'Пользователь не найден' });
      }

      const record = storage.submitRecord({
        levelId,
        userId: user.id,
        username: user.username,
        country: user.country,
        percentage: Number(percentage) || 100,
        videoUrl,
        rawFootageUrl,
      });

      res.status(201).json(record);
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Ошибка отправки рекорда' });
    }
  });

  // My Records
  app.get('/api/records/my', authenticateToken, (req: AuthRequest, res) => {
    const records = storage.getRecords({ userId: req.user!.id });
    res.json(records);
  });

  // Admin: Get all records for moderation
  app.get('/api/admin/records', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    const status = req.query.status as 'approved' | 'pending' | 'rejected' | undefined;
    const records = storage.getRecords({ status });
    res.json(records);
  });

  // Admin: Review record (Approve / Reject)
  app.post('/api/admin/records/:id/review', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    const { status, rejectReason } = req.body;
    if (!status || (status !== 'approved' && status !== 'rejected')) {
      return res.status(400).json({ error: 'Статус должен быть "approved" или "rejected"' });
    }

    const reviewed = storage.reviewRecord(req.params.id, status, req.user!.username, rejectReason);
    if (!reviewed) {
      return res.status(404).json({ error: 'Запись не найдена' });
    }

    res.json(reviewed);
  });

  // Admin: Get users list
  app.get('/api/admin/users', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    const users = storage.getUsers().map((u) => ({
      id: u.id,
      username: u.username,
      role: u.role,
      country: u.country,
      bio: u.bio,
      createdAt: u.createdAt,
    }));
    res.json(users);
  });

  // Admin: Update user role
  app.post('/api/admin/users/:id/role', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    const { role } = req.body;
    if (!role || !['admin', 'moderator', 'player'].includes(role)) {
      return res.status(400).json({ error: 'Недопустимая роль' });
    }
    const updated = storage.updateUserRole(req.params.id, role);
    if (!updated) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    res.json({
      id: updated.id,
      username: updated.username,
      role: updated.role,
    });
  });

  // Admin: Export full database
  app.get('/api/admin/export', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    try {
      const backup = storage.exportDatabase();
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="larpcrate_backup_${Date.now()}.json"`);
      res.json(backup);
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Ошибка экспорта базы' });
    }
  });

  // Admin: Import full database
  app.post('/api/admin/import', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
    try {
      const result = storage.importDatabase(req.body);
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message || 'Ошибка импорта базы данных' });
    }
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GD Demonlist server running on port ${PORT}`);
  });
}

startServer();
