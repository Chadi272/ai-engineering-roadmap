import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents survey, reflection (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents, the evaluator-optimiser pattern', url: 'https://www.anthropic.com/research/building-effective-agents' }
const REACT = { label: 'Yao et al. 2022: ReAct (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Yao_2022_ReAct.pdf' }

export default lesson({
  id: 'ag-reflection',
  title: 'Reflection and self-correction',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 7,
  pieces: [
    piece(
      'Checking the work before handing it over',
      [
        P('An agent will make mistakes. **Reflection** is the pattern of adding a step that **examines the work and decides whether it is good enough**, and if not, what to change. It is the difference between an agent that produces its first attempt and one that produces something it has checked.'),
        FLOW(['Produce a draft or result'], ['Critique it against criteria'], ['Good enough? finish'], ['Otherwise revise and check again', 'up to N times']),
        TABLE(
          ['Flavour', 'What is checked', 'Reliability'],
          ['Self-critique', 'The model reviews its own output', 'Weakest, but free and often useful'],
          ['Separate critic', 'A second call, with a clean context and explicit criteria', 'Better: no attachment to the draft'],
          ['Tool-verified', 'Run the tests, the parser, the query', 'Strongest: objective and cheap'],
        ),
      ],
      mc(
        'q1',
        'Which form of reflection is the most reliable?',
        ['Verification with a tool, such as running the tests or parsing the output, because the check is objective', 'Where a machine can decide, do not ask a model.'],
        [
          ['The model reviewing its own answer', 'Useful, but it tends to approve its own work.'],
          ['Asking the user to check everything', 'Sometimes necessary, but it is not automated reflection.'],
          ['Generating three answers and picking the longest', 'Length is not a measure of quality.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, SURVEY] },
    ),
    piece(
      'Verify with code wherever you can',
      [
        P('This is the most valuable habit in the lesson. Before you reach for a model to judge something, ask whether a **machine can decide it**. Very often it can, instantly and for free, and the result is a hard fact rather than an opinion.'),
        TABLE(
          ['Agent output', 'Objective check'],
          ['Code', 'Run the tests, the linter, the type checker'],
          ['SQL', 'Run it read-only against a sample, or just EXPLAIN it'],
          ['JSON or a structured record', 'Validate against the schema'],
          ['A citation', 'Confirm the quoted text appears in the source'],
          ['A calculation', 'Recompute it in code'],
          ['A file edit', 'Build it, and diff it'],
        ),
        CODE('result = agent.produce()\nok, errors = validate(result)        # schema, tests, parser\nif not ok:\n    result = agent.revise(result, errors)   # feed the real errors back'),
        NOTE('When you do revise, feed back the **actual error text**. "It failed" leads nowhere. "TypeError on line 14: expected str, got None" is a map to the fix.'),
      ],
      mc(
        'q2',
        'Your agent writes a SQL query. What is the best verification step?',
        ['Run it read-only against a sample database, or at least check that it parses and plans, and feed any error back for revision', 'The database gives a definitive verdict.'],
        [
          ['Ask the model whether the query looks right', 'It wrote the query, so it is a poor judge of it.'],
          ['Run it against production and see what happens', 'Never verify by acting on live data.'],
          ['Count the characters in the query', 'Length says nothing about correctness.'],
        ],
      ),
    ),
    piece(
      'The limits of self-critique',
      [
        P('Be sober about asking a model to judge itself. Research and practice show three recurring weaknesses: a model often **cannot see** the error it just made, it tends to **approve** its own work, and when pushed to find fault it may **invent** problems and make a good answer worse. Self-critique is a cheap filter for obvious slips, not an oracle.'),
        TABLE(
          ['Failure of self-critique', 'What it looks like'],
          ['Blind spot', 'The same wrong assumption drives both the draft and the critique'],
          ['Self-approval', '"This answer is accurate and complete" for an answer that is neither'],
          ['Over-correction', 'Told to find problems, it rewrites a correct answer into a worse one'],
          ['Endless polishing', 'Each round changes the wording without improving anything'],
        ),
      ],
      mc(
        'q3',
        'Why does a critique made by a **separate** call with a clean context usually work better than self-critique in the same conversation?',
        ['It has not committed to the draft and does not share the reasoning that produced the error, so it judges the output on its own terms', 'A fresh perspective can see what the author cannot.'],
        [
          ['It uses a larger model by definition', 'It need not. The benefit is the clean context.'],
          ['It is cheaper than self-critique', 'It is an additional call, so it costs more.'],
          ['It can modify the draft directly', 'A critic reports problems; revision is a separate step.'],
        ],
      ),
    ),
    piece(
      'Bound the loop',
      [
        P('Reflection introduces a new loop, so it needs the same discipline as the main one: a **maximum number of rounds** (two or three is usually plenty), a rule for **what "good enough" means**, and a **stop if the critique stops changing**. Without a cap, an agent can polish forever, paying for each round.'),
        CODE('for attempt in range(MAX_ROUNDS):\n    ok, errors = verify(result)\n    if ok:\n        break\n    if errors == previous_errors:        # no progress\n        break\n    previous_errors = errors\n    result = revise(result, errors)'),
      ],
      predict(
        'q4',
        'Producing a draft costs $0.02 and each critique-and-revise round costs $0.03. What does this print for the cost with 0, 2 and 5 rounds?',
        'draft, round_cost = 0.02, 0.03\nprint(draft, round(draft + 2 * round_cost, 2), round(draft + 5 * round_cost, 2))',
        ['0.02 0.08 0.17', 'Two rounds quadruple the cost of a draft, and five rounds make it eight times. Rounds have to earn their place.'],
        [
          ['0.02 0.06 0.15', 'The draft cost is included in each total.'],
          ['0.02 0.02 0.02', 'Each round is a real additional cost.'],
          ['0.05 0.08 0.17', 'With no rounds, only the draft is paid for.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Learning from failure inside a run',
      [
        P('A related pattern keeps a short **record of what has already been tried and failed**, in the state, and shows it to the model. It is simple and it prevents the most common waste in agent runs: trying the same failing thing again, having forgotten it already failed.'),
        CODE('state["attempted"] = [\n  {"action": "search_docs(\'refund 30 days\')", "outcome": "no results"},\n  {"action": "search_docs(\'returns policy\')", "outcome": "found p.2"},\n]'),
      ],
      mc(
        'q5',
        'Why keep an explicit list of attempted actions and their outcomes?',
        ['It stops the agent repeating actions that already failed, and gives the model evidence about what to try instead', 'An explicit record is far more reliable than hoping the history conveys it.'],
        [
          ['It makes the model call tools faster', 'Speed is unaffected.'],
          ['It replaces the need for a plan', 'The two serve different purposes: intention and history.'],
          ['It lets the agent ignore tool results', 'It is built from tool results.'],
        ],
      ),
    ),
    piece(
      'When not to reflect',
      [
        P('Reflection costs a call and some latency, so it is not free. Skip it when the task is **simple and the output is checkable in code** (just check it), when the **cost of a mistake is low** (ship the draft), or when **latency matters more than polish**. Add it where mistakes are expensive, where a verifier exists, or where the output goes to a customer. And remember the strongest check of all for high-stakes work: a **person**.'),
        TABLE(
          ['Situation', 'Reflection?'],
          ['Code the agent will then run', 'Yes: tests are a perfect verifier'],
          ['A classification label from a fixed set', 'No: validate the label in code'],
          ['A customer-facing written reply', 'Yes, plus human approval if it is sensitive'],
          ['A quick internal lookup', 'No: cost and latency outweigh the benefit'],
        ),
      ],
      mc(
        'q6',
        'An agent returns one label from a set of five. What is the right check?',
        ['Validate in code that the label is one of the five, and retry if not: no model-based reflection is needed', 'A machine can settle this instantly.'],
        [
          ['Three rounds of model self-critique', 'Expensive and unnecessary for a checkable constraint.'],
          ['Human review of every label', 'Disproportionate for a validated single label.'],
          ['No check at all', 'An invalid label would break the code downstream.'],
        ],
      ),
    ),
  ],
  summary: [
    'Reflection adds a step that checks the work and revises it. Tool verification is strongest, a separate critic is next, and self-critique is weakest.',
    'Verify with code wherever a machine can decide: tests, schemas, parsers, recomputation, citation checks. Feed the real error text back when revising.',
    'Self-critique suffers from blind spots, self-approval, over-correction and endless polishing, so cap the rounds and stop when the critique stops changing.',
    'Keep a record of attempted actions and outcomes to avoid repetition, and skip reflection where the output is cheaply checkable or a mistake is harmless.',
  ],
  goDeeper: [ANTHROPIC, SURVEY, REACT],
})
