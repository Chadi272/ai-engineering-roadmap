import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents survey (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }
const AUTOGEN = { label: 'AutoGen (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/autogen' }

export default lesson({
  id: 'ma-failures',
  title: 'Coordination failures and evaluation',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 8,
  pieces: [
    piece(
      'The failures that only appear with several agents',
      [
        P('A multi-agent system inherits every single-agent failure and adds a family of its own, all of which come from **coordination** rather than from any one agent being wrong. Learn to recognise them by name, because the fix differs in each case.'),
        TABLE(
          ['Failure', 'What you see', 'Usual fix'],
          ['Ping-pong', 'Two agents hand back and forth', 'Handoff cap, no immediate return, a default owner'],
          ['Diffusion of responsibility', 'Every agent assumes another will do it, so nobody does', 'Name one owner per subtask explicitly'],
          ['Context loss', 'An agent asks for something already established', 'Carry facts in the state, not only in summaries'],
          ['Echo chamber', 'Agents agree with each other and amplify an error', 'Distinct briefs, and an agent whose job is to disagree'],
          ['Duplicated work', 'Two agents do the same subtask', 'A shared task list with claimed statuses'],
          ['Deadlock on a question', 'Everyone waits for an answer nobody will give', 'Timeouts, and escalate to a human'],
          ['Conflicting results', 'Two agents report incompatible facts', 'A reconciliation step with a tie-break rule'],
        ),
      ],
      mc(
        'q1',
        'Three agents each conclude that one of the others will contact the supplier, and none does. Which failure is this?',
        ['Diffusion of responsibility, fixed by naming one owner for the subtask explicitly', 'Ownership must be assigned, not assumed.'],
        [
          ['Context loss', 'Nobody lost information: nobody took the job.'],
          ['Echo chamber', 'They did not amplify an error, they omitted an action.'],
          ['Ping-pong', 'There was no repeated transfer back and forth.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, SURVEY] },
    ),
    piece(
      'Conflicts need a declared rule',
      [
        P('When two agents report incompatible facts, something must decide, and "the model will work it out" is not a design. Declare a **reconciliation rule** in advance: trust the agent with the authoritative tool, prefer the more recent source, prefer the result with a citation, or escalate to a person. Write it down, and show the conflict in the output rather than hiding it.'),
        CODE('def reconcile(a: Fact, b: Fact) -> Fact | Conflict:\n    if a.value == b.value:\n        return a\n    if a.source_authority != b.source_authority:\n        return max(a, b, key=lambda f: f.source_authority)\n    return Conflict(a, b, action="escalate")'),
      ],
      mc(
        'q2',
        'The billing agent reads a balance from the ledger database, and another agent infers a different balance from an email. What should the reconciliation rule prefer?',
        ['The ledger, because it is the authoritative source, and the conflict should be recorded', 'Authority of the source is the clearest tie-break available here.'],
        [
          ['Whichever agent answered first', 'Speed has nothing to do with correctness.'],
          ['The average of the two numbers', 'Averaging two balances produces a third wrong number.'],
          ['Whichever is larger', 'Arbitrary, and in a financial context, dangerous.'],
        ],
      ),
    ),
    piece(
      'Evaluate the system, and the parts',
      [
        P('Multi-agent evaluation has two levels, and you need both. **End to end** tells you whether the system works; **per agent** tells you which piece to fix. Without the second, you can only observe that the whole thing is worse than last week.'),
        TABLE(
          ['Level', 'Measure', 'Answers'],
          ['End to end', 'Task success, cost per task, latency, human interventions', 'Is it good enough to ship?'],
          ['Per agent', 'Output quality against fixtures, tool error rate, cost share', 'Which agent is the weak link?'],
          ['Per handoff', 'Information preserved, handoffs per task', 'Where is context being lost?'],
          ['Coordination', 'Repeated actions, duplicated subtasks, deadlocks', 'Which coordination failure is occurring?'],
        ),
        NOTE('Because each agent is a function with a typed input and output, you can test it in isolation with **fixtures**: a saved input, an expected output. This is the single most useful thing you can build for a multi-agent system.'),
      ],
      mc(
        'q3',
        'End-to-end success dropped from 0.78 to 0.61 after a change. What do you need to locate the cause?',
        ['Per-agent and per-handoff measurements, so you can see which part degraded', 'An aggregate number cannot point at a component.'],
        [
          ['A larger end-to-end test set', 'More of the same aggregate still would not localise the fault.'],
          ['A faster model throughout', 'Speed does not explain a quality drop.'],
          ['More agents, to spread the risk', 'That adds coordination failures rather than diagnosing one.'],
        ],
      ),
    ),
    piece(
      'Attribute the cost, per agent',
      [
        P('Cost in a multi-agent system is **not** evenly spread, and the intuition about where it goes is usually wrong. Record tokens and money **per agent and per handoff**, and you will typically find one agent accounting for most of the bill, often because it receives an oversized context or runs more turns than you assumed.'),
      ],
      predict(
        'q4',
        'A run costs $0.42 in total, of which the researcher agent accounts for $0.29. What does this print for its share as a percentage?',
        'total, researcher = 0.42, 0.29\nprint(round(researcher / total * 100, 1))',
        ['69.0', 'One agent is 69% of the bill, so optimising it (a smaller model, smaller observations, fewer turns) is worth more than optimising all the others together.'],
        [
          ['29.0', 'That is the dollar amount, not the share.'],
          ['31.0', 'That is the share of everything else.'],
          ['0.69', 'That is the fraction before multiplying by 100.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Tracing a multi-agent run',
      [
        P('When something goes wrong, you need to reconstruct the run. That requires every event to carry enough identity to be placed in the story: a **run id**, the **agent name**, the **step number**, the **parent** (which agent or node invoked this), the **depth**, and the tool call with its arguments and result size.'),
        CODE('log.event(run_id=run.id, agent="technical", step=7, parent="router",\n          depth=1, tool="get_device_logs", args_hash=h, result_tokens=812,\n          cost_usd=0.004, latency_ms=940)'),
        FLOW(['Every event tagged with run, agent, step, parent'], ['Reconstruct the tree'], ['See where the context was lost, or the loop began']),
      ],
      mc(
        'q5',
        'Which field makes it possible to reconstruct the **tree** of a multi-agent run, rather than just a flat list of events?',
        ['The parent: which agent or node invoked this one, together with the depth', 'Parent links turn a list into a tree.'],
        [
          ['The latency', 'Useful for performance, not for structure.'],
          ['The result size in tokens', 'Useful for cost analysis, not for structure.'],
          ['The model name', 'Useful context, but it does not give the hierarchy.'],
        ],
      ),
    ),
    piece(
      'Simplify first, and prove the split pays',
      [
        P('The most reliable remedy for a struggling multi-agent system is usually **removing an agent**. Before adding coordination machinery, test the simpler design: can one agent with the union of the tools do it? Run both on the same evaluation set and compare success, cost and latency. Teams are often surprised, and the simpler system frequently wins.'),
        TABLE(
          ['Symptom', 'Try first'],
          ['Handoff ping-pong', 'Merge the two agents into one'],
          ['Context lost at every step', 'Fewer agents, or carry facts in shared state'],
          ['Cost three times the estimate', 'Attribute per agent, then cut the biggest'],
          ['Nobody can debug it', 'Convert the conversation into an explicit state graph'],
          ['Agents agree too readily', 'Differentiate the briefs, or add a dissenting role'],
        ),
        NOTE('Record the comparison. "One agent scored 0.81 at $0.09; four agents scored 0.79 at $0.31" is the kind of evidence that settles an architecture argument for good.'),
      ],
      mc(
        'q6',
        'Your four-agent system scores 0.79 at $0.31 per task. A single agent with all the tools scores 0.81 at $0.09. What should you do?',
        ['Ship the single agent: it is better and much cheaper, and the split was not earning its cost', 'Measurement settles it.'],
        [
          ['Keep the four agents, since the architecture is more sophisticated', 'Sophistication that scores worse and costs more is not an advantage.'],
          ['Add a fifth agent to improve the score', 'There is no evidence that more agents help here.'],
          ['Run both in production permanently', 'That doubles cost and complexity for no reason.'],
        ],
      ),
      { goDeeper: [AUTOGEN] },
    ),
  ],
  summary: [
    'Multi-agent systems add coordination failures: ping-pong, diffusion of responsibility, context loss, echo chambers, duplicated work, deadlock and conflicting results.',
    'Declare a reconciliation rule for conflicts in advance, based on source authority, recency or citation, and record the conflict.',
    'Evaluate end to end and per agent, per handoff and per coordination failure, using fixtures to test each agent in isolation.',
    'Attribute cost per agent, trace every event with run, agent, step, parent and depth, and always compare against the simpler design, because one agent often wins.',
  ],
  goDeeper: [ANTHROPIC, SURVEY, AUTOGEN],
})
