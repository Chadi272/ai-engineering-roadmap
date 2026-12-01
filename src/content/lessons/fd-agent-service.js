import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'fd-agent-service',
  title: 'Foundry Agent Service',
  module: 'cloud',
  topic: 'foundry',
  minutes: 7,
  pieces: [
    piece(
      'The loop, hosted on Azure',
      [
        P('**Foundry Agent Service** runs the agent loop for you, as the Bedrock agents lesson described for AWS. You define an agent with **instructions**, a **model**, a set of **tools**, and it manages the **threads** (conversations), the loop and the tool invocation. Your code creates a thread, adds a message and runs the agent.'),
        FLOW(['Create an agent', 'instructions, model, tools'], ['Create a thread', 'a conversation'], ['Add a message'], ['Run the agent'], ['It loops, calling tools, until it answers']),
        CODE('# conceptual shape\nagent  = client.create_agent(model=MODEL, instructions=INSTRUCTIONS, tools=TOOLS)\nthread = client.create_thread()\nclient.create_message(thread.id, role="user", content=question)\nrun    = client.create_run(thread.id, agent.id)   # the service runs the loop'),
        NOTE('SDK shapes and names change here faster than almost anywhere else in this course. Learn the concepts (agent, thread, run, tools) and check the current documentation for the exact calls.'),
      ],
      mc(
        'q1',
        'What are the three things the service manages for you?',
        ['The conversation threads, the loop itself, and invoking the tools the model chooses', 'That is the hosted part: state, iteration and dispatch.'],
        [
          ['The prompts, the policy and the evaluation', 'Those remain yours.'],
          ['The business logic of your application', 'You still write that.'],
          ['Your access control decisions', 'You configure those.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Threads: conversation state, managed',
      [
        P('A **thread** holds the message history, so your application does not have to resend it. That is convenient and has two consequences worth planning for. First, the history still **costs tokens** on every run, because it is still sent to the model: managed state is not free state. Second, the thread is **data you now store on the platform**, which brings retention, residency and deletion into scope.'),
        TABLE(
          ['Managed threads give you', 'And require you to decide'],
          ['No history management in your code', 'A retention policy: how long threads live'],
          ['Consistent conversation state', 'Deletion on a user\'s request'],
          ['Easy multi-turn applications', 'Whether sensitive content should be stored there at all'],
        ),
      ],
      mc(
        'q2',
        'Managed threads mean your code does not resend the history. Does that reduce token cost?',
        ['No: the history is still sent to the model on each run, so the cost is the same. What you save is code, not tokens', 'Managed state is a convenience, not a discount.'],
        [
          ['Yes, because the platform caches it for free', 'Any caching discount would be a separate priced feature.'],
          ['Yes, because only the last message is used', 'The model needs the history to continue a conversation.'],
          ['No, because threads are not used by the model', 'They are exactly what the model reads.'],
        ],
      ),
    ),
    piece(
      'Tools: platform tools and your own',
      [
        P('An agent\'s tools come from two places. **Platform tools** are provided by the service, such as retrieval over files you upload, code execution in a sandbox, or connections to other Azure services. **Your tools** are functions you implement, which the service asks you to run when the model chooses them.'),
        TABLE(
          ['Tool source', 'Who runs it', 'Watch out for'],
          ['Platform retrieval over uploaded files', 'The service', 'You control chunking and access less than with your own pipeline'],
          ['Platform code execution', 'The service, in a sandbox', 'Cost, and what the sandbox may reach'],
          ['Connections to other services', 'The service', 'Which identity it uses, and its permissions'],
          ['Your own function tools', 'Your code', 'Validation, limits, identity from the session'],
        ),
        NOTE('Platform retrieval is excellent for a prototype. For production RAG with permission filtering and query rewriting, the earlier lessons apply: own the retrieval step and expose it as your own tool.'),
      ],
      mc(
        'q3',
        'You need permission-filtered retrieval with query rewriting in an agent. What is the better design?',
        ['Implement retrieval yourself, with filtering and rewriting, and expose it to the agent as your own tool', 'Owning the step is what gives you the control those requirements need.'],
        [
          ['Use the platform file retrieval and add an instruction about permissions', 'An instruction is not access control.'],
          ['Upload one file per user', 'Unmanageable, and it does not solve rewriting.'],
          ['Disable retrieval and rely on the model\'s knowledge', 'It does not have your documents.'],
        ],
      ),
    ),
    piece(
      'Runs, and watching them',
      [
        P('A **run** is one execution of the agent against a thread. It moves through states (queued, in progress, requires action, completed, failed, expired), and the "requires action" state is where **your tool is called**: the service pauses and waits for you to submit the result. Your code is therefore still in the loop, which is also where you enforce validation and approval.'),
        FLOW(['Run created'], ['In progress'], ['Requires action', 'your tool output needed'], ['You submit the result'], ['Completed, or failed']),
        CODE('while run.status in ("queued", "in_progress", "requires_action"):\n    if run.status == "requires_action":\n        outputs = [dispatch(call) for call in run.required_tool_calls]   # validate here\n        run = client.submit_tool_outputs(run.id, outputs)\n    else:\n        run = client.get_run(run.id)'),
      ],
      mc(
        'q4',
        'The "requires action" state is important for safety because',
        ['it is your code that supplies the tool result, so validation, authorisation and approval gates still live with you', 'The hosted loop still passes through your dispatch.'],
        [
          ['it means the run has failed', 'It is a normal state awaiting your tool output.'],
          ['the service executes your tools for you', 'For your own function tools, you execute them.'],
          ['it disables content filtering', 'Filtering is unaffected.'],
        ],
      ),
    ),
    piece(
      'What the service does not decide for you',
      [
        P('A hosted loop removes infrastructure work and **none** of the engineering judgement from the agents module. Everything in that module still applies, and the limits in particular are still yours to impose, because the service will not know what your budget is.'),
        TABLE(
          ['Still your responsibility', 'From which lesson'],
          ['Tool design so the worst call is survivable', 'Guardrails and failure modes'],
          ['Step, cost and time limits, and repeat detection', 'The ReAct loop and guardrails'],
          ['Treating tool results as untrusted data', 'Prompt injection'],
          ['Approval before irreversible actions', 'Human-in-the-loop'],
          ['Identity from the session, not from arguments', 'Tool schemas and MCP security'],
          ['Evaluation and tracing', 'RAG evaluation and observability'],
        ),
      ],
      mc(
        'q5',
        'Which of these does a hosted agent service NOT give you automatically?',
        ['A cost ceiling appropriate to your business, with a partial answer when it is reached', 'Only you know what your budget and fallback should be.'],
        [
          ['Conversation state management', 'Threads provide that.'],
          ['Running the loop', 'The service runs it.'],
          ['Invoking platform tools', 'It invokes those.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'The cost of a hosted run',
      [
        P('Billing is for the **tokens the loop consumes**, plus any platform tools used, plus whatever your own tools cost to run. The resent-history arithmetic from the agents module is unchanged, and it is the main reason a hosted agent can cost more than people expect.'),
      ],
      predict(
        'q6',
        'A run takes 6 steps, starting at 2,000 input tokens and adding 700 per step, at $3 per million input. What does this print for the total input tokens and their cost?',
        'total = sum(2000 + 700 * i for i in range(6))\nprint(total, round(total * 3 / 1_000_000, 5))',
        ['22500 0.0675', 'Over 22,000 input tokens for a six-step run, because every step resends the accumulated thread. Keeping tool results small is as important on a hosted loop as on your own.'],
        [
          ['12000 0.036', 'That charges the starting size each step and ignores the growth.'],
          ['10500 0.0315', 'That counts only the added tokens.'],
          ['4200 0.0126', 'Each step bills the whole accumulated history.'],
        ],
        { py: true },
      ),
      { goDeeper: [AGENT_FRAMEWORK] },
    ),
  ],
  summary: [
    'Foundry Agent Service hosts the agent loop: you define an agent (instructions, model, tools), create a thread, add a message and run it, and the service manages state, iteration and tool invocation.',
    'Managed threads save code, not tokens, and they store conversation data on the platform, which brings retention and deletion into scope.',
    'Tools come from the platform (retrieval, code execution, connections) or from you; own retrieval yourself when you need permission filtering or query rewriting.',
    'The "requires action" state is where your code validates and dispatches, and limits, injection handling, approvals, identity and evaluation all remain your responsibility.',
  ],
  goDeeper: [FOUNDRY, AGENT_FRAMEWORK, ANTHROPIC],
})
