const express = require('express');
const router = express.Router();
const { dbOps } = require('../database');
const { validateChannels } = require('../middleware/validation');

// GET all channels
router.get('/', async (req, res) => {
  try {
    const channels = await dbOps.getChannels();
    res.json(channels);
  } catch (error) {
    console.error('Error fetching channels:', error);
    res.status(500).json({ error: 'Failed to fetch channels' });
  }
});

// SAVE/UPDATE channels
router.post('/', validateChannels, async (req, res) => {
  try {
    const channels = req.body;
    const result = await dbOps.saveChannels(channels);
    res.json(result);
  } catch (error) {
    console.error('Error saving channels:', error);
    res.status(500).json({ error: 'Failed to save channels' });
  }
});

module.exports = router;