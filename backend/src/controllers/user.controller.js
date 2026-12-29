const User = require('../models/User');

// Update profile (username & avatar)
const updateProfile = async (req, res) => {
  try {
    const { username, avatar } = req.body;
    const userId = req.userId;
    
    const updates = {};
    if (username !== undefined) {
      updates.username = username.trim();
    }
    if (avatar !== undefined) {
      updates.avatar = avatar;
    }
    
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-hashedToken');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar
      }
    });
    
  } catch (error) {
    console.error('Update profile error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        error: Object.values(error.errors).map(e => e.message).join(', ')
      });
    }
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

// Get user stats
const getStats = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select('streak stats username avatar');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      streak: user.streak,
      stats: user.stats,
      username: user.username,
      avatar: user.avatar
    });
    
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
};

// Shortcuts management
const getShortcuts = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select('shortcuts');
    
    res.json({ shortcuts: user?.shortcuts || [] });
    
  } catch (error) {
    console.error('Get shortcuts error:', error);
    res.status(500).json({ error: 'Failed to get shortcuts' });
  }
};

const addShortcut = async (req, res) => {
  try {
    const { key, text } = req.body;
    const userId = req.userId;
    
    // Check if shortcut key already exists
    const user = await User.findById(userId);
    const exists = user.shortcuts.some(s => s.key === key.toUpperCase());
    
    if (exists) {
      return res.status(409).json({ 
        error: `Shortcut '${key}' already exists` 
      });
    }
    
    user.shortcuts.push({
      key: key.toUpperCase(),
      text: text.trim()
    });
    
    await user.save();
    
    res.status(201).json({
      message: 'Shortcut added successfully',
      shortcut: { key: key.toUpperCase(), text: text.trim() }
    });
    
  } catch (error) {
    console.error('Add shortcut error:', error);
    res.status(500).json({ error: 'Failed to add shortcut' });
  }
};

const updateShortcut = async (req, res) => {
  try {
    const { key } = req.params;
    const { key: newKey, text } = req.body;
    const userId = req.userId;

    const user = await User.findById(userId);
    const shortcutIndex = user.shortcuts.findIndex(s => s.key === key.toUpperCase());

    if (shortcutIndex === -1) {
      return res.status(404).json({
        error: `Shortcut '${key}' not found`
      });
    }

    const updatedKey = newKey ? newKey.toUpperCase().trim() : key.toUpperCase();

    // If changing the key, verify new key isn't already taken by another shortcut
    if (updatedKey !== key.toUpperCase()) {
      const exists = user.shortcuts.some((s, idx) => idx !== shortcutIndex && s.key === updatedKey);
      if (exists) {
        return res.status(409).json({
          error: `Shortcut '${updatedKey}' already exists`
        });
      }
    }

    user.shortcuts[shortcutIndex] = {
      key: updatedKey,
      text: text.trim()
    };

    await user.save();

    res.json({
      message: 'Shortcut updated successfully',
      shortcut: user.shortcuts[shortcutIndex]
    });

  } catch (error) {
    console.error('Update shortcut error:', error);
    res.status(500).json({ error: 'Failed to update shortcut' });
  }
};

const deleteShortcut = async (req, res) => {
  try {
    const { key } = req.params;
    const userId = req.userId;
    
    const user = await User.findById(userId);
    const initialLength = user.shortcuts.length;
    
    user.shortcuts = user.shortcuts.filter(s => s.key !== key.toUpperCase());
    
    if (user.shortcuts.length === initialLength) {
      return res.status(404).json({ 
        error: `Shortcut '${key}' not found` 
      });
    }
    
    await user.save();
    
    res.json({ 
      message: 'Shortcut deleted successfully' 
    });
    
  } catch (error) {
    console.error('Delete shortcut error:', error);
    res.status(500).json({ error: 'Failed to delete shortcut' });
  }
};

// Default preset management
const getPreset = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('preset');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ preset: user.preset || null });

  } catch (error) {
    console.error('Get preset error:', error);
    res.status(500).json({ error: 'Failed to get preset' });
  }
};

const updatePreset = async (req, res) => {
  try {
    const { items, defaultDuration, preferences } = req.body;

    const preset = {
      items: Array.isArray(items)
        ? items
            .map(item => ({ text: item && item.text ? item.text.trim() : '' }))
            .filter(item => item.text)
        : [],
      defaultDuration: defaultDuration || 60,
      preferences: {
        vibrations: preferences?.vibrations ?? 1,
        sound: preferences?.sound || 'ding'
      }
    };

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { preset } },
      { new: true, runValidators: true }
    ).select('preset');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'Default preset saved',
      preset: user.preset
    });

  } catch (error) {
    console.error('Update preset error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: Object.values(error.errors).map(e => e.message).join(', ')
      });
    }
    res.status(500).json({ error: 'Failed to save preset' });
  }
};

const deletePreset = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, { $unset: { preset: 1 } });

    res.json({ message: 'Default preset cleared' });

  } catch (error) {
    console.error('Delete preset error:', error);
    res.status(500).json({ error: 'Failed to clear preset' });
  }
};

module.exports = {
  updateProfile,
  getStats,
  getShortcuts,
  addShortcut,
  updateShortcut,
  deleteShortcut,
  getPreset,
  updatePreset,
  deletePreset
};