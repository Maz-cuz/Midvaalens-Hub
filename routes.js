const express = require('express');
const router = express.Router();
const { dbOps } = require('../database');
const { validatePost } = require('../middleware/validation');
const crypto = require('crypto');

// GET all posts
router.get('/', async (req, res) => {
  try {
    const posts = await dbOps.getAllPosts();
    res.json(posts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// GET single post
router.get('/:id', async (req, res) => {
  try {
    const post = await dbOps.getPostById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    res.json(post);
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// CREATE post
router.post('/', validatePost, async (req, res) => {
  try {
    const post = {
      id: crypto.randomUUID(),
      ...req.body
    };
    const result = await dbOps.createPost(post);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// UPDATE post
router.put('/:id', validatePost, async (req, res) => {
  try {
    const existing = await dbOps.getPostById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }
    const result = await dbOps.updatePost(req.params.id, req.body);
    res.json(result);
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// DELETE post
router.delete('/:id', async (req, res) => {
  try {
    const existing = await dbOps.getPostById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }
    const result = await dbOps.deletePost(req.params.id);
    res.json(result);
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// DELETE all posts
router.delete('/', async (req, res) => {
  try {
    const result = await dbOps.deleteAllPosts();
    res.json(result);
  } catch (error) {
    console.error('Error deleting all posts:', error);
    res.status(500).json({ error: 'Failed to delete posts' });
  }
});

module.exports = router;