import { execSync } from 'child_process';
import fs from 'fs';
try {
  const out = execSync('node runTestDataEval.mjs', { cwd: process.cwd(), encoding: 'utf8' });
  fs.writeFileSync('evalresult_utf8.txt', out, 'utf8');
  console.log('Written (no failures)');
} catch(e) {
  const out = (e.stdout || '') + (e.stderr || '');
  fs.writeFileSync('evalresult_utf8.txt', out, 'utf8');
  console.log('Written (with failures)');
  console.log('STDOUT:', e.stdout);
}
