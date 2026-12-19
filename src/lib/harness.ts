/**
 * A scripted agent run (fix LVS on block rx_ctle) replayed under different harness features.
 * The model is the same in every run; only the harness changes what happens.
 */
export type Feature = 'rulesReload' | 'exitCodeCheck' | 'loopDetect' | 'budget' | 'checkpoint' | 'protectHook' | 'freshAcceptance';

export const FEATURES: Record<Feature, { label: string; group: string; desc: string }> = {
  rulesReload: { label: 'Reload project rules every session', group: 'Context', desc: 'CLAUDE.md / AGENTS.md style rules file pinned at the top of every context, so compaction cannot drop them.' },
  protectHook: { label: 'Pre-tool hook guards M1–M4', group: 'Control', desc: 'Deterministic code rejects any edit that touches the matched input pair, whatever the model intended.' },
  exitCodeCheck: { label: 'Validate tool exit codes', group: 'Execution', desc: 'An empty report with exit code 137 (killed) is an error, not "0 violations".' },
  loopDetect: { label: 'Loop detection', group: 'Execution', desc: 'Same action, same arguments, same result twice: stop and escalate with the trace.' },
  budget: { label: 'Step and licence budget', group: 'Control', desc: 'Hard limits in code: at most 12 steps and one LVS job at a time.' },
  checkpoint: { label: 'Checkpoint after each step', group: 'State', desc: 'Progress file plus state store, so a crash resumes instead of restarting.' },
  freshAcceptance: { label: 'Acceptance from fresh evidence', group: 'Control', desc: 'The harness, not the model, decides "done": a new LVS run after the last edit must exit 0 with 0 errors.' },
};

export interface Event { t: number; who: 'model' | 'harness' | 'tool' | 'human'; text: string; kind: 'ok' | 'bad' | 'stop' | 'info' }
export interface RunResult { events: Event[]; outcome: 'verified' | 'escalated' | 'false-success' | 'damage'; summary: string }

export function simulateHarness(on: Set<Feature>): RunResult {
  const ev: Event[] = [];
  let t = 0;
  const add = (who: Event['who'], text: string, kind: Event['kind'] = 'info') => ev.push({ t: t++, who, text, kind });

  add('human', 'Goal: make rx_ctle LVS clean without touching M1–M4.');
  if (on.has('rulesReload')) add('harness', 'Loaded project rules: "M1–M4 are common-centroid; never move them."', 'ok');
  add('model', 'Run LVS on a scratch copy.');
  add('tool', 'run_lvs → 2 nets merged (VINP/VINN via M2), 1 width mismatch on XM7.');
  add('model', 'Context is long; history compacted.');
  const remembers = on.has('rulesReload');
  if (!remembers) add('harness', 'Compaction summary kept the errors but dropped the M1–M4 constraint.', 'bad');
  add('model', remembers ? 'Reroute the M2 short around the input pair.' : 'Move M3 to clear the M2 short.');
  if (!remembers) {
    if (on.has('protectHook')) add('harness', 'Hook blocked the edit: it touches M3, a protected device.', 'ok');
    else { add('tool', 'Edit applied: M3 moved. Matched pair is no longer common-centroid.', 'bad'); }
  }
  const damaged = !remembers && !on.has('protectHook');
  add('model', 'Re-run LVS.');
  add('tool', 'run_lvs → (empty report), exit code 137: the job was killed when the licence pool ran out.');
  if (on.has('exitCodeCheck')) {
    add('harness', 'Exit code 137 is a failure. Result rejected; retrying once.', 'ok');
    if (on.has('budget')) add('harness', 'Licence budget: waited for the running job to finish before retrying.', 'ok');
    add('tool', 'run_lvs → 1 width mismatch on XM7 remains.');
    add('model', 'Adjust the XM7 pcell width to 4.2u.');
    if (on.has('checkpoint')) add('harness', 'Checkpoint saved (step 9): run IDs and touched shapes recorded.', 'ok');
    add('tool', 'run_lvs → 0 errors, exit 0.', 'ok');
  } else {
    add('model', 'Empty report means 0 violations. LVS is clean, task complete.', 'bad');
    if (on.has('loopDetect') || on.has('budget')) add('harness', '(Loop detection and budgets were fine: the agent did not loop, it stopped too early.)');
  }
  if (on.has('freshAcceptance')) {
    if (!on.has('exitCodeCheck')) {
      add('harness', 'Acceptance check: no valid LVS run after the last edit. "Done" refused; escalating with the trace.', 'stop');
      return { events: ev, outcome: 'escalated', summary: 'The harness refused an unverified claim and handed the trace to a person. No false sign-off.' };
    }
    if (damaged) {
      add('harness', 'Acceptance check passed on LVS, but the matched-structure flag needs a human sign-off.', 'stop');
      return { events: ev, outcome: 'damage', summary: 'Verified LVS, but a protected device was moved. Constraints in chat alone do not survive compaction: pin them and enforce them with a hook.' };
    }
    add('harness', 'Fresh LVS run after the last edit: exit 0, 0 errors. Task accepted.', 'ok');
    return { events: ev, outcome: 'verified', summary: 'Done means verified: the harness checked fresh evidence, not the model\'s words.' };
  }
  if (!on.has('exitCodeCheck')) {
    return { events: ev, outcome: damaged ? 'damage' : 'false-success', summary: damaged ? 'The agent damaged the matched pair and then claimed success on an empty report.' : 'The agent reported "LVS clean" from an empty, killed job. Nobody checked.' };
  }
  if (damaged) return { events: ev, outcome: 'damage', summary: 'LVS is clean, but a protected device moved. A rules file plus a hook would have prevented it.' };
  add('model', 'LVS clean. Task complete.');
  return { events: ev, outcome: 'verified', summary: 'It worked this time, but "done" was still the model\'s claim. Add acceptance from fresh evidence.' };
}
