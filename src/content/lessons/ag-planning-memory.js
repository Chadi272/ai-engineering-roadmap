import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents survey, planning and memory (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }
const LANGGRAPH = { label: 'LangGraph: state and persistence (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'ag-planning-memory',
  title: 'Planning and memory',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 7,
  pieces: [
    piece(
      'Why a plan helps',
      [
        P('A plain ReAct loop is **greedy**: it picks the next action that looks best right now. For a long task that works until it wanders, repeats itself, or forgets part of the goal. **Planning** means writing the intended steps down **first**, then executing against that list, which gives the agent something to check its progress against.'),
        TABLE(
          ['Style', 'How it works', 'Suits'],
          ['Greedy (plain ReAct)', 'Decide the next action each step', 'Short tasks, 3 to 8 steps'],
          ['Plan then execute', 'Write the full plan, then work through it', 'Longer tasks with clear structure'],
          ['Plan, execute, replan', 'Revise the plan when reality disagrees with it', 'Long tasks in an uncertain environment'],
          ['Decomposition', 'Split the goal into sub-goals, solve each', 'Tasks with separable parts'],
        ),
      ],
      mc(
        'q1',
        'What problem does explicit planning solve in a long agent task?',
        ['A greedy loop can wander, repeat work or lose part of the goal, and a written plan gives it something concrete to track progress against', 'The plan is a memory of intent.'],
        [
          ['It makes each tool call faster', 'Tool speed is unchanged.'],
          ['It removes the need for tools', 'The plan still has to be executed with tools.'],
          ['It guarantees the task will succeed', 'It improves structure, not certainty.'],
        ],
      ),
      { goDeeper: [SURVEY, ANTHROPIC] },
    ),
    piece(
      'A plan is just state you maintain',
      [
        P('Do not imagine anything exotic. A plan is a **list in your state object** with a status per item. Your code shows it to the model on every step, and the model updates it. Keeping it in **your** state, rather than only in the conversation, means it cannot drift out of the context window or be forgotten.'),
        CODE('state = {\n  "goal": "Find why order 8821 was not delivered and draft a reply",\n  "plan": [\n    {"step": "Look up order 8821", "status": "done", "note": "shipped 3 Oct"},\n    {"step": "Check the courier tracking", "status": "in_progress"},\n    {"step": "Check the customer address on file", "status": "todo"},\n    {"step": "Draft the reply", "status": "todo"},\n  ],\n}'),
      ],
      predict(
        'q2',
        'What does this print for the number of remaining steps and the progress as a percentage?',
        'plan = [\n    {"status": "done"},\n    {"status": "done"},\n    {"status": "in_progress"},\n    {"status": "todo"},\n    {"status": "todo"},\n]\ndone = sum(1 for s in plan if s["status"] == "done")\nprint(len(plan) - done, round(done / len(plan) * 100))',
        ['3 40', 'Two of five steps are done, so three remain and progress is 40%. A number like this is also what you show a user who is waiting.'],
        [
          ['2 40', 'Three steps are not yet done: one in progress and two to do.'],
          ['3 60', 'Two of five is 40%, not 60%.'],
          ['5 100', 'Only two steps are complete.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Four kinds of memory',
      [
        P('"Memory" is used loosely, so separate the four things it can mean. Each has a different implementation and a different cost.'),
        TABLE(
          ['Kind', 'Holds', 'Implementation'],
          ['Working memory', 'This run: the message history and tool results', 'The messages list, which is resent each step'],
          ['Scratchpad / state', 'The plan, findings, decisions so far', 'A state object your code maintains'],
          ['Long-term memory', 'Facts worth keeping across runs or sessions', 'A database or vector store, retrieved when relevant'],
          ['Procedural memory', 'How to do a task well', 'Prompts, examples and tools you (or a tuning process) improve'],
        ),
        NOTE('Most "my agent forgot" problems are a **working memory** problem: the relevant message fell out of the context, or was never written down in the state at all.'),
      ],
      mc(
        'q3',
        'An agent found a key fact on step 2, and by step 15 it is acting as though it never knew it. What is the most likely cause, and the fix?',
        ['The fact only existed in the message history and has been trimmed or lost in the noise, so write important findings into the state object and include them in every prompt', 'Durable facts belong in state you control, not only in the chat log.'],
        [
          ['The model has a bug and should be replaced', 'This is a context management problem, not a model defect.'],
          ['Long-term memory across sessions is missing', 'The fact was found in this run, so working memory is the issue.'],
          ['The tool returned the wrong answer', 'It returned the right answer, which then got lost.'],
        ],
      ),
    ),
    piece(
      'Managing the context budget',
      [
        P('Working memory grows every step, so a long run needs active management. In rough order of preference:'),
        TABLE(
          ['Technique', 'What it does'],
          ['Small tool results', 'Prevents the problem rather than curing it'],
          ['Summarise older turns', 'Replace the first N steps with a short digest of findings'],
          ['Keep the plan and findings in state', 'The important things are never at risk of being trimmed'],
          ['Drop raw results once used', 'Keep the conclusion, discard the 2,000-line log it came from'],
          ['Retrieve on demand', 'Store large outputs externally, and fetch only what is needed'],
        ),
        CODE('# a simple policy\nif tokens(messages) > BUDGET:\n    digest = summarise(messages[1:-6])      # keep the goal and the recent turns\n    messages = [messages[0], digest, *messages[-6:]]'),
      ],
      predict(
        'q4',
        'The history is 18,000 tokens. Summarising the middle replaces 14,000 tokens with a 900-token digest. What does this print for the new size and the percentage saved?',
        'total, replaced, digest = 18_000, 14_000, 900\nnew = total - replaced + digest\nprint(new, round((total - new) / total * 100, 1))',
        ['4900 72.8', 'The history drops to 4,900 tokens, a saving of nearly 73% on every remaining step, at the cost of some detail.'],
        [
          ['14900 17.2', 'The replaced tokens are removed, and the digest is added.'],
          ['900 95.0', 'The goal and the recent turns are kept as well as the digest.'],
          ['4900 27.2', 'The saving is 13,100 of 18,000, which is 72.8%.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Long-term memory, and its risks',
      [
        P('Memory **across** runs is what makes an assistant feel personal: remembering that a user prefers short answers, or that a customer already had this problem last month. Implement it as **retrieval**: write candidate facts to a store, and retrieve the relevant ones into the prompt at the start of a run.'),
        P('The risks are real. A **wrong** fact, once written, keeps being retrieved and keeps causing wrong behaviour. Personal data in memory carries obligations. And memory written from untrusted text is an **injection** route into every future run.'),
        FLOW(['End of run'], ['Decide what is worth keeping'], ['Write it with a source and a date'], ['Start of next run'], ['Retrieve what is relevant']),
        TABLE(
          ['Guard', 'Why'],
          ['Store the source and timestamp with every fact', 'So wrong entries can be traced and expired'],
          ['Write sparingly, and prefer confirmed facts', 'A noisy memory is worse than none'],
          ['Let users see and delete what is remembered', 'Trust, and data protection obligations'],
          ['Never store instructions, only facts', 'Otherwise a web page can write itself a permanent instruction'],
        ),
      ],
      mc(
        'q5',
        'Why should long-term memory store facts rather than instructions?',
        ['An instruction written into memory from untrusted content would be replayed into every future run, which is a persistent prompt injection', 'Memory should be data the agent reads, not orders it obeys.'],
        [
          ['Instructions take more storage space', 'Size is not the concern.'],
          ['Facts are always correct', 'They are not, which is why they carry a source and a date.'],
          ['Models cannot read instructions from memory', 'They can, which is exactly the danger.'],
        ],
      ),
      { goDeeper: [LANGGRAPH] },
    ),
    piece(
      'Start simple',
      [
        P('A final word of proportion. Most agents need **working memory and a small state object**, and nothing more. Add a plan when runs exceed a handful of steps. Add long-term memory only when you can name the facts worth keeping and who may see them. Elaborate memory architectures built before the need is understood tend to add failure modes without adding capability.'),
      ],
      mc(
        'q6',
        'You are building your first agent: a six-step ticket triage task within one session. What memory do you need?',
        ['The message history plus a small state object holding the plan and findings', 'Working memory and state cover a short single-session task.'],
        [
          ['A vector database of long-term memories, from the start', 'Nothing yet needs to persist across sessions.'],
          ['Four separate memory stores for completeness', 'Unused machinery adds failure modes, not capability.'],
          ['No state at all, since the history holds everything', 'The history can be trimmed, so important findings belong in state.'],
        ],
      ),
    ),
  ],
  summary: [
    'Planning turns a greedy loop into one that can track progress. A plan is a list with statuses, kept in your state object and shown to the model each step.',
    'Separate the four memories: working (the history), scratchpad or state, long-term (retrieved across runs) and procedural (prompts and tools).',
    'Most "it forgot" problems are context problems: write important findings into state, keep tool results small, and summarise older turns when the budget is tight.',
    'Long-term memory should hold dated, sourced facts rather than instructions, be visible to users, and be added only when you can name what is worth keeping.',
  ],
  goDeeper: [SURVEY, LANGGRAPH, ANTHROPIC],
})
