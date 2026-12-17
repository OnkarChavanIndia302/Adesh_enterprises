const { spawn } = require('child_process');
const path = require('path');

const viteBin = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
const child = spawn(
  process.execPath,
  ['--max-old-space-size=2048', viteBin, '--host', '0.0.0.0', '--port', '5173'],
  {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=2048' }
  }
);

child.on('exit', (code) => process.exit(code ?? 1));
