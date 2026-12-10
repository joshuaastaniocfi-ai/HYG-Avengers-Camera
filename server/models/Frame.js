const mongoose = require('mongoose');

const frameSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Frame title is required'],
      trim: true,
      maxlength: [80, 'Title cannot exceed 80 characters'],
    },
    orientation: {
      type: String,
      enum: ['portrait', 'landscape'],
      required: [true, 'Orientation (portrait or landscape) is required'],
    },
    category: {
      type: String,
      trim: true,
      default: 'Custom',
      maxlength: [40, 'Category cannot exceed 40 characters'],
    },
    imageUrl: {
      type: String,
      required: [true, 'Frame image URL is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Frame', frameSchema);
