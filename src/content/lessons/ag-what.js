import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SURVEY = { label: 'Wang et al. 2023: LLM-based Autonomous Agents, a survey (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Wang_2023_LLM_Autonomous_Agents_Survey.pdf' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const REACT = { label: 'Yao et al. 2022: ReAct (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Yao_2022_ReAct.pdf' }

export default lesson({
  id: 'ag-what',
  title: 'What makes something an agent',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 6,
  pieces: [
    piece(
      'From answering to acting',
      [
        P('Everything so far produced **text**. An **agent** produces **actions**. The defining difference is a loop: the model is given **tools** it can call, it decides which to call and with what arguments, your code **runs** the tool and feeds the result back, and the model decides what to do next. It keeps going until the goal is met or a limit stops it.'),
        FLOW(['Goal'], ['Model decides an action'], ['Your code runs the tool'], ['Result goes back to the model'], ['Repeat until done']),
        P('So an agent is not a different kind of model. It is the **same model placed in a loop with tools and a stopping rule**.'),
      ],
      mc(
        'q1',
        'What makes a system an agent rather than a chatbot?',
        ['The model chooses actions, your code executes them, and the results feed back into a loop that continues until the goal is reached or a limit stops it', 'Acting and looping are the defining features.'],
        [
          ['It uses a larger model', 'Model size has nothing to do with it.'],
          ['It has a nicer user interface', 'The interface is irrelevant to the definition.'],
          ['It was fine-tuned', 'A fine-tuned model that only answers questions is not an agent.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, SURVEY] },
    ),
    piece(
      'The four parts',
      [
        P('Almost every agent, however it is built, has these four parts. Recognising them makes any framework easy to read.'),
        TABLE(
          ['Part', 'Job', 'Example'],
          ['The model', 'Decides what to do next', 'An instruction-tuned LLM'],
          ['Tools', 'Let it affect or observe the world', 'Search, read a file, query a database, send an email'],
          ['Memory or state', 'Carries what has happened so far', 'The message history, plus notes or retrieved facts'],
          ['The loop and its limits', 'Keeps it going, and makes it stop', 'Max steps, max cost, a done condition'],
        ),
        NOTE('The loop and its limits are the part beginners leave out, and the part that causes every runaway-cost incident.'),
      ],
      mc(
        'q2',
        'Which part do people most often forget, with the most expensive consequences?',
        ['The loop limits: a maximum number of steps, a cost ceiling and a clear stopping condition', 'Without them an agent can loop indefinitely, calling paid tools each time.'],
        [
          ['The model', 'You cannot forget the model: nothing would decide anything.'],
          ['A nice name for the agent', 'Cosmetic.'],
          ['The user interface', 'Not required for correctness or cost control.'],
        ],
      ),
    ),
    piece(
      'The loop, in a dozen lines',
      [
        P('Stripped of frameworks, an agent is short enough to read in one go. Everything else is production concerns layered on top of this.'),
        CODE('messages = [{"role": "user", "content": goal}]\n\nfor step in range(MAX_STEPS):\n    reply = model(messages, tools=TOOLS)\n    if not reply.tool_calls:\n        return reply.text                  # the agent is done\n    for call in reply.tool_calls:\n        result = run_tool(call.name, call.arguments)\n        messages.append(tool_result(call.id, result))\n\nreturn "Stopped: step limit reached."'),
      ],
      predict(
        'q3',
        'An agent is capped at 8 steps. It calls a tool on steps 1 to 5, then answers without a tool call on step 6. What does this print for the number of model calls used?',
        'max_steps = 8\ntool_steps = 5\nprint(tool_steps + 1)',
        ['6', 'Five steps that called tools, plus the sixth that produced the final answer. The loop exits early, well under its cap of 8.'],
        [
          ['5', 'The final answer is produced by another model call.'],
          ['8', 'The cap is the limit, not the usage. It finished early.'],
          ['12', 'Each step is one model call, not two.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Degrees of autonomy',
      [
        P('"Agent" covers a wide range, and the amount of freedom you grant is a **design choice**, not a property of the technology. More autonomy brings more capability and more ways to go wrong.'),
        TABLE(
          ['Level', 'The model decides', 'Risk'],
          ['Fixed chain', 'Nothing: you wrote the steps', 'Lowest, and least flexible'],
          ['Router', 'Which of a few known paths to take', 'Low'],
          ['Tool-using loop', 'Which tools to call, in what order, how many times', 'Moderate'],
          ['Planner with sub-goals', 'The plan itself, and how to revise it', 'High'],
          ['Multi-agent with delegation', 'Which other agents to involve', 'Highest'],
        ),
        P('The engineering instinct to cultivate: **grant the least autonomy that solves the problem**. The next lesson looks hard at this choice.'),
      ],
      mc(
        'q4',
        'A task has three known, fixed steps in a known order. What should you build?',
        ['A fixed chain of three calls, since nothing needs to be decided at run time', 'Autonomy you do not need only adds cost and failure modes.'],
        [
          ['A multi-agent system with a planner', 'Enormous overhead for a task with no decisions in it.'],
          ['An open-ended tool loop with 50 steps', 'There is nothing for it to explore.'],
          ['Whatever the newest framework recommends', 'The task, not the framework, decides.'],
        ],
      ),
    ),
    piece(
      'What agents are good and bad at',
      [
        P('Agents shine when the number of steps **cannot be known in advance** and the environment gives useful feedback: searching until an answer is found, debugging until tests pass, researching across sources, operating software. They are a poor choice when the task is **deterministic**, when **every** mistake is costly, or when latency must be predictable.'),
        TABLE(
          ['Good fit', 'Poor fit'],
          ['"Find out why this build is failing and fix it"', '"Convert this date to ISO format"'],
          ['"Research these five suppliers and summarise"', '"Charge this customer"'],
          ['"Triage this ticket, looking things up as needed"', '"Reply within 200 ms, every time"'],
        ),
      ],
      mc(
        'q5',
        'Which task is the best fit for an agent?',
        ['"Work out why the nightly job failed, looking at logs and config until you can explain it"', 'The number and kind of steps depend on what it finds, and each tool result guides the next move.'],
        [
          ['"Round this number to two decimal places"', 'Deterministic: one line of code is better.'],
          ['"Transfer £5,000 to this account"', 'A single mistake is unacceptable, so this needs explicit human authorisation, not autonomy.'],
          ['"Return the same answer in under 50 ms"', 'An agent\'s step count, and so its latency, is unpredictable.'],
        ],
      ),
    ),
    piece(
      'The honest picture',
      [
        P('Agents are powerful and genuinely unreliable in ways that compound. If each step is 95% reliable, a ten-step task succeeds about **60%** of the time, because the errors multiply. That single fact drives every practice in this module: fewer steps, verified steps, limits, retries and human checkpoints.'),
      ],
      predict(
        'q6',
        'Each step succeeds independently with probability 0.95. What does this print for the success rate of a 10-step and a 20-step task?',
        'print(round(0.95 ** 10, 3), round(0.95 ** 20, 3))',
        ['0.599 0.358', 'Ten steps succeed 60% of the time, and twenty only 36%. Reliability per step has to be very high, or the number of steps very low.'],
        [
          ['0.95 0.95', 'The per-step rate does not carry over to the whole task: the probabilities multiply.'],
          ['0.5 0.25', 'That halves each time, which is not how 0.95 compounds.'],
          ['0.9 0.8', 'Compounding is multiplicative, not a fixed subtraction.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'An agent is the same model placed in a loop with tools: it chooses an action, your code runs it, the result returns, and it repeats until done or stopped.',
    'The four parts are the model, the tools, the memory or state, and the loop with its limits. The limits are what people forget.',
    'Autonomy is a dial from fixed chain to multi-agent delegation. Grant the least that solves the problem.',
    'Agents suit tasks whose steps cannot be known in advance. Errors compound, so a 95%-reliable step gives only 60% success over ten steps.',
  ],
  goDeeper: [ANTHROPIC, SURVEY, REACT],
})
