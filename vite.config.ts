import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const pythonServer = () => ({
  name: 'python-server',
  configureServer() {
    let command = process.platform === 'win32' ? 'python' : 'python3';
    // Check for venv
    const venvPath = process.platform === 'win32' ? './venv/Scripts/python.exe' : './venv/bin/python';
    if (fs.existsSync(venvPath)) {
        console.log('\x1b[32m%s\x1b[0m', `Starting Python Game Server (using ${venvPath})...`);
        command = venvPath;
    } else {
        console.log('\x1b[33m%s\x1b[0m', 'Starting Python Game Server (Global Python)...');
    }
    
    const py = spawn(command, ['server/app.py'], {
      stdio: 'inherit',
    });

    // Cleanup on exit
    const cleanup = () => {
        py.kill();
    };

    process.on('exit', cleanup);
    process.on('SIGINT', () => {
        cleanup();
        process.exit();
    });
    process.on('SIGTERM', () => {
        cleanup();
        process.exit();
    });
  },
});

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), pythonServer()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
