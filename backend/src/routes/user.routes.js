const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { validate, registerValidation, shortcutValidation, presetValidation } = require('../middleware/validation');
const {
  updateProfile,
  getStats,
  getShortcuts,
  addShortcut,
  updateShortcut,
  deleteShortcut,
  getPreset,
  updatePreset,
  deletePreset
} = require('../controllers/user.controller');

// All routes require authentication
router.use(auth);

// Profile routes
router.get('/profile/stats', getStats);
router.patch('/profile', validate(registerValidation), updateProfile);

// Shortcuts routes
router.get('/shortcuts', getShortcuts);
router.post('/shortcuts', validate(shortcutValidation), addShortcut);
router.put('/shortcuts/:key', validate(shortcutValidation), updateShortcut);
router.patch('/shortcuts/:key', validate(shortcutValidation), updateShortcut);
router.delete('/shortcuts/:key', deleteShortcut);

// Default preset routes
router.get('/preset', getPreset);
router.put('/preset', validate(presetValidation), updatePreset);
router.delete('/preset', deletePreset);

module.exports = router;