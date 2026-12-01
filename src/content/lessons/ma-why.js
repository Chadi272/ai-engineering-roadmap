import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const AUTOGEN = { label: 'AutoGen (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/autogen' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents survey (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }

export default lesson({
  id: 'ma-why',
  title: 'Why more than one agent',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 7,
  pieces: [
    piece(
      'What a second agent actually is',
      [
        P('Strip away the language of teams and roles, and a "second agent" is simply **another model call with its own prompt, its own tools and its own context**. That is all. Understanding it that way keeps you honest: adding an agent adds a call, a prompt to maintain, a context to manage and a hand-off to get right.'),
        TABLE(
          ['One agent', 'Several agents'],
          ['One prompt, one tool set, one context', 'Several prompts, tool sets and contexts'],
          ['One place to debug', 'Hand-offs between places to debug'],
          ['Cost is steps × price', 'Cost is steps × price, per agent, plus the coordination'],
        ),
        NOTE('The most common mistake in this topic is reaching for multiple agents because the **problem** sounds like it has several roles, when a single agent with the right tools would do it.'),
      ],
      mc(
        'q1',
        'Mechanically, what is a second agent?',
        ['Another model call with its own prompt, tools and context', 'There is no new kind of component: it is the same loop again.'],
        [
          ['A second copy of the model weights', 'Usually the same model is called again.'],
          ['A separate process that runs without a prompt', 'Every agent has a prompt.'],
          ['A tool', 'An agent may be exposed as a tool, but it is a loop with a model in it.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, SURVEY] },
    ),
    piece(
      'The three real reasons to split',
      [
        P('There are good reasons, and they are specific:'),
        TABLE(
          ['Reason', 'Why one agent struggles', 'Example'],
          ['Too many tools', 'With 40 tools in one prompt, the model picks badly and the prompt is huge', 'Split by domain: a billing agent, a logistics agent'],
          ['Conflicting instructions', 'One prompt cannot be both a careful reviewer and an enthusiastic drafter', 'A writer agent and a critic agent'],
          ['Context separation', 'Mixing long unrelated materials degrades attention and costs tokens', 'One agent per document, then a combiner'],
        ),
        P('Notice that **parallelism** is on the list only indirectly: running independent subtasks at once is often better done by your code calling the model several times, with no extra agents at all.'),
      ],
      mc(
        'q2',
        'Your single agent has 40 tools and keeps choosing the wrong one. Which split is justified?',
        ['Split by domain, so each agent sees only the handful of tools relevant to its area', 'Fewer, clearly distinct tools per prompt improves selection.'],
        [
          ['Split into 40 agents, one per tool', 'The coordination cost would dwarf the benefit.'],
          ['Keep all 40 tools and add a second identical agent', 'Both would choose badly.'],
          ['Remove tools until only 5 remain, losing capability', 'Splitting keeps the capability and fixes the selection problem.'],
        ],
      ),
    ),
    piece(
      'The cost of coordination',
      [
        P('Every hand-off is a place where information is lost and tokens are spent. The receiving agent does not share the sender\'s context, so the sender must **summarise**, and anything left out is gone. More agents means more summaries, more total tokens and more chances for a misunderstanding.'),
        FLOW(['Agent A works', 'full context'], ['Summarise for B', 'some loss'], ['Agent B works', 'partial context'], ['Summarise back', 'more loss']),
      ],
      predict(
        'q3',
        'Each hand-off preserves 85% of the relevant detail. What does this print for the detail surviving 1, 3 and 5 hand-offs?',
        'print(round(0.85, 3), round(0.85 ** 3, 3), round(0.85 ** 5, 3))',
        ['0.85 0.614 0.444', 'After five hand-offs, under half the original detail remains. Long chains of agents lose information the same way a game of telephone does.'],
        [
          ['0.85 0.85 0.85', 'Loss compounds with each hand-off.'],
          ['0.85 0.55 0.25', 'The decay is multiplicative, and 0.85 cubed is 0.614.'],
          ['0.15 0.45 0.56', 'Those are the losses, not the surviving detail.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When one agent is better',
      [
        P('Prefer a single agent when the task **shares context throughout**, when the tools are few and clearly named, when latency matters, or when you are early and still learning what the task really is. A single agent with ten good tools beats five agents with two each in most real systems, because it has the whole picture.'),
        TABLE(
          ['Situation', 'Choose'],
          ['A task that needs the same context from start to finish', 'One agent'],
          ['Under about 10 to 15 distinct tools', 'One agent'],
          ['Latency sensitive', 'One agent'],
          ['Genuinely separate domains, each with many tools', 'Several agents'],
          ['A role that must be adversarial to another (critic)', 'Two agents'],
        ),
      ],
      mc(
        'q4',
        'A ticket triage task needs the ticket, the account record and the policy text throughout, and uses six tools. What is the right design?',
        ['A single agent, because the context is shared throughout and the tool count is small', 'Splitting would force summarised hand-offs of context that every step needs.'],
        [
          ['Three agents: a reader, a thinker and a writer', 'Each hand-off would discard context the next step needs.'],
          ['One agent per tool', 'Extreme fragmentation with no benefit.'],
          ['Two agents competing to answer first', 'That doubles cost for no gain.'],
        ],
      ),
    ),
    piece(
      'The patterns you will meet',
      [
        P('When a split **is** justified, it almost always takes one of these shapes, each covered in its own lesson:'),
        TABLE(
          ['Pattern', 'Shape', 'Suits'],
          ['Orchestrator and workers', 'One agent plans and delegates, workers do narrow jobs', 'Decomposable tasks, the safest default'],
          ['Hand-off / routing', 'A specialist takes over the conversation', 'Distinct domains, as in support triage'],
          ['Group chat / debate', 'Several agents contribute in turn', 'Open-ended problems, review, brainstorming'],
          ['Pipeline', 'A fixed sequence of specialists', 'Known stages, best written as a workflow'],
          ['Critic / reviewer', 'One produces, one judges', 'Quality that benefits from a fresh perspective'],
        ),
        NOTE('If you must choose a default, choose **orchestrator and workers**: one agent holds the goal, the workers are narrow and replaceable, and there is exactly one place where the plan lives.'),
      ],
      mc(
        'q5',
        'Which multi-agent pattern is the safest default when a split is justified?',
        ['Orchestrator and workers, because one agent holds the goal and the workers are narrow and replaceable', 'Centralised control makes the system easier to reason about and debug.'],
        [
          ['An open group chat among five peers', 'Hardest to control, most expensive, least predictable.'],
          ['A long pipeline of ten specialists', 'Each hand-off loses context, and a fixed sequence is better written as a workflow.'],
          ['Two agents debating every decision', 'Valuable occasionally, wasteful as a default.'],
        ],
      ),
      { goDeeper: [AUTOGEN] },
    ),
    piece(
      'The honest test',
      [
        P('Before adding an agent, write down the answers to these. If you cannot, you are adding structure rather than capability.'),
        TABLE(
          ['Question', 'What a good answer sounds like'],
          ['What exactly can this agent do that the first one cannot?', '"It has the finance tools, which the support agent must not have"'],
          ['What does it receive, and what does it return?', 'A named, typed input and output, not "the conversation"'],
          ['What context does it lose, and is that acceptable?', '"It does not need the chat history, only the order id"'],
          ['Who decides it is finished?', 'The orchestrator, on a specific condition'],
          ['What does it cost per run?', 'A number, measured'],
        ),
      ],
      mc(
        'q6',
        'A colleague proposes splitting one working agent into four "because real teams have four roles". What is the sound response?',
        ['Ask what each one could do that the single agent cannot, and what context each would lose, since role names alone are not a technical reason', 'The organisational metaphor is not an engineering argument.'],
        [
          ['Agree, since mirroring human teams is good design', 'Human team structures exist for human reasons, such as working hours and specialised careers.'],
          ['Split into eight for extra robustness', 'More components means more failure modes.'],
          ['Refuse all multi-agent designs on principle', 'There are genuine reasons to split, with specific justifications.'],
        ],
      ),
    ),
  ],
  summary: [
    'A second agent is just another model call with its own prompt, tools and context, so it adds coordination work as well as capability.',
    'The real reasons to split are too many tools, conflicting instructions, and the need to separate contexts.',
    'Every hand-off summarises, and the loss compounds, so long chains of agents lose information.',
    'Prefer one agent when context is shared and tools are few. When splitting, orchestrator and workers is the safest default, and each new agent should have a named input, output and justification.',
  ],
  goDeeper: [ANTHROPIC, AUTOGEN, SURVEY],
})
