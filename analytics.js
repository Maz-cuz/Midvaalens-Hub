const express = require('express');
const router = express.Router();
const { dbOps } = require('../database');

// Log analytics for a post
router.post('/', async (req, res) => {
  try {
    const { post_id, reach, replies, shares, likes } = req.body;
    if (!post_id) {
      return res.status(400).json({ error: 'post_id is required' });
    }
    const result = await dbOps.logAnalytics({ post_id, reach, replies, shares, likes });
    res.status(201).json(result);
  } catch (error) {
    console.error('Error logging analytics:', error);
    res.status(500).json({ error: 'Failed to log analytics' });
  }
});

// GET analytics for a post
router.get('/post/:post_id', async (req, res) => {
  try {
    const analytics = await dbOps.getPostAnalytics(req.params.post_id);
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;