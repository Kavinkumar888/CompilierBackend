const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema({
  passed: Boolean,
  runtime: Number,   // ms
  memory: Number     // MB
});

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  answer: String,           // for MCQ: selected option; for coding: not used directly
  code: String,             // for coding problems
  language: String,         // python, c, cpp, java
  marksObtained: Number,
  testResults: [testResultSchema]
});

const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  answers: [answerSchema],
  totalMarks: { type: Number, default: 0 },
  submittedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Submission', submissionSchema);