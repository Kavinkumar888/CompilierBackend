const express = require('express');
const { executeCode } = require('../services/codeExecutor');
const router = express.Router();

// Execute code with custom input (used during exam for coding questions)
router.post('/execute', async (req, res) => {
  const { language, code, stdin = '' } = req.body;
  if (!language || !code) {
    return res.status(400).json({ error: 'Language and code are required' });
  }
  const result = await executeCode(language, code, stdin);
  res.json(result);
});

module.exports = router;