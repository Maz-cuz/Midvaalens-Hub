require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const postRoutes = require('./routes/posts');
const channelRoutes = require('./routes/channels');
const aiRoutes = require('./routes/ai');
const analyticsRoutes = require('./routes/analytics');
const { dbOps } = require('./database');

app.use('/api/posts', postRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);

// Stats endpoint
app.get('/api/stats', async (req, res) => {
  try {
    const stats = await dbOps.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Midvaalens Hub backend running on http://localhost:${PORT}`);
  console.log(`📊 API endpoints:`);
  console.log(`   - GET  /api/posts`);
  console.log(`   - POST /api/posts`);
  console.log(`   - GET  /api/channels`);
  console.log(`   - POST /api/channels`);
  console.log(`   - POST /api/ai/generate`);
  console.log(`   - GET  /api/stats`);
  console.log(`   - POST /api/analytics`);
});