import { spawn } from 'child_process';

const project = process.argv[2];

if (!project) {
  console.error('Usage: npm run dev -- <project-folder>');
  process.exit(1);
}

spawn('npx', ['vite', 'build', '--watch'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, PROJECT: project },
});