import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents survey (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }

export default lesson({
  id: 'ag-workflows-vs-agents',
  title: 'Workflows versus agents',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 7,
  pieces: [
    piece(
      'Two ways to use a model for multi-step work',
      [
        P('There is a distinction worth being strict about. In a **workflow**, **you** write the steps in code, and the model fills in the parts that need language or judgement. In an **agent**, the **model** decides the steps at run time. Both can solve multi-step problems. They differ in who holds the control flow.'),
        TABLE(
          ['', 'Workflow', 'Agent'],
          ['Who decides the steps', 'You, in code', 'The model, at run time'],
          ['Predictability', 'High: the same path every time', 'Low: a different path per run'],
          ['Cost and latency', 'Known in advance', 'Variable'],
          ['Debugging', 'Straightforward: a fixed path to inspect', 'Harder: every run differs'],
          ['Flexibility', 'Only what you anticipated', 'Can handle the unanticipated'],
        ),
        NOTE('The practical advice from teams who have shipped both: **most problems that look like they need an agent are better served by a workflow**. Reach for an agent when you genuinely cannot write the steps down.'),
      ],
      mc(
        'q1',
        'What is the defining difference between a workflow and an agent?',
        ['Who decides the control flow: your code in a workflow, and the model at run time in an agent', 'Everything else follows from that one difference.'],
        [
          ['Workflows cannot call language models', 'They call them at every step that needs language.'],
          ['Agents are always more accurate', 'They are more flexible and usually less predictable.'],
          ['Workflows cannot use tools', 'They use tools: your code decides which and when.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'The workflow patterns worth knowing',
      [
        P('Before you reach for autonomy, know the shapes that solve most problems. Each is just code with model calls inside it.'),
        TABLE(
          ['Pattern', 'Shape', 'Use when'],
          ['Chaining', 'Step A, then B, then C', 'The task has fixed stages'],
          ['Routing', 'Classify, then take one of several paths', 'Different input types need different handling'],
          ['Parallelisation', 'Run several calls at once, then combine', 'Independent subtasks, or voting'],
          ['Orchestrator and workers', 'One call plans subtasks, code runs them, one call combines', 'The subtasks vary but the shape is fixed'],
          ['Evaluator and optimiser', 'Generate, critique, revise, repeat a fixed number of times', 'Quality improves with revision'],
        ),
      ],
      mc(
        'q2',
        'Incoming emails must be handled differently depending on whether they are a complaint, an order or a question. Which pattern fits?',
        ['Routing: classify the email, then send it down the matching fixed path', 'One decision, then a known path for each type.'],
        [
          ['An open-ended agent loop', 'There is only one decision to make, and you already know all the paths.'],
          ['Parallelisation', 'The paths are alternatives, not independent subtasks to run together.'],
          ['Chaining with no classification', 'A single fixed chain cannot treat the three types differently.'],
        ],
      ),
    ),
    piece(
      'Counting the cost of autonomy',
      [
        P('Autonomy is not free. A workflow with three model calls costs three calls. An agent given the same task may take four steps or forty, and you pay for each, including the growing message history that is resent every time.'),
      ],
      predict(
        'q3',
        'A workflow makes 3 calls at $0.01. An agent takes between 5 and 30 steps at the same price. What does this print for the workflow cost, and the agent\'s best and worst cases?',
        'price = 0.01\nprint(round(3 * price, 2), round(5 * price, 2), round(30 * price, 2))',
        ['0.03 0.05 0.3', 'The workflow costs 3 cents, every time. The agent costs between 5 and 30 cents, and you cannot know which in advance.'],
        [
          ['0.03 0.03 0.03', 'The agent\'s cost varies with the number of steps it chooses to take.'],
          ['0.3 0.05 0.03', 'The values are in the wrong order.'],
          ['3.0 5.0 30.0', 'Those are the step counts, not the costs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When an agent is genuinely the right answer',
      [
        P('Three conditions, all of which should hold:'),
        TABLE(
          ['Condition', 'Why it matters'],
          ['You cannot write down the steps in advance', 'Otherwise a workflow is strictly better'],
          ['The environment gives useful feedback', 'The agent needs tool results to steer by, such as a test failure or a search result'],
          ['A mistake is recoverable', 'Because it will make some'],
        ),
        P('Classic examples that meet all three: fixing a failing build, open-ended research, operating a piece of software to achieve a described outcome. Examples that do not: processing an invoice, sending a templated email, converting data between formats.'),
      ],
      mc(
        'q4',
        'Which of these tasks meets all three conditions for an agent?',
        ['"The tests are failing. Find the cause and fix it."', 'The steps depend on what is broken, test output is excellent feedback, and a wrong edit can be reverted.'],
        [
          ['"Extract the total from each of these 10,000 invoices."', 'The steps are known and identical: that is a workflow with a model call inside.'],
          ['"Pay this supplier invoice."', 'A mistake moves real money and is hard to undo.'],
          ['"Reformat this CSV into JSON."', 'Deterministic, and better done in code.'],
        ],
      ),
    ),
    piece(
      'The hybrid, which is what most good systems are',
      [
        P('In practice the answer is rarely one or the other. The strongest systems are **workflows with a bounded agent inside one step**. The overall shape is fixed, auditable and cheap, and the one genuinely open-ended part gets autonomy, inside a step budget.'),
        FLOW(['Classify the ticket', 'workflow'], ['Fetch the account record', 'workflow'], ['Investigate, up to 6 steps', 'agent'], ['Draft the reply', 'workflow'], ['Human approves', 'workflow']),
        CODE('def handle_ticket(ticket):\n    kind = classify(ticket)                  # fixed\n    account = crm.get(ticket.customer_id)    # fixed\n    findings = investigate_agent(ticket, account, max_steps=6)   # bounded agent\n    draft = write_reply(ticket, findings)    # fixed\n    return queue_for_approval(draft)         # fixed'),
      ],
      mc(
        'q5',
        'Why is "a workflow with a bounded agent in one step" usually a better design than a fully autonomous agent?',
        ['The predictable parts stay cheap, testable and auditable, and autonomy is confined to the one step that needs it, with a step budget', 'You pay for flexibility only where it buys something.'],
        [
          ['It makes the model smarter', 'The model is unchanged.'],
          ['It removes the need for any limits', 'The bounded step still needs its budget.'],
          ['Fully autonomous agents cannot use tools', 'They can. The issue is predictability and cost.'],
        ],
      ),
      { goDeeper: [LANGGRAPH] },
    ),
    piece(
      'Choosing, in practice',
      [
        P('A short decision procedure you can apply to any request:'),
        TABLE(
          ['Question', 'If yes'],
          ['Can I write the steps down?', 'Build a workflow'],
          ['Is it the same few paths every time?', 'Build a router'],
          ['Do the steps depend on what earlier steps find?', 'An agent, bounded, for that part'],
          ['Would a mistake be expensive or irreversible?', 'Add a human approval step'],
          ['Is latency or cost tightly constrained?', 'Prefer a workflow'],
        ),
        NOTE('Write down the answers in your design notes. "We chose an agent because we could not enumerate the steps" is a decision you can defend and revisit. "We chose an agent because agents are exciting" is not.'),
      ],
      mc(
        'q6',
        'A colleague proposes rebuilding a reliable three-step workflow as an autonomous agent "to be more modern". What is the sound response?',
        ['Keep the workflow: the steps are known, so autonomy would add cost, latency variance and failure modes for no gain', 'Autonomy must earn its place.'],
        [
          ['Rebuild it, since agents are the future', 'Being newer is not a benefit for a task with fixed steps.'],
          ['Rebuild it as a multi-agent system for extra robustness', 'More components means more ways to fail, not fewer.'],
          ['Delete the feature', 'It works and is useful.'],
        ],
      ),
    ),
  ],
  summary: [
    'In a workflow you write the steps; in an agent the model decides them at run time. That single difference drives predictability, cost and debuggability.',
    'Know the workflow patterns first: chaining, routing, parallelisation, orchestrator and workers, evaluator and optimiser.',
    'Use an agent only when you cannot write the steps down, the environment gives useful feedback, and mistakes are recoverable.',
    'The best real systems are usually workflows with one bounded agent step inside, plus human approval where mistakes would be costly.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, SURVEY],
})
