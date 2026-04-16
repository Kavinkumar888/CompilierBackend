const { exec } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const os = require('os');

const TEMP_DIR = path.join(os.tmpdir(), 'code_executions');
fs.ensureDirSync(TEMP_DIR);

const executeCode = (language, code, stdin = '') => {
  return new Promise(async (resolve) => {
    const sessionId = uuidv4();
    const sessionDir = path.join(TEMP_DIR, sessionId);
    await fs.ensureDir(sessionDir);

    let fileName, compileCmd, runCmd, executablePath;
    const timeout = 5000; // 5 seconds

    switch (language) {
      case 'python':
        fileName = 'script.py';
        await fs.writeFile(path.join(sessionDir, fileName), code);
        runCmd = `python ${path.join(sessionDir, fileName)}`;
        break;
      case 'c':
        fileName = 'program.c';
        executablePath = path.join(sessionDir, 'program.exe');
        await fs.writeFile(path.join(sessionDir, fileName), code);
        compileCmd = `gcc ${path.join(sessionDir, fileName)} -o ${executablePath}`;
        runCmd = executablePath;
        break;
      case 'cpp':
        fileName = 'program.cpp';
        executablePath = path.join(sessionDir, 'program.exe');
        await fs.writeFile(path.join(sessionDir, fileName), code);
        compileCmd = `g++ ${path.join(sessionDir, fileName)} -o ${executablePath}`;
        runCmd = executablePath;
        break;
      case 'java':
        fileName = 'Main.java';
        await fs.writeFile(path.join(sessionDir, fileName), code);
        compileCmd = `javac ${path.join(sessionDir, fileName)}`;
        runCmd = `java -cp ${sessionDir} Main`;
        break;
      default:
        await fs.remove(sessionDir);
        resolve({ output: '', error: 'Unsupported language', execution_time: 0, memory: 0, success: false });
        return;
    }

    // Compile if needed
    if (compileCmd) {
      try {
        await runCommand(compileCmd, timeout);
      } catch (err) {
        await fs.remove(sessionDir);
        resolve({ output: '', error: err.error || err, execution_time: 0, memory: 0, success: false });
        return;
      }
    }

    // Run the code
    const startTime = Date.now();
    try {
      const runResult = await runCommand(runCmd, timeout, stdin);
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      let memoryUsage = 0;
      if (runResult.pid) {
        memoryUsage = await getMemoryUsage(runResult.pid);
      }
      await fs.remove(sessionDir);
      resolve({
        output: runResult.stdout,
        error: runResult.stderr,
        execution_time: executionTime,
        memory: memoryUsage,
        success: true
      });
    } catch (err) {
      await fs.remove(sessionDir);
      resolve({
        output: '',
        error: err.error || err,
        execution_time: Date.now() - startTime,
        memory: 0,
        success: false
      });
    }
  });
};

// Helper: run shell command with timeout and stdin
const runCommand = (cmd, timeout, stdin = '') => {
  return new Promise((resolve, reject) => {
    const child = exec(cmd, { timeout, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        reject({ error: stderr || error.message, pid: child.pid });
      } else {
        resolve({ stdout: stdout.trim(), stderr: stderr.trim(), pid: child.pid });
      }
    });
    if (stdin) {
      child.stdin.write(stdin);
      child.stdin.end();
    }
  });
};

// Get memory usage (Windows specific)
const getMemoryUsage = async (pid) => {
  return new Promise((resolve) => {
    if (!pid) return resolve(0);
    exec(`tasklist /FI "PID eq ${pid}" /FO CSV`, (err, stdout) => {
      if (err) return resolve(0);
      const match = stdout.match(/"([0-9,]+) K"/);
      if (match) {
        const memKB = parseInt(match[1].replace(/,/g, ''));
        resolve(parseFloat((memKB / 1024).toFixed(2))); // MB
      } else {
        resolve(0);
      }
    });
  });
};

module.exports = { executeCode };