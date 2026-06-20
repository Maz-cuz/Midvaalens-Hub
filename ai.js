const express = require('express');
const router = express.Router();
const { dbOps } = require('../database');
const { validateGoal } = require('../middleware/validation');

// Generate AI Loop
router.post('/generate', validateGoal, async (req, res) => {
  try {
    const { goal } = req.body;
    
    // Get channels for context
    const channels = await dbOps.getChannels();
    const connected = Object.entries(channels)
      .filter(([, value]) => value)
      .map(([key]) => key)
      .join(', ') || 'no channels connected yet';

    // Get recent posts for context
    const posts = await dbOps.getAllPosts();
    const nextPosts = posts
      .filter(post => post.status !== 'published')
      .slice(0, 3)
      .map(post => `- ${post.platform}: ${post.title}`)
      .join('\n') || '- Create one short-form post, one community update, and one match recap.';

    // Generate loop response
    const generatedLoop = `Goal: ${goal}

Loop engineering:
1. Observe
Collect fixtures, training moments, player stories, sponsor notes, and community announcements.

2. Analyze
Prioritize posts that can work across ${connected}. Match every post to one audience action: watch, attend, share, or message.

3. Act
Prepare this queue:
${nextPosts}

4. Connect
Use saved WhatsApp numbers for direct updates. Use channel URLs or handles to publish on YouTube, TikTok, Facebook, and Instagram.

5. Review
After publishing, record reach, replies, shares, and best comments. Feed that back into the next content cycle.`;

    // Save to database
    await dbOps.saveAILoop(goal, generatedLoop);

    res.json({ loop: generatedLoop });
  } catch (error) {
    console.error('Error generating AI loop:', error);
    res.status(500).json({ error: 'Failed to generate AI loop' });
  }
});

// GET AI loop history
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const history = await dbOps.getAILoops(limit);
    res.json(history);
  } catch (error) {
    console.error('Error fetching AI history:', error);
    res.status(500).json({ error: 'Failed to fetch AI history' });
  }
});

module.exports = router;