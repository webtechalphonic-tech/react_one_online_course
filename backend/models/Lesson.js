const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseModule',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    lessonType: {
      type: String,
      enum: ['video', 'text', 'pdf', 'assignment', 'quiz'],
      default: 'video',
    },
    description: { type: String, default: '' },
    textContent: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    thumbnail: { type: String, default: '' },
    duration: { type: String, default: '15:00' },
    isFreePreview: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    assignmentPrompt: { type: String, default: '' },
    quizQuestions: [
      {
        question: { type: String },
        options: [{ type: String }],
        correctIndex: { type: Number, default: 0 },
      },
    ],
    resources: [
      {
        title: { type: String, required: true },
        url: { type: String, required: true },
        fileType: { type: String, default: 'PDF' },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Lesson', lessonSchema);
