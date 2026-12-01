#!/usr/bin/env node
/**
 * Fell behind? Get the reference solution for one lab step and keep going.
 * Run: npm run catchup -- L05      (the read-only ledger MCP server)
 *      npm run catchup -- L06      (the prove-a-defect skill)
 *      npm run catchup -- L07      (the get_rules tool and the upgraded skill)
 *      npm run catchup -- L10      (the reference output of every L10 step, so you can continue from any step)
 *      npm run catchup -- L11      (the dry run's specs for three cases: adapt them to your own case ids and values)
 * References live on the repository's `catchup` branch, not in your working tree, so your agent never reads them
 * while you build your own. Nothing you wrote is overwritten: if a file exists, the reference goes next to it.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const STEPS = {
  // origin/catchup currently stores the read-only ledger server at L07/server.ts (implements find_orders + get_rules,
  // passes L05's mcp-smoke and check:lab -- L05, and does not install L06's skill). Prefer L05/server.ts if added later.
  L05: [{ ref: 'L05/server.ts', fallbackRef: 'L07/server.ts', to: 'mcp/ledger/server.ts', wire: true }],
  L06: [{ ref: 'L06/prove-a-defect/SKILL.md', to: '.agents/skills/prove-a-defect/SKILL.md', allow: 'Skill(prove-a-defect)' }],
  L07: [
    { ref: 'L07/server.ts', to: 'mcp/ledger/server.ts', wire: true },
    { ref: 'L07/prove-a-defect/SKILL.md', to: '.agents/skills/prove-a-defect/SKILL.md', allow: 'Skill(prove-a-defect)' },
  ],
  // Outputs only. Your proof still needs your own agents' runs: check:lab reads the runtime's recordings.
  L10: [
    { ref: 'L10/team-context.md', to: 'team-context.md' },
    { ref: 'L10/pipeline/test-plan.md', to: 'pipeline/test-plan.md' },
    { ref: 'L10/pipeline/cases.json', to: 'pipeline/cases.json' },
    { ref: 'L10/pipeline/evaluation.json', to: 'pipeline/evaluation.json' },
  ],
  // Specs from the dry run. They name the dry run's case ids: rename each test and file to one of YOUR approved cases
  // with the same rule, and copy its expected values from your case (npm run heal:check holds you to them).
  L11: [
    { ref: 'L11/tests/lab/L11/tc-04.spec.ts', to: 'tests/lab/L11/tc-04.spec.ts' },
    { ref: 'L11/tests/lab/L11/tc-05.spec.ts', to: 'tests/lab/L11/tc-05.spec.ts' },
    { ref: 'L11/tests/lab/L11/tc-08.spec.ts', to: 'tests/lab/L11/tc-08.spec.ts' },
  ],
};

const lab = (process.argv[2] ?? '').toUpperCase();
if (!STEPS[lab]) {
  console.log(`Usage: npm run catchup -- <${Object.keys(STEPS).join('|')}>`);
  process.exit(2);
}
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
// Student Codespaces are made from the template, so they have no `origin`: fetch from the public lab repo by URL.
const LAB_REPO = 'https://github.com/cydeo-agentic/agentic-commerce-lab.git';
const fetched = git('fetch', '--quiet', LAB_REPO, 'catchup');
if (fetched.status !== 0) {
  console.log('Could not fetch the catch-up branch. Post this in the support thread:\n' + (fetched.stderr || '').trim());
  process.exit(1);
}
for (const step of STEPS[lab]) {
  let shown = git('show', `FETCH_HEAD:${step.ref}`);
  if (shown.status !== 0 && step.fallbackRef) shown = git('show', `FETCH_HEAD:${step.fallbackRef}`);
  if (shown.status !== 0) { console.log(`Missing on the catch-up branch: ${step.ref}`); process.exit(1); }
  const target = existsSync(step.to) ? `${step.to}.catchup` : step.to;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, shown.stdout);
  console.log(`${target === step.to ? 'Wrote' : 'Yours is kept. Reference saved next to it:'} ${target}`);
  if (step.allow) {
    const path = '.qwen/settings.json';
    const settings = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
    settings.permissions ??= {};
    settings.permissions.allow ??= [];
    if (!settings.permissions.allow.includes(step.allow)) {
      settings.permissions.allow.push(step.allow);
      writeFileSync(path, JSON.stringify(settings, null, 2) + '\n');
      console.log(`Allowed in ${path}: ${step.allow}`);
    }
  }
  if (step.wire) {
    const path = '.qwen/settings.json';
    const settings = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
    if (!settings.mcpServers?.ledger) {
      settings.mcpServers = { ...settings.mcpServers, ledger: { command: 'npx', args: ['tsx', 'mcp/ledger/server.ts'] } };
      writeFileSync(path, JSON.stringify(settings, null, 2) + '\n');
      console.log(`Wired the ledger server in ${path}. Now run: cydeo mcp list   and   cydeo mcp approve ledger`);
    }
  }
  if (target === step.to && step.to.endsWith('SKILL.md')) {
    mkdirSync('.catchup', { recursive: true });
    writeFileSync(`.catchup/${lab}.sha256`, createHash('sha256').update(shown.stdout).digest('hex') + '\n');
  }
}
console.log('\nYou are caught up. Read what you got before you use it: it is now an instruction to your agent.');
