import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const PYDANTIC = { label: 'Pydantic documentation', url: 'https://docs.pydantic.dev/latest/' }
const TEMPORAL = { label: 'Temporal: durable execution documentation', url: 'https://docs.temporal.io/' }

export default lesson({
  id: 'tc-errors',
  title: 'Errors, retries and validation',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 7,
  pieces: [
    piece(
      'Three kinds of failure, three responses',
      [
        P('Tool failures are not all alike, and treating them alike is why agents get stuck. Classify every failure, because the right response differs completely.'),
        TABLE(
          ['Kind', 'Example', 'Right response'],
          ['Model error', 'Invalid arguments, unknown tool, wrong id', 'Return a readable error so the model can correct itself'],
          ['Transient system error', 'Timeout, HTTP 503, connection reset', 'Your code retries with backoff, invisibly to the model'],
          ['Permanent system error', 'HTTP 403, record genuinely absent, quota exhausted', 'Do not retry: tell the model, or fail the run'],
        ),
        NOTE('The common mistake is letting the **model** retry a transient network failure. It will, several times, paying for a model call each time, when your code could have retried in milliseconds.'),
      ],
      mc(
        'q1',
        'A tool call fails with an HTTP 503 from an upstream service. Who should retry?',
        ['Your code, with a short backoff, without involving the model', 'A transient infrastructure failure is not a decision the model needs to make.'],
        [
          ['The model, by calling the tool again', 'Each attempt costs a model call and adds noise to the history.'],
          ['Nobody: fail the run immediately', 'A 503 is usually transient and worth a retry.'],
          ['The user, by resubmitting their request', 'The system should handle it.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Validate before you act',
      [
        P('Arguments arrive as generated text, so **validate them first, every time**. Parse into a typed model, check ranges and enumerated values, and check that referenced things actually exist. A validation failure is a **model error**: return the specific problem, and the model usually fixes it on the next step.'),
        CODE('try:\n    args = CreateTicket.model_validate(call.arguments)\nexcept ValidationError as e:\n    return error(f"Invalid arguments for create_ticket: {e.errors()}")'),
      ],
      snippet(
        'q2',
        'Using Pydantic, write the call that validates the dictionary `call.arguments` against the model class `CreateTicket`.',
        {
          placeholder: 'CreateTicket. ...',
          accept: ['CreateTicket.model_validate(call.arguments)', 'CreateTicket(**call.arguments)'],
          hint: 'Pydantic v2 validates a dictionary with model_validate.',
          near: [[/^CreateTicket\.validate\(call\.arguments\)$/, 'In Pydantic v2 the method is `model_validate`.']],
          correct: 'Yes. A failure raises ValidationError, whose message you pass back to the model as a readable error.',
          wrong: 'Not quite. Use CreateTicket.model_validate(call.arguments).',
        },
      ),
    ),
    piece(
      'Error messages the model can act on',
      [
        P('An error reaching the model is a **prompt**: it will act on whatever it says. So write it as an instruction for the next step. State what was wrong, and what to do instead.'),
        TABLE(
          ['Poor error', 'Actionable error'],
          ['"Error"', '"priority must be one of: low, normal, high (got: urgent)"'],
          ['A 40-line stack trace', '"No ticket T-999. Use search_tickets to find the id."'],
          ['"Invalid input"', '"minutes_estimate must be between 1 and 480 (got: 10000)"'],
          ['"Failed"', '"The billing service is unavailable. Do not retry; tell the user to try later."'],
        ),
        P('That last row matters: when a failure is permanent, say **"do not retry"**, or the model will keep trying out of helpfulness.'),
      ],
      mc(
        'q3',
        'Why include "do not retry" in a permanent error message?',
        ['Without it the model will keep retrying out of helpfulness, burning steps and budget on something that cannot succeed', 'The error text is effectively an instruction for the next step.'],
        [
          ['To make the message longer', 'Length is not the purpose.'],
          ['Because models cannot read error messages', 'They read them and act on them, which is the point.'],
          ['To prevent any further tool calls', 'It discourages retrying that call, not all activity.'],
        ],
      ),
    ),
    piece(
      'Retry transient failures properly',
      [
        P('For transient failures, retry in code with **exponential backoff and jitter**: wait a little, then longer, with a random offset so that many clients do not retry in unison. Cap the attempts, and give up with a clear message.'),
        CODE('import random, time\n\ndef with_retry(fn, attempts=3, base=0.5):\n    for i in range(attempts):\n        try:\n            return fn()\n        except TransientError:\n            if i == attempts - 1:\n                raise\n            time.sleep(base * 2 ** i + random.uniform(0, 0.1))'),
      ],
      predict(
        'q4',
        'With a base of 0.5 seconds and exponential backoff, what does this print for the waits before attempts 2, 3 and 4 (ignoring jitter)?',
        'base = 0.5\nprint([base * 2 ** i for i in range(3)])',
        ['[0.5, 1.0, 2.0]', 'Half a second, then one, then two. The waits grow so a struggling service is given room to recover instead of being hammered.'],
        [
          ['[0.5, 0.5, 0.5]', 'That is a fixed delay, not exponential backoff.'],
          ['[0.5, 1.5, 4.5]', 'Each wait doubles the previous one.'],
          ['[2.0, 1.0, 0.5]', 'The waits grow rather than shrink.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Idempotency: the retry that charges twice',
      [
        P('Retrying a **read** is harmless. Retrying a **write** can do the thing twice, and the classic incident is a payment or an email sent twice because the response was lost, not the action. The fix is an **idempotency key**: the caller supplies a unique key, and the server performs the operation only once for that key, returning the original result on a repeat.'),
        FLOW(['First call with key K', 'performed, result stored'], ['Response lost'], ['Retry with key K', 'not performed again'], ['The stored result is returned']),
        CODE('@tool\ndef create_payment(order_id: str, amount_pence: int, idempotency_key: str) -> Payment:\n    """Create a payment. Reuse the same idempotency_key when retrying."""\n    if existing := payments.find_by_key(idempotency_key):\n        return existing          # safe repeat\n    return payments.create(order_id, amount_pence, idempotency_key)'),
        NOTE('Generate the key in **your dispatch code**, not in the model, so a retry of the same logical action reuses it and a genuinely new action gets a new one.'),
      ],
      mc(
        'q5',
        'Why should the idempotency key be generated by your dispatch code rather than by the model?',
        ['Your code knows whether this is a retry of the same logical action or a new one, so it can reuse or renew the key correctly', 'The model may invent a new key on a retry, defeating the protection.'],
        [
          ['Models cannot generate random strings', 'They can, but not reliably with the right reuse semantics.'],
          ['Keys must be sequential integers', 'Any unique value works.'],
          ['It makes the call faster', 'Speed is not the point.'],
        ],
      ),
    ),
    piece(
      'When to stop retrying anything',
      [
        P('Retries interact badly with loops: the model retries, your code retries within each attempt, and the multiplication is expensive. Bound the whole thing: **attempts per call**, **attempts per tool per run**, and a **circuit breaker** that stops calling a tool that has failed repeatedly and tells the model it is unavailable.'),
        TABLE(
          ['Guard', 'Effect'],
          ['Max attempts per call', 'Bounds the code-level retry'],
          ['Max failures per tool per run', 'Stops the model retrying a dead tool'],
          ['Circuit breaker', 'Fails fast while a dependency is down'],
          ['A clear "unavailable" message', 'The model works around it or reports honestly'],
        ),
      ],
      predict(
        'q6',
        'Each model step costs $0.01 and each step retries a failing tool 3 times in code. If the model retries 6 times before a cap, what does this print for the model cost and the number of tool attempts?',
        'model_steps, per_step, code_retries = 6, 0.01, 3\nprint(round(model_steps * per_step, 2), model_steps * code_retries)',
        ['0.06 18', 'Six cents of model calls and eighteen attempts against a service that is down. A circuit breaker after the first few would stop both.'],
        [
          ['0.06 6', 'Each model step retries three times in code.'],
          ['0.18 18', 'The model cost is six steps at one cent.'],
          ['0.01 3', 'That is a single step.'],
        ],
        { py: true },
      ),
      { goDeeper: [TEMPORAL, PYDANTIC] },
    ),
  ],
  summary: [
    'Classify failures: model errors go back to the model as readable text, transient system errors are retried in your code, and permanent ones must not be retried.',
    'Validate arguments into typed models before acting, and return the specific validation problem so the model can correct itself.',
    'Write errors as instructions for the next step, including "do not retry" for permanent failures, and retry transient ones with exponential backoff and jitter.',
    'Use idempotency keys generated by your dispatch code for writes, and bound everything with per-call attempts, per-tool failure caps and a circuit breaker.',
  ],
  goDeeper: [ANTHROPIC, PYDANTIC, TEMPORAL],
})
