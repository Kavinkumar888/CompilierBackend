const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema({
  input: { type: String, required: true },
  expected: { type: String, required: true }
});

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  type: { type: String, enum: ['mcq', 'coding'], required: true },
  marks: { type: Number, default: 1 },
  // For MCQ
  options: [String],
  answer: String,  // correct option text for MCQ, or expected output for coding (if not using test cases)
  // For coding
  testCases: [testCaseSchema],
  starterCode: { type: String, default: '' }  // optional starter code for coding problems
});

const examSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  duration: { type: Number, required: true }, // in minutes
  questions: [questionSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Exam', examSchema);