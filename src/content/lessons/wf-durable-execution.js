import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const TEMPORAL = { label: 'Temporal: durable execution documentation', url: 'https://docs.temporal.io/' }
const LANGGRAPH = { label: 'LangGraph: persistence (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'wf-durable-execution',
  title: 'Durable execution and retries',
  module: 'agents',
  topic: 'workflow-automation',
  minutes: 8,
  pieces: [
    piece(
      'Why a long workflow needs more than a function',
      [
        P('An AI workflow is **long-running** by nature: model calls take seconds, external APIs are slow, and a human approval may take days. Meanwhile your process will be restarted by a deployment, a crash, a scaling event or a machine failure. A workflow that exists only as a running function loses everything when that happens.'),
        P('**Durable execution** means the workflow\'s **progress is persisted** as it goes, so it can continue after an interruption rather than restarting. It is the difference between an automation that works in a demo and one that survives a Tuesday.'),
        TABLE(
          ['Interruption', 'Without durability', 'With durability'],
          ['A deployment restarts the service', 'In-flight work is lost', 'Work resumes from the last step'],
          ['A step crashes', 'The whole run restarts', 'Only that step is retried'],
          ['A human takes two days to approve', 'A process must be held open', 'Nothing is held; it resumes on the decision'],
          ['An external API is down for an hour', 'The run fails', 'The step retries later'],
        ),
      ],
      mc(
        'q1',
        'What does durable execution actually provide?',
        ['The workflow\'s progress is persisted step by step, so an interrupted run can continue instead of starting again', 'Persistence of progress is the core idea.'],
        [
          ['Faster model calls', 'Speed is unaffected.'],
          ['A guarantee that steps never fail', 'Steps still fail: the run survives them.'],
          ['Automatic correctness of the model output', 'It says nothing about output quality.'],
        ],
      ),
      { goDeeper: [TEMPORAL] },
    ),
    piece(
      'Persist progress, not just the input',
      [
        P('The unit of durability is the **step result**. After each step, record its output in durable storage keyed by the run and the step. On resume, completed steps are **not re-run**: their recorded results are reused. That is what makes resumption both correct and cheap, because expensive model calls are not repeated.'),
        CODE('def step(run_id: str, name: str, fn):\n    if (cached := store.get(run_id, name)) is not None:\n        return cached                   # already done: do not re-run\n    result = fn()\n    store.put(run_id, name, result)     # record before moving on\n    return result\n\nfacts  = step(run_id, "extract",  lambda: extract(email))\norder  = step(run_id, "lookup",   lambda: db.get_order(facts.order_id))\ndraft  = step(run_id, "draft",    lambda: write_reply(email, order))'),
      ],
      predict(
        'q2',
        'A 6-step workflow costs $0.04 per model step and crashes at step 5. What does this print for the cost of restarting from scratch versus resuming?',
        'per_step, total_steps, crashed_at = 0.04, 6, 5\nprint(round(total_steps * per_step, 2), round((total_steps - crashed_at + 1) * per_step, 2))',
        ['0.24 0.08', 'A restart pays for all six steps again, while resuming repeats only steps 5 and 6. At scale, that difference is the entire argument for recording step results.'],
        [
          ['0.24 0.24', 'Resuming reuses the recorded results of the first four steps.'],
          ['0.2 0.04', 'The full run is six steps at four cents.'],
          ['6.0 2.0', 'Those are step counts, not costs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Determinism, and where to put the model call',
      [
        P('A durable workflow replays its history to rebuild state, so the **orchestration code must be deterministic**: no random numbers, no current time, no direct network calls in the workflow body. Everything non-deterministic (including every model call) belongs in a **step** (often called an activity), whose result is recorded.'),
        TABLE(
          ['Keep in the workflow body', 'Put inside a step'],
          ['The order of steps', 'Model calls'],
          ['Conditional branches on recorded results', 'HTTP requests and database queries'],
          ['Loops over a known list', 'Reading the clock, or generating a UUID'],
          ['Timers requested through the engine', 'Anything that can fail or vary'],
        ),
        NOTE('This is the rule people break first: calling a model directly in the workflow body. On replay it would be called again, producing a different answer and a different path.'),
      ],
      mc(
        'q3',
        'Why must a model call live inside a recorded step rather than in the workflow body?',
        ['Its output varies, so on replay the workflow would take a different path, and the recorded result is what makes replay deterministic', 'Non-determinism must be captured once and then reused.'],
        [
          ['Model calls are too slow for workflow bodies', 'Speed is not the reason.'],
          ['The workflow body cannot make network requests at all for security reasons', 'The reason is determinism, not security.'],
          ['Because steps are cheaper than workflow code', 'Cost is the same: correctness differs.'],
        ],
      ),
    ),
    piece(
      'Retry each step on its own terms',
      [
        P('With steps as the unit, retries become per-step policy: how many attempts, with what backoff, and which errors are worth retrying. Different steps deserve very different policies, and applying one blanket rule is how you either give up too soon or hammer a dependency.'),
        TABLE(
          ['Step', 'Policy'],
          ['A read from an internal service', 'Retry 3 times, fast backoff'],
          ['A model call', 'Retry 2 times; do not retry a validation failure'],
          ['A rate-limited third-party API', 'Retry with long backoff, respecting Retry-After'],
          ['A payment', 'Retry only with an idempotency key, and few attempts'],
          ['A permission error', 'Never retry: escalate'],
        ),
      ],
      predict(
        'q4',
        'A step retries up to 4 times with a base of 1 second and exponential backoff. What does this print for the waits and their total (ignoring jitter)?',
        'waits = [1 * 2 ** i for i in range(3)]\nprint(waits, sum(waits))',
        ['[1, 2, 4] 7', 'Three waits between four attempts, totalling seven seconds. Worth knowing, because a generous retry policy inside a user-facing workflow becomes a long silent delay.'],
        [
          ['[1, 2, 3] 6', 'The waits double rather than increasing by one.'],
          ['[1, 1, 1] 3', 'That is a fixed delay, not exponential backoff.'],
          ['[2, 4, 8] 14', 'The first wait is the base of 1 second.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Timeouts, cancellation and compensation',
      [
        P('Three more mechanisms a durable engine gives you, each solving a real problem. **Timeouts** per step, so a hung dependency does not stall a run forever. **Cancellation**, so a run that is no longer wanted (the customer replied, the order was withdrawn) stops cleanly. And **compensation**: when a later step fails after an earlier one already acted, run an explicit undo for the earlier action, since you cannot roll back an email or a payment with a database transaction.'),
        FLOW(['Step 1: reserve stock', 'succeeded'], ['Step 2: take payment', 'failed'], ['Compensate step 1', 'release the stock'], ['Report the failure']),
        CODE('try:\n    reservation = step(run_id, "reserve", lambda: stock.reserve(items))\n    payment     = step(run_id, "pay",     lambda: payments.take(total, key=run_id))\nexcept PaymentFailed:\n    step(run_id, "release", lambda: stock.release(reservation))   # compensation\n    raise'),
      ],
      mc(
        'q5',
        'Payment fails after stock has already been reserved. What does compensation mean here?',
        ['Running an explicit undo for the completed step, releasing the reserved stock, because a database rollback cannot undo an external effect', 'Compensation is the deliberate inverse action.'],
        [
          ['Retrying the payment until it succeeds', 'It may never succeed, and the stock stays reserved meanwhile.'],
          ['Ignoring the reservation, since the run failed', 'The stock would stay reserved and unavailable to others.'],
          ['Rolling back the database transaction', 'The reservation is in another system, beyond your transaction.'],
        ],
      ),
    ),
    piece(
      'Build it, or use an engine',
      [
        P('For a short workflow, the pattern in this lesson (a step function with a durable store, keyed by run and step) is perhaps fifty lines and entirely adequate. Once you need timers, cancellation, long human waits, visibility into thousands of in-flight runs and reliable retries, a **durable execution engine** such as Temporal, or a state-graph framework with a checkpointer, earns its keep. The decision is the same as with agent frameworks: adopt it for a limitation you have actually hit.'),
        TABLE(
          ['Need', 'Approach'],
          ['A few steps, short runs, one service', 'Your own step store, about fifty lines'],
          ['Human approvals spanning days', 'Durable engine or checkpointed state graph'],
          ['Thousands of concurrent long runs with visibility', 'Durable engine'],
          ['Timers, schedules and cancellation as first-class', 'Durable engine'],
          ['Just an agent loop with a step cap', 'Neither: a loop and a state object'],
        ),
        NOTE('Whatever you choose, the invariants are the same: one run id, step results recorded before moving on, non-determinism confined to steps, per-step retries, and compensation for external effects.'),
      ],
      mc(
        'q6',
        'When is adopting a durable execution engine clearly justified?',
        ['When you need long human waits, timers, cancellation and visibility across many concurrent long-running workflows', 'Those are precisely the problems such engines solve well.'],
        [
          ['Always, for any workflow with a model call', 'A short workflow does not need the machinery.'],
          ['Never: durability can always be hand-rolled adequately', 'Hand-rolling timers, visibility and cancellation reliably is a large project.'],
          ['Only when the workflow has no external effects', 'External effects are a reason to want durability, not to avoid it.'],
        ],
      ),
      { goDeeper: [TEMPORAL, LANGGRAPH, ANTHROPIC] },
    ),
  ],
  summary: [
    'Durable execution persists progress step by step, so an interrupted run resumes instead of restarting, which matters because deployments, crashes and day-long approvals are normal.',
    'Record each step result keyed by run and step, and reuse it on resume so expensive model calls are not repeated.',
    'Keep the orchestration deterministic and confine model calls, network calls, clocks and randomness to recorded steps, with per-step retry policies.',
    'Use timeouts, cancellation and explicit compensation for external effects, and adopt a durable engine when you need long waits, timers and visibility at scale.',
  ],
  goDeeper: [TEMPORAL, LANGGRAPH, ANTHROPIC],
})
