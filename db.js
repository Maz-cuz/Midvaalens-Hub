const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'midvaalens.db');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Posts table
  db.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('draft', 'scheduled', 'published')),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Channels table
  db.run(`
    CREATE TABLE IF NOT EXISTS channels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT UNIQUE NOT NULL,
      url TEXT,
      handle TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Users table (for future authentication)
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      email TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Content analytics table
  db.run(`
    CREATE TABLE IF NOT EXISTS analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id TEXT,
      reach INTEGER DEFAULT 0,
      replies INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  // AI loop history table
  db.run(`
    CREATE TABLE IF NOT EXISTS ai_loops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal TEXT NOT NULL,
      generated_loop TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// Utility functions
const promisify = (fn) => {
  return (...args) => {
    return new Promise((resolve, reject) => {
      fn(...args, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  };
};

// Database operations
const dbOps = {
  // Posts
  getAllPosts: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM posts ORDER BY created_at DESC', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  getPostById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM posts WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  createPost: (post) => {
    return new Promise((resolve, reject) => {
      const { id, title, platform, date, status, notes } = post;
      db.run(
        `INSERT INTO posts (id, title, platform, date, status, notes) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, title, platform, date, status, notes || ''],
        function(err) {
          if (err) reject(err);
          else resolve({ id, ...post });
        }
      );
    });
  },

  updatePost: (id, post) => {
    return new Promise((resolve, reject) => {
      const { title, platform, date, status, notes } = post;
      db.run(
        `UPDATE posts 
         SET title = ?, platform = ?, date = ?, status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [title, platform, date, status, notes || '', id],
        function(err) {
          if (err) reject(err);
          else resolve({ id, ...post });
        }
      );
    });
  },

  deletePost: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM posts WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ deleted: true, id });
      });
    });
  },

  deleteAllPosts: () => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM posts', function(err) {
        if (err) reject(err);
        else resolve({ deleted: true, count: this.changes });
      });
    });
  },

  // Channels
  getChannels: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM channels', (err, rows) => {
        if (err) reject(err);
        else {
          // Convert to object format expected by frontend
          const channels = {};
          rows.forEach(row => {
            channels[row.platform.toLowerCase()] = row.handle || row.url || '';
          });
          resolve(channels);
        }
      });
    });
  },

  saveChannels: (channels) => {
    return new Promise((resolve, reject) => {
      const operations = Object.entries(channels).map(([platform, value]) => {
        return new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO channels (platform, url, handle) 
             VALUES (?, ?, ?) 
             ON CONFLICT(platform) DO UPDATE SET 
             url = excluded.url, 
             handle = excluded.handle,
             updated_at = CURRENT_TIMESTAMP`,
            [platform, value, value],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      });

      Promise.all(operations)
        .then(() => resolve(channels))
        .catch(reject);
    });
  },

  // AI Loops
  saveAILoop: (goal, generatedLoop) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO ai_loops (goal, generated_loop) VALUES (?, ?)',
        [goal, generatedLoop],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, goal, generatedLoop });
        }
      );
    });
  },

  getAILoops: (limit = 10) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM ai_loops ORDER BY created_at DESC LIMIT ?',
        [limit],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  // Analytics
  logAnalytics: (analytics) => {
    return new Promise((resolve, reject) => {
      const { post_id, reach, replies, shares, likes } = analytics;
      db.run(
        `INSERT INTO analytics (post_id, reach, replies, shares, likes) 
         VALUES (?, ?, ?, ?, ?)`,
        [post_id, reach || 0, replies || 0, shares || 0, likes || 0],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...analytics });
        }
      );
    });
  },

  getPostAnalytics: (post_id) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM analytics WHERE post_id = ? ORDER BY recorded_at DESC',
        [post_id],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  // Stats/Summary
  getStats: () => {
    return new Promise((resolve, reject) => {
      db.get(`
        SELECT 
          (SELECT COUNT(*) FROM posts WHERE status = 'draft') as drafts,
          (SELECT COUNT(*) FROM posts WHERE status = 'scheduled') as scheduled,
          (SELECT COUNT(*) FROM posts WHERE status = 'published') as published,
          (SELECT COUNT(*) FROM channels) as channels
      `, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
};

module.exports = { db, dbOps };