import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'esbuild';

const srcDir = path.resolve(process.cwd(), 'src');

function collectFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const files = collectFiles(srcDir);
const errors = [];

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  const loader = file.endsWith('.jsx') ? 'jsx' : 'js';
  try {
    await transform(code, { loader, sourcefile: file });
  } catch (err) {
    errors.push(`${path.relative(process.cwd(), file)}: ${err.message}`);
  }
  if (/\bdebugger\b/.test(code)) {
    errors.push(`${path.relative(process.cwd(), file)}: debugger statement found`);
  }
}

if (errors.length > 0) {
  console.error('Lint check failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`Lint check passed (${files.length} files verified).`);
