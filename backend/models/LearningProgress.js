const mongoose = require('mongoose');

const learningProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    completedLessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lesson',
      },
    ],
    lastWatchedLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
    notes: [
      {
        lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
        content: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

learningProgressSchema.index({ user: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('LearningProgress', learningProgressSchema);
