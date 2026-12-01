#!/usr/bin/env node
/**
 * Neutral token and turn counter for recorded agent sessions in this repository.
 * Optional filter argument: a lab id (L10, L11) or an ISO date prefix (e.g. 2026-12-03).
 * Reads the runtime's usage record (models, requests, tokens, time) and prints totals per model.
 */
import { agentDefinitions, agentSessions, costOf } from './lib/agent-trace.mjs';
import { LAB_AGENTS } from './lib/pipeline.mjs';

const arg = (process.argv[2] ?? '').trim();
const lab = LAB_AGENTS[arg.toUpperCase()] ? arg.toUpperCase() : '';
const since = lab ? '' : arg;
const sessions = agentSessions().filter((s) => (!since || s.start >= since) && (!lab || s.subagents.some((r) => LAB_AGENTS[lab].includes(r.name))));
const defs = agentDefinitions();
const byModel = new Map();
let seconds = 0;
const runs = new Map();
const minutes = new Map();
const span = (r) => Math.max(0, (Date.parse(r.end ?? r.start) - Date.parse(r.start)) / 60000) || 0;

for (const s of sessions) {
  seconds += (s.usage?.durationMs ?? 0) / 1000;
  for (const [model, u] of Object.entries(s.usage?.models ?? {})) {
    const c = costOf(model, u);
    const t = byModel.get(model) ?? { requests: 0, input: 0, output: 0 };
    t.requests += c.requests;
    t.input += c.input;
    t.output += c.output;
    byModel.set(model, t);
  }
  for (const r of s.subagents) {
    runs.set(r.name, (runs.get(r.name) ?? 0) + 1);
    minutes.set(r.name, (minutes.get(r.name) ?? 0) + span(r));
  }
}

if (!byModel.size) {
  console.log(`No finished agent sessions with usage yet${lab ? ` that ran an ${lab} agent` : ''}. Run the agent and exit with /quit to record usage.`);
  process.exit(0);
}

const ranWith = (model) => defs.filter((d) => d.model === model && runs.get(d.name));
const usedBy = (model) => {
  const names = ranWith(model).map((d) => `${d.name} (${runs.get(d.name)} run${runs.get(d.name) === 1 ? '' : 's'})`);
  return names.length ? names.join(', ') : 'main session';
};
const agentMinutes = (model) => ranWith(model).reduce((t, d) => t + (minutes.get(d.name) ?? 0), 0);
const rows = [...byModel.entries()].sort((a, b) => (b[1].input + b[1].output) - (a[1].input + a[1].output));
const totals = rows.reduce(
  (acc, [, r]) => ({ requests: acc.requests + r.requests, input: acc.input + r.input, output: acc.output + r.output }),
  { requests: 0, input: 0, output: 0 },
);
const scope = lab ? ` that ran an ${lab} agent` : since ? ` since ${since}` : '';
const lines = [
  '# Agent usage summary',
  '',
  `${sessions.length} session(s)${scope}, ${Math.round(seconds / 60)} minutes of agent time.`,
  '',
  '| Model | Used by | Agent minutes | Requests | Input tokens | Output tokens |',
  '|---|---|---:|---:|---:|---:|',
];
for (const [m, r] of rows) {
  const mins = agentMinutes(m);
  lines.push(`| ${m} | ${usedBy(m)} | ${ranWith(m).length ? mins.toFixed(1) : '-'} | ${r.requests} | ${r.input.toLocaleString('en-US')} | ${r.output.toLocaleString('en-US')} |`);
}
lines.push(
  '',
  `**Total: ${totals.requests} requests, ${totals.input.toLocaleString('en-US')} input tokens, ${totals.output.toLocaleString('en-US')} output tokens.**`,
);
const shared = [...byModel.keys()].filter((m) => ranWith(m).length > 1).map((m) => ranWith(m).map((d) => d.name).join(' + '));
if (shared.length) lines.push('', `Agents that share a model are combined in one row: ${shared.join('; ')}.`);

console.log(lines.join('\n'));
