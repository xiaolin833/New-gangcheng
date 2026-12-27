import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import bankRoutes from './routes/bank.js';
import battleRoutes from './routes/battle.js';
import chatRoutes from './routes/chat.js';
import friendsRoutes from './routes/friends.js';
import gameRoutes from './routes/game.js';
import marketRoutes from './routes/market.js';

const app = express();
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: '新港城', time: Date.now() });
});

app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/battle', battleRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/bank', bankRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

const candidates = [
  process.env.STATIC_DIR,
  path.join(import.meta.dirname, '..', 'dist'),
  path.join(import.meta.dirname, '..'),
].filter(Boolean);
const distDir = candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));
if (distDir) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.message || '服务器开小差了，请稍后再试' });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, '0.0.0.0', () => {
  console.log(`新港城服务已启动：http://localhost:${port}`);
});
