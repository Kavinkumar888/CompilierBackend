const express = require('express');
const { auth, adminOnly } = require('../middleware/auth');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const router = express.Router();

// Create exam
router.post('/exam', auth, adminOnly, async (req, res) => {
  try {
    const exam = new Exam({ ...req.body, createdBy: req.user.id });
    await exam.save();
    res.status(201).json(exam);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update exam (full replace)
router.put('/exam/:examId', auth, adminOnly, async (req, res) => {
  try {
    const exam = await Exam.findByIdAndUpdate(req.params.examId, req.body, { new: true });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json(exam);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete exam
router.delete('/exam/:examId', auth, adminOnly, async (req, res) => {
  try {
    const exam = await Exam.findByIdAndDelete(req.params.examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json({ message: 'Exam deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all submissions for an exam
router.get('/exam/:examId/submissions', auth, adminOnly, async (req, res) => {
  try {
    const submissions = await Submission.find({ exam: req.params.examId }).populate('student', 'name email');
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all exams (for admin)
router.get('/exams', auth, adminOnly, async (req, res) => {
  try {
    const exams = await Exam.find().sort('-createdAt');
    res.json(exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;