import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const TEMPORAL = { label: 'Temporal: durable execution documentation', url: 'https://docs.temporal.io/' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }

export default lesson({
  id: 'wf-triggers-steps',
  title: 'Triggers, steps and actions',
  module: 'agents',
  topic: 'workflow-automation',
  minutes: 7,
  pieces: [
    piece(
      'The anatomy of an automation',
      [
        P('A workflow automation has three parts, and naming them clearly makes every design conversation easier. A **trigger** decides when it runs, **steps** do the work in an order you wrote, and **actions** are the steps with effects on the outside world.'),
        TABLE(
          ['Part', 'Question', 'Examples'],
          ['Trigger', 'When does this run?', 'A new email, a webhook, a schedule, a button'],
          ['Steps', 'What happens, in what order?', 'Classify, extract, look up, decide, draft'],
          ['Actions', 'What changes outside the system?', 'Create a ticket, send a reply, update a record'],
        ),
        FLOW(['Trigger', 'an email arrives'], ['Steps', 'classify, extract, look up'], ['Action', 'create a ticket'], ['Action', 'send a reply']),
        NOTE('Separate the **steps that only compute** from the **actions that change things**. Everything about testing, retrying and approving depends on that line.'),
      ],
      mc(
        'q1',
        'Why is it worth distinguishing steps from actions?',
        ['Computing steps can be re-run freely, while actions change the outside world and need care over retries and approval', 'The line decides where retries are safe and where approval belongs.'],
        [
          ['Actions are always slower', 'Not necessarily, and speed is not the point.'],
          ['Steps cannot use a language model', 'They often do.'],
          ['Actions do not need logging', 'They need it most of all.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Kinds of trigger',
      [
        P('The trigger shapes everything downstream: how quickly you must respond, whether work can arrive in bursts, and whether duplicates are possible.'),
        TABLE(
          ['Trigger', 'Mechanism', 'Watch out for'],
          ['Event / webhook', 'Another system calls you', 'Duplicates, bursts, and verifying the sender'],
          ['Schedule', 'A cron-style timer', 'Overlapping runs if one is slow'],
          ['Polling', 'You check periodically', 'Latency, and re-processing the same item'],
          ['Human', 'A button, a message, a form', 'Expect odd input'],
          ['Queue', 'Work items on a queue', 'Ordering and retries (usually the most robust choice)'],
        ),
        P('A practical pattern: have the trigger do **almost nothing** except put a validated item on a **queue**, and let a worker run the workflow. Then a burst becomes a backlog instead of a failure, and retries are the queue\'s job.'),
      ],
      mc(
        'q2',
        'A webhook fires 500 times in ten seconds during an incident, and your workflow takes 8 seconds per run. What design survives this?',
        ['Accept and validate the webhook quickly, put each item on a queue, and let workers process the backlog at their own pace', 'A queue converts a burst into a backlog instead of a flood of failures.'],
        [
          ['Process each webhook synchronously before responding', 'The sender will time out and probably retry, making it worse.'],
          ['Drop webhooks that arrive while busy', 'That loses real work silently.'],
          ['Increase the timeout and hope', 'It does not address the arrival rate.'],
        ],
      ),
    ),
    piece(
      'Duplicates are normal',
      [
        P('Webhooks and queues are usually **at-least-once**: the same event can arrive twice, because the sender did not see your acknowledgement. So a workflow that creates or sends things must be **idempotent**: derive a key from the event, record it, and skip work you have already done.'),
        CODE('key = f"{event.source}:{event.id}"\nif processed.contains(key):\n    return "duplicate, already handled"\nprocessed.add(key)\nrun_workflow(event)'),
      ],
      predict(
        'q3',
        'The same event id arrives three times, and the workflow sends a customer email. What does this print for the number of emails sent with and without a duplicate check?',
        'arrivals = 3\nprint(1, arrivals)',
        ['1 3', 'With a duplicate check, one email. Without, three, and the customer notices. At-least-once delivery makes this a certainty rather than a risk.'],
        [
          ['3 1', 'The values are reversed: the check is what reduces it to one.'],
          ['1 1', 'Without a check, each arrival runs the workflow.'],
          ['3 3', 'The check prevents the repeats.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Each step: typed in, typed out',
      [
        P('Write every step as a **function with typed input and output**, exactly as you would a worker in the orchestrator pattern. Then steps can be unit tested with fixtures, re-run in isolation, swapped for cheaper implementations, and reasoned about without running the whole workflow.'),
        CODE('def classify(email: Email) -> Category: ...\ndef extract(email: Email) -> OrderRef | None: ...\ndef lookup(ref: OrderRef) -> Order: ...\ndef draft_reply(email: Email, order: Order) -> Draft: ...\ndef send(draft: Draft, approval: Approval) -> SentMessage: ...   # an action'),
        P('Notice `send` requires an `Approval` in its signature. Making the requirement part of the **type** means a step cannot accidentally be called without one.'),
      ],
      mc(
        'q4',
        'Why require an `Approval` value as a parameter of the `send` action?',
        ['The requirement becomes part of the type, so the action cannot be invoked without one and the compiler or validator enforces it', 'Encoding policy in types beats remembering it.'],
        [
          ['It makes sending faster', 'Speed is unchanged.'],
          ['It stops the function from being tested', 'It can still be tested with a test approval.'],
          ['Approvals are required by every provider', 'This is your own design choice.'],
        ],
      ),
    ),
    piece(
      'Where the model belongs',
      [
        P('In a workflow, the model is used **inside steps**, for the things only it can do: understanding language, classifying, extracting, drafting, summarising, judging. The **control flow stays in your code**. Steps that do not need judgement should not call a model at all: a lookup, a calculation, a format conversion are all better as plain code.'),
        TABLE(
          ['Step', 'Model, or code?'],
          ['Classify the email\'s intent', 'Model'],
          ['Extract the order number from prose', 'Model (then validate the format in code)'],
          ['Fetch the order record', 'Code'],
          ['Decide whether the refund is within policy', 'Code, if the policy is rules; model if it is prose'],
          ['Draft the reply', 'Model'],
          ['Send the reply', 'Code, after approval'],
        ),
        NOTE('Each model call costs money and adds variance. A workflow that calls a model for something deterministic is paying for unreliability.'),
      ],
      arrange(
        'q5',
        'Put the steps of an email-to-ticket workflow in order.',
        [
          [0, 'Trigger: a new email arrives and is queued'],
          [0, 'Check for a duplicate event id'],
          [0, 'Classify the intent (model)'],
          [0, 'Extract and validate the order reference'],
          [0, 'Look up the order (code)'],
          [0, 'Draft a reply (model)'],
          [0, 'Queue the draft for approval, then send'],
        ],
        {
          solution: 'Trigger and queue, duplicate check, classify, extract and validate, look up, draft, approve and send',
          correct: 'Yes. The duplicate check comes before any work, the lookup needs the extracted reference, and the only irreversible step is last and gated.',
          wrong: 'Check for duplicates before doing work, extract before looking up, and keep the irreversible send last, behind approval.',
        },
      ),
    ),
    piece(
      'Design for the unhappy path first',
      [
        P('Most automations are written for the case where everything works, and most of their production life is spent elsewhere. Before building, write down what happens when: the trigger fires twice, a step fails, the model returns something unparseable, the external API is down, the input is in another language, or nothing matches. Each answer is either a step or a configured behaviour.'),
        TABLE(
          ['Case', 'Decide in advance'],
          ['Duplicate trigger', 'Idempotency key and skip'],
          ['Transient step failure', 'Retry with backoff, bounded'],
          ['Unparseable model output', 'Validate, retry once, then escalate'],
          ['Dependency down', 'Queue and retry later, or fail the item'],
          ['Nothing matched', 'Route to a human, do not guess'],
          ['Repeated failures', 'Dead-letter queue and an alert'],
        ),
      ],
      mc(
        'q6',
        'A step\'s model output fails validation twice. What is the sensible configured behaviour?',
        ['Stop retrying and route the item to a human, with the input and the failed outputs attached', 'Two failures suggest the input is unusual, and a person can resolve it.'],
        [
          ['Retry indefinitely until it validates', 'That can loop forever and burn budget.'],
          ['Accept the invalid output and continue', 'It would break the following steps or produce a wrong action.'],
          ['Silently drop the item', 'Real work would disappear with no record.'],
        ],
      ),
      { goDeeper: [TEMPORAL, LANGGRAPH] },
    ),
  ],
  summary: [
    'An automation is a trigger, steps that compute, and actions that change the outside world. Keep that line clear.',
    'Prefer a trigger that validates and queues, so bursts become backlogs, and treat duplicate events as normal by using idempotency keys.',
    'Write each step as a typed function, encode requirements such as approval in the types, and use the model only inside steps that need judgement.',
    'Decide the unhappy paths before building: duplicates, transient failures, unparseable output, dependencies down, no match, and repeated failures.',
  ],
  goDeeper: [ANTHROPIC, TEMPORAL, LANGGRAPH],
})
