const { body, validationResult } = require('express-validator');

const validatePost = [
  body('title').notEmpty().withMessage('Title is required'),
  body('platform').isIn(['YouTube', 'TikTok', 'Facebook', 'Instagram', 'WhatsApp'])
    .withMessage('Invalid platform'),
  body('date').isISO8601().withMessage('Invalid date format'),
  body('status').isIn(['draft', 'scheduled', 'published']).withMessage('Invalid status'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

const validateChannels = [
  body().custom((value) => {
    const validPlatforms = ['youtube', 'tiktok', 'facebook', 'instagram', 'whatsapp', 'whatsappbackup'];
    const keys = Object.keys(value);
    const invalid = keys.filter(k => !validPlatforms.includes(k.toLowerCase()));
    if (invalid.length > 0) {
      throw new Error(`Invalid platform(s): ${invalid.join(', ')}`);
    }
    return true;
  }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

const validateGoal = [
  body('goal').notEmpty().withMessage('Goal is required'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

module.exports = { validatePost, validateChannels, validateGoal };