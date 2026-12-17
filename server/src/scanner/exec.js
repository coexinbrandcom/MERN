import { execFile } from 'node:child_process';

export function run(cmd, args, timeout = 20000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const hint = err.code === 'ENOENT' ? ` (is "${cmd}" installed and on PATH?)` : '';
        reject(new Error(`${cmd} failed${hint}: ${(stderr || err.message).trim()}`));
      } else {
        resolve(stdout);
      }
    });
  });
}
