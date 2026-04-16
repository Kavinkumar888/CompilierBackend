const express = require('express');
const { auth } = require('../middleware/auth');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const { executeCode } = require('../services/codeExecutor');
const router = express.Router();

// Get all exams for student
router.get('/list', auth, async (req, res) => {
  try {
    const exams = await Exam.find().select('title description duration');
    res.json(exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get a specific exam by ID (with questions)
router.get('/:examId', auth, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json(exam);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit exam
router.post('/submit', auth, async (req, res) => {
  try {
    const { examId, answers } = req.body;
    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    let totalMarks = 0;
    const gradedAnswers = [];

    for (let i = 0; i < exam.questions.length; i++) {
      const q = exam.questions[i];
      const userAnswer = answers.find(a => a.questionId.toString() === q._id.toString());
      if (!userAnswer) continue;

      let marksObtained = 0;
      let testResults = [];

      if (q.type === 'mcq') {
        if (userAnswer.answer === q.answer) {
          marksObtained = q.marks;
        }
      } else if (q.type === 'coding') {
        // Run code against test cases
        let passedCount = 0;
        const language = userAnswer.language || 'python';
        const code = userAnswer.code || '';

        for (let tc of q.testCases) {
          const result = await executeCode(language, code, tc.input);
          const actual = result.output.trim();
          const expected = tc.expected.trim();
          const passed = (actual === expected);
          if (passed) passedCount++;
          testResults.push({
            passed,
            runtime: result.execution_time || 0,
            memory: result.memory || 0
          });
        }
        if (q.testCases.length > 0) {
          marksObtained = (passedCount / q.testCases.length) * q.marks;
        } else {
          // If no test cases, just check if code runs without error
          marksObtained = result.success ? q.marks : 0;
        }
      }

      totalMarks += marksObtained;
      gradedAnswers.push({
        questionId: q._id,
        answer: userAnswer.answer,
        code: userAnswer.code,
        language: userAnswer.language,
        marksObtained,
        testResults
      });
    }

    const submission = new Submission({
      student: req.user.id,
      exam: examId,
      answers: gradedAnswers,
      totalMarks
    });
    await submission.save();

    res.json({ totalMarks, submissionId: submission._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;