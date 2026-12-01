// Agents boss level (Detective): the agent that never stops.
export default {
  id: 'endless-agent',
  title: 'Case: the agent that never stops',
  module: 'agents',
  minutes: 9,
  brief:
    'A research agent was launched on Friday afternoon with the task "find our three largest competitors\' current pricing and summarise it". On Monday the finance alert fired: the agent had spent £1,840 over the weekend and produced no answer. It never crashed, and nothing errored. Work out why it never stopped, and what to change.',
  evidence: [
    {
      id: 'spend',
      title: 'The weekend bill',
      sub: 'From the model provider',
      kind: 'rows',
      rows: [
        { id: 's-total', k: 'Total spend', v: '£1,840 over 62 hours' },
        { id: 's-steps', k: 'Model calls in the run', v: '4,118', key: true },
        { id: 's-output', k: 'Final answer produced', v: 'None: the run was still going when it was killed' },
        { id: 's-avg', k: 'Average input tokens per call', v: '31,400 and rising', key: true },
      ],
    },
    {
      id: 'trace',
      title: 'Trace extract',
      sub: 'Steps 2,431 to 2,436',
      kind: 'code',
      lines: [
        { id: 't1', text: 'step 2431  search_web(query="competitor A pricing 2025")  -> 10 results (6,200 tokens)' },
        { id: 't2', text: 'step 2432  fetch_page(url="https://a.example/pricing")   -> "Contact sales for pricing"' },
        { id: 't3', text: 'step 2433  search_web(query="competitor A pricing 2025")  -> 10 results (6,200 tokens)', key: true },
        { id: 't4', text: 'step 2434  fetch_page(url="https://a.example/pricing")   -> "Contact sales for pricing"', key: true },
        { id: 't5', text: 'step 2435  search_web(query="competitor A pricing 2025")  -> 10 results (6,200 tokens)' },
        { id: 't6', text: 'step 2436  fetch_page(url="https://a.example/pricing")   -> "Contact sales for pricing"' },
      ],
    },
    {
      id: 'config',
      title: 'Agent configuration',
      sub: 'As deployed',
      kind: 'rows',
      rows: [
        { id: 'c-steps', k: 'Max steps', v: 'Not set', key: true },
        { id: 'c-cost', k: 'Cost ceiling', v: 'Not set', key: true },
        { id: 'c-time', k: 'Wall-clock timeout', v: 'Not set' },
        { id: 'c-repeat', k: 'Repeated-call detection', v: 'Not implemented', key: true },
        { id: 'c-tools', k: 'Tools', v: 'search_web, fetch_page (both read-only)' },
        { id: 'c-stop', k: 'Stopping instruction in the prompt', v: '"Keep going until you have found the pricing for all three competitors."', key: true },
      ],
    },
    {
      id: 'ruled-out',
      title: 'Ruled out',
      sub: 'Checks already done',
      kind: 'rows',
      rows: [
        { id: 'x-err', k: 'Tool errors during the run', v: 'None: every call returned successfully' },
        { id: 'x-loop', k: 'Infinite loop in the application code', v: 'No: each iteration was a genuine model decision' },
        { id: 'x-model', k: 'Model or provider incident', v: 'None reported' },
        { id: 'x-net', k: 'Network failures', v: 'None' },
      ],
    },
    {
      id: 'growth',
      title: 'Context growth',
      sub: 'Input tokens per call, relative to 40,000',
      kind: 'bars',
      rows: [
        { id: 'g-10', k: 'At step 10', v: 0.08 },
        { id: 'g-500', k: 'At step 500', v: 0.42 },
        { id: 'g-2500', k: 'At step 2,500', v: 0.79, key: true },
        { id: 'g-4000', k: 'At step 4,000', v: 0.95 },
      ],
    },
    {
      id: 'task',
      title: 'The task itself',
      sub: 'What the agent was asked for',
      kind: 'rows',
      rows: [
        { id: 'k-goal', k: 'Goal', v: 'Pricing for three named competitors' },
        { id: 'k-avail', k: 'Actually published', v: 'One competitor publishes prices; two say "contact sales"', key: true },
        { id: 'k-possible', k: 'Was the goal achievable?', v: 'No: two thirds of it does not exist publicly' },
      ],
    },
  ],
  keyClues: [
    { id: 't3', why: 'Steps 2,433 and 2,435 repeat step 2,431 exactly: the same tool with identical arguments. An identical call to a deterministic tool cannot produce new information, so this is provable non-progress.' },
    { id: 'c-repeat', why: 'Nothing detected the repetition, so the loop could continue indefinitely without anything noticing.' },
    { id: 'c-steps', why: 'With no step cap, no cost ceiling and no timeout, there was no mechanism that could ever end the run.' },
    { id: 'c-stop', why: '"Keep going until you have found the pricing for all three" instructs the model never to give up, and the condition it names can never be satisfied.' },
    { id: 'k-avail', why: 'Two of the three competitors do not publish prices, so the goal was unachievable. The agent was told to persist until it achieved the impossible.' },
    { id: 's-avg', why: 'Average input grew past 31,000 tokens, because the whole history is resent each step. Late steps cost many times what early ones did.' },
  ],
  hints: [
    'Read the trace extract carefully. What is the relationship between step 2,431 and step 2,433?',
    'Look at the configuration. Name every mechanism that could have ended this run.',
    'Read the stopping instruction in the prompt, then look at what the competitors actually publish.',
    'The spend is far more than 4,118 times the cost of an early step. What explains the difference?',
  ],
  verdict: {
    cause: {
      prompt: 'Why did the agent never stop?',
      options: [
        { id: 'a', text: 'The goal was unachievable, the prompt told it to persist until achieved, and no step, cost, time or repeat-detection limit existed, so it looped on the same two calls indefinitely while the resent history made each step more expensive.' },
        { id: 'b', text: 'A bug in the application code created an infinite loop.' },
        { id: 'c', text: 'The tools kept failing, so the agent correctly retried them.' },
        { id: 'd', text: 'The model provider had an incident that caused duplicate calls.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Three things combined: an impossible goal, an instruction never to stop short of it, and the absence of every limit that could have ended the run. The growing context then turned a long loop into an expensive one, because every step resends the whole history.',
        wrong: {
          b: 'The trace shows genuine model decisions at each iteration, and the application loop was ruled out.',
          c: 'Every tool call returned successfully. The pages simply said "contact sales".',
          d: 'No provider incident occurred, and the duplicate calls were the model\'s own decisions.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Enforce step, cost and wall-clock limits plus repeated-call detection in code, change the prompt to allow reporting that something is unavailable, and return a partial result with the reason when a limit trips.' },
        { id: 'b', text: 'Raise the budget and restart the run so it has time to finish.' },
        { id: 'c', text: 'Remove the search and fetch tools so it cannot loop.' },
        { id: 'd', text: 'Use a larger model, which would be less likely to repeat itself.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Limits in code are what guarantee termination regardless of what the model decides, repeat detection catches non-progress long before a cap, and a prompt that permits "this is not published" lets the agent finish honestly with the one third that does exist.',
        wrong: {
          b: 'More budget on an unachievable goal buys a larger bill and the same non-answer.',
          c: 'Removing the tools removes the capability. The loop needed bounding, not the agent disabling.',
          d: 'A better model may loop less often, but nothing except enforced limits guarantees termination.',
        },
      },
    },
  },
  lesson:
    'An agent terminates because your code makes it, never because the model decides to. Enforce steps, cost and wall-clock limits together, detect identical repeated calls as provable non-progress, and always give the model an honest way to report that something cannot be found. And remember that cost grows faster than step count, because every step resends the whole history.',
  points: { cause: 35, fix: 35 },
  goDeeper: [
    { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' },
    { label: 'Your lessons: the ReAct loop, guardrails and cost', local: '05_AI_Agents_and_MCP' },
  ],
}
