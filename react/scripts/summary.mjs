// Writes the proof numbers from a CI run to the job summary.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
const out = ['### React composer'];

const unit = read('vitest-results.json');
if (unit) out.push(`- Unit tests: ${unit.numPassedTests}/${unit.numTotalTests} passed`);

const e2e = read('e2e-results.json');
if (e2e) out.push(`- End-to-end: ${e2e.stats.expected} passed, ${e2e.stats.unexpected} failed, ${e2e.stats.flaky} flaky`);
if (e2e) {
  const axe = [], perf = [];
  const walk = (s) => {
    for (const spec of s.specs ?? []) for (const t of spec.tests) for (const r of t.results)
      for (const o of r.stdout ?? []) { if (o.text?.startsWith('AXE ')) axe.push(o.text.trim()); if (o.text?.startsWith('PERF ')) perf.push(o.text.trim()); }
    for (const c of s.suites ?? []) walk(c);
  };
  for (const s of e2e.suites) walk(s);
  for (const l of perf) out.push(`- ${l.slice(5)}`);
  if (axe.length) out.push(`- axe (color contrast included): ${axe.length} checks`, ...axe.map((l) => `  - ${l.slice(4)}`));
}

const size = read('size.json');
if (size) for (const s of size) out.push(`- Size, ${s.name}: ${(s.size / 1000).toFixed(2)} kB gzip`);

const text = out.join('\n') + '\n';
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
