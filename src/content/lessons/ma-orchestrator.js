import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents, orchestrator-workers', url: 'https://www.anthropic.com/research/building-effective-agents' }
const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }

export default lesson({
  id: 'ma-orchestrator',
  title: 'Orchestrator and workers',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 7,
  pieces: [
    piece(
      'One holds the goal, the others do narrow jobs',
      [
        P('In the **orchestrator and workers** pattern, one agent owns the **goal and the plan**. It breaks the work into subtasks, hands each to a **worker** with a narrow prompt and a small tool set, collects the results, and decides what to do next. Workers do not talk to each other, and they do not know about the overall goal beyond what they are told.'),
        FLOW(['Orchestrator: plan the subtasks'], ['Workers: each does one narrow job'], ['Orchestrator: collect the results'], ['Replan or finish']),
        P('It is popular because it keeps the system **comprehensible**: there is exactly one place where intent lives, and workers are stateless, testable and replaceable.'),
      ],
      mc(
        'q1',
        'In this pattern, who holds the overall goal?',
        ['The orchestrator alone, which plans the subtasks and decides when the work is finished', 'Centralising intent in one place is the pattern\'s main benefit.'],
        [
          ['Every worker holds a copy of the goal', 'Workers receive a narrow task, not the whole goal.'],
          ['The user holds it, and the agents guess', 'The orchestrator is given the goal explicitly.'],
          ['Nobody: it emerges from the conversation', 'That describes a group chat, not this pattern.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Workers as functions',
      [
        P('The most useful mental model: a worker is a **function with a typed input and a typed output** that happens to be implemented with a model. Write it that way, and the usual engineering tools apply: you can unit test it, cache it, run it in parallel, retry it, and swap it for a cheaper model.'),
        CODE('def summarise_supplier(name: str, documents: list[str]) -> SupplierSummary:\n    """A worker: narrow task, typed in and out, no knowledge of the wider goal."""\n    return call_model(WORKER_PROMPT, name=name, docs=documents,\n                      response_model=SupplierSummary)'),
        NOTE('If a worker needs the whole conversation to do its job, it is not a worker: it is a second orchestrator, and you should question the split.'),
      ],
      mc(
        'q2',
        'Why is a typed input and output the right interface for a worker?',
        ['It makes the worker testable, cacheable, parallelisable and replaceable, and prevents it from depending on the orchestrator\'s whole context', 'A narrow contract is what makes the piece reliable.'],
        [
          ['It makes the model more accurate on its own', 'The gain is in the engineering around it.'],
          ['It removes the need for a prompt', 'The worker still has a prompt.'],
          ['It lets the worker call the orchestrator', 'Workers should not call back up: that creates a cycle.'],
        ],
      ),
    ),
    piece(
      'Parallel workers',
      [
        P('When subtasks are **independent**, run the workers **at the same time**. This is where the pattern earns its keep on latency: five independent five-second workers take five seconds together instead of twenty-five in sequence. Your code, not the model, decides what can run concurrently.'),
        CODE('import asyncio\n\nresults = await asyncio.gather(*[\n    summarise_supplier(name, docs_for(name)) for name in suppliers\n])'),
      ],
      predict(
        'q3',
        'Five workers each take 4 seconds. What does this print for the wall-clock time sequentially and in parallel (ignoring overhead)?',
        'workers, each = 5, 4\nprint(workers * each, each)',
        ['20 4', 'Twenty seconds in sequence, four in parallel. The cost in tokens is the same either way: only the elapsed time changes.'],
        [
          ['20 20', 'Running them at the same time does not take the sum of their times.'],
          ['4 20', 'The values are reversed.'],
          ['5 4', 'Five is the number of workers, not the sequential time.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing a good subtask brief',
      [
        P('The orchestrator\'s output quality **is** the system\'s quality, because a vague brief produces a useless worker result. A good brief states the task, the inputs, the expected output shape, and the constraints, and leaves out everything else.'),
        TABLE(
          ['Vague brief', 'Good brief'],
          ['"Look into supplier A"', '"Return supplier A\'s registered country, its last 3 delivery delays with dates, and whether it holds ISO 9001, as a SupplierSummary. Use only the documents provided."'],
          ['"Check the logs"', '"Find all ERROR lines in service-x between 02:00 and 03:00 on 4 Oct, and return the distinct error messages with counts."'],
        ),
        P('And the orchestrator must handle a worker that **fails or returns nothing**: retry once with a clearer brief, then record the gap and continue, rather than pretending the subtask succeeded.'),
      ],
      mc(
        'q4',
        'A worker returns "I could not find that information". What should the orchestrator do?',
        ['Record the gap, optionally retry once with a clearer or wider brief, and continue, reporting the missing part in the final answer', 'An honest gap is information, and the final answer should say what is missing.'],
        [
          ['Treat the empty result as a confirmed negative fact', 'Not finding something is not the same as it being false.'],
          ['Retry the same brief indefinitely', 'An identical brief will usually produce an identical result.'],
          ['Silently drop that subtask from the final answer', 'Then the answer would look complete when it is not.'],
        ],
      ),
    ),
    piece(
      'Cost, and the cheap-worker trick',
      [
        P('A real advantage of the split: the orchestrator needs **judgement**, and most workers need **diligence**. So use a strong model for the orchestrator and a **small cheap model** for narrow, well-specified workers. On a task with many workers, this is often the single biggest cost saving available.'),
      ],
      predict(
        'q5',
        'An orchestrator run costs $0.03. Eight workers cost $0.02 each on a large model or $0.002 on a small one. What does this print for the two totals?',
        'orch, workers = 0.03, 8\nprint(round(orch + workers * 0.02, 3), round(orch + workers * 0.002, 3))',
        ['0.19 0.046', 'Using a small model for the narrow workers cuts the run from 19 cents to under 5, a saving of about 76%.'],
        [
          ['0.16 0.016', 'The orchestrator\'s own cost is part of both totals.'],
          ['0.19 0.19', 'The worker model choice changes the total substantially.'],
          ['0.03 0.03', 'That is the orchestrator alone, with no workers.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keeping it from sprawling',
      [
        P('Two failure modes to guard against. **Unbounded fan-out**: the orchestrator decides to spawn forty workers, and you pay for forty. Cap the number of subtasks per round, and the number of rounds. **Infinite delegation**: a worker is itself an orchestrator that spawns more workers. Forbid it, or cap the depth, and make the depth visible in your traces.'),
        CODE('subtasks = plan(goal)[:MAX_FANOUT]          # cap the breadth\nif depth >= MAX_DEPTH:\n    raise TooDeep("workers may not delegate further")'),
        NOTE('In your traces, record the run id, the subtask id, the depth and the parent. Without that, debugging a multi-agent run is guesswork.'),
      ],
      mc(
        'q6',
        'Why cap both the fan-out and the delegation depth?',
        ['Without caps, one planning decision can multiply into many paid runs, and nested delegation can grow exponentially', 'Both are cost and latency risks that a single bad plan can trigger.'],
        [
          ['To make the workers more accurate', 'Accuracy comes from the briefs and the tools.'],
          ['Because frameworks require it', 'It is your decision, whatever the framework allows.'],
          ['To prevent workers from sharing context', 'Context separation is a design choice, not what caps are for.'],
        ],
      ),
      { goDeeper: [LANGGRAPH, AGENT_FRAMEWORK] },
    ),
  ],
  summary: [
    'One orchestrator owns the goal and plan, and narrow stateless workers do single jobs and return results.',
    'Treat each worker as a function with typed input and output, so it can be tested, cached, retried, parallelised and swapped.',
    'Run independent workers concurrently to cut latency, and write briefs that state the task, inputs, output shape and constraints.',
    'Use a strong model for the orchestrator and small models for narrow workers, and cap fan-out and delegation depth to stop a single plan from exploding.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, AGENT_FRAMEWORK],
})
