const express = require('express');
const fs = require('fs');
const path = require('path');
const Frame = require('../models/Frame');
const { requireAdmin } = require('../middleware/auth');
const { uploadFrame, uploadDir } = require('../middleware/upload');

const router = express.Router();

const removeFileIfExists = (imageUrl) => {
  if (!imageUrl || !imageUrl.startsWith('/uploads/frames/')) return;
  const filename = path.basename(imageUrl);
  const filePath = path.join(uploadDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// Public: get active frames for the camera page
router.get('/', async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.orientation === 'portrait' || req.query.orientation === 'landscape') {
      filter.orientation = req.query.orientation;
    }
    const frames = await Frame.find(filter).sort({ createdAt: -1 });
    res.json(frames);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load frames', error: err.message });
  }
});

// Admin: get all frames (active + hidden)
router.get('/all', requireAdmin, async (_req, res) => {
  try {
    const frames = await Frame.find().sort({ createdAt: -1 });
    res.json(frames);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load admin frames', error: err.message });
  }
});

// Admin: upload a new custom frame
router.post('/', requireAdmin, uploadFrame.single('image'), async (req, res) => {
  try {
    const { title, orientation, category } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Frame image file is required' });
    }
    if (!title || !title.trim()) {
      removeFileIfExists(`/uploads/frames/${req.file.filename}`);
      return res.status(400).json({ message: 'Frame title is required' });
    }
    if (orientation !== 'portrait' && orientation !== 'landscape') {
      removeFileIfExists(`/uploads/frames/${req.file.filename}`);
      return res.status(400).json({ message: 'Orientation must be portrait or landscape' });
    }

    const frame = await Frame.create({
      title: title.trim(),
      orientation,
      category: category?.trim() || 'Custom',
      imageUrl: `/uploads/frames/${req.file.filename}`,
      isActive: true,
    });

    res.status(201).json(frame);
  } catch (err) {
    if (req.file) {
      removeFileIfExists(`/uploads/frames/${req.file.filename}`);
    }
    res.status(500).json({ message: 'Failed to create frame', error: err.message });
  }
});

// Admin: update frame metadata, visibility, or image
router.patch('/:id', requireAdmin, uploadFrame.single('image'), async (req, res) => {
  try {
    const frame = await Frame.findById(req.params.id);
    if (!frame) {
      if (req.file) removeFileIfExists(`/uploads/frames/${req.file.filename}`);
      return res.status(404).json({ message: 'Frame not found' });
    }

    const { title, orientation, category, isActive } = req.body;

    if (title !== undefined && title.trim()) {
      frame.title = title.trim();
    }
    if (orientation === 'portrait' || orientation === 'landscape') {
      frame.orientation = orientation;
    }
    if (category !== undefined) {
      frame.category = category.trim() || 'Custom';
    }
    if (isActive !== undefined) {
      frame.isActive = isActive === true || isActive === 'true';
    }
    if (req.file) {
      removeFileIfExists(frame.imageUrl);
      frame.imageUrl = `/uploads/frames/${req.file.filename}`;
    }

    await frame.save();
    res.json(frame);
  } catch (err) {
    if (req.file) removeFileIfExists(`/uploads/frames/${req.file.filename}`);
    res.status(500).json({ message: 'Failed to update frame', error: err.message });
  }
});

// Admin: delete frame
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const frame = await Frame.findById(req.params.id);
    if (!frame) {
      return res.status(404).json({ message: 'Frame not found' });
    }

    removeFileIfExists(frame.imageUrl);
    await frame.deleteOne();
    res.json({ message: 'Frame deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete frame', error: err.message });
  }
});

module.exports = router;
