import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const PRIMER = { label: 'System design primer: asynchronism, communication', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-async-communication',
  title: 'Queues, async work and service communication',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Do slow work later',
      [
        P('Some work does not need to finish before you reply to the user: sending an email, resizing an image, running a long AI job. A **message queue** lets the web server drop a job on the queue and reply immediately, while separate **workers** take jobs off and process them.'),
        FLOW(['User signs up'], ['Web server', 'puts a job on the queue'], ['Queue'], ['Worker', 'sends the welcome email']),
      ],
      mc(
        'q1',
        'After a signup, your server must send a welcome email, which takes up to 3 seconds. How can you avoid making the user wait?',
        ['Put an "email" job on a queue and let a worker send it, so the page replies at once.', 'The user\'s request finishes immediately, and the slow work happens in the background.'],
        [
          ['Send the email first, and reply only when it has gone.', 'This is the slow approach: the user waits the full 3 seconds.'],
          ['Skip sending the email.', 'The email is still needed. The goal is to do it without blocking the user.'],
          ['Make the page load slower on purpose.', 'There is no benefit in making users wait.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'A queue in miniature',
      [
        P('A queue keeps jobs in the order they arrive. Python\'s standard library has a thread-safe one in `queue.Queue`.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'import queue\n\nq = queue.Queue()\nq.put("job1")\nq.put("job2")\nprint(q.get(), q.qsize())',
        ['job1 1', '`get()` takes the oldest job, `job1`, and removes it. One job, `job2`, is still waiting, so `qsize()` is 1.'],
        [
          ['job2 1', 'A queue serves the oldest item first, which is `job1`.'],
          ['job1 2', '`get()` removes the job it returns, so only one remains.'],
          ['job1 0', 'Only one job was removed, and `job2` is still in the queue.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When the queue keeps growing',
      [
        P('If jobs arrive faster than workers finish them, the queue grows without limit. Waits get longer and memory fills. You can add more workers, **limit** how much work you accept, or slow producers down. Pushing back like this is called **back pressure**.'),
      ],
      mc(
        'q3',
        'The queue of image jobs grows every minute. Workers handle 20 jobs a minute, but 50 arrive. What should you do first?',
        ['Add more workers, and consider limiting how fast jobs are accepted.', 'Capacity has to match demand. Adding workers raises the rate jobs are cleared, and limits protect the system from overload.'],
        [
          ['Nothing: queues clear themselves.', 'With 50 arriving and 20 finishing each minute, it will keep growing.'],
          ['Make the queue bigger so it never fills.', 'A bigger queue only delays the problem and makes waits longer.'],
          ['Delete the workers.', 'Fewer workers would make the queue grow even faster.'],
        ],
      ),
    ),
    piece(
      'REST and RPC',
      [
        P('Services talk to each other in two common styles.'),
        TABLE(
          ['Style', 'Shape', 'Example'],
          ['**REST**', 'Resources with URLs, using standard HTTP verbs', '`GET /users/42`'],
          ['**RPC**', 'Calls a named function on another service', '`getUser(42)`'],
        ),
        P('REST is a good default for public APIs. RPC suits internal calls where speed and a strict contract matter.'),
      ],
      mc(
        'q4',
        'You expose a public API where clients fetch and update orders using standard HTTP. Which style is the most natural fit?',
        ['REST: orders as resources with URLs such as `GET /orders/7`', 'Resource URLs and standard HTTP verbs are easy for any client to understand and cache.'],
        [
          ['A custom text protocol over raw sockets', 'This makes every client harder to write and gives up the benefits of HTTP.'],
          ['Email', 'Email is not a protocol for application APIs.'],
          ['A shared spreadsheet', 'A spreadsheet is not an API.'],
        ],
      ),
    ),
    piece(
      'Retries and idempotency',
      [
        P('Networks fail, so clients **retry**. Retrying is only safe if repeating the request has no extra effect. An operation like that is **idempotent**. Reading data is. Charging a card is not, unless you send an **idempotency key** so the server can spot the duplicate.'),
      ],
      mc(
        'q5',
        'A payment request times out. The client cannot tell whether the card was charged and retries. What prevents a double charge?',
        ['An idempotency key: the server recognises the repeat of the same request and does not charge again.', 'The key identifies the original attempt, so a retry returns the earlier result.'],
        [
          ['Retrying many times quickly.', 'This could charge the card many times if the first one worked.'],
          ['Never retrying anything.', 'Then a temporary glitch would fail the payment. Safe retries are better.'],
          ['Using a faster network.', 'A faster network does not tell the server that two requests are the same.'],
        ],
      ),
    ),
    piece(
      'Backing off',
      [
        P('When a call fails, retrying at once often makes things worse. **Exponential backoff** waits a little, then twice as long, then twice as long again, giving the other side room to recover.'),
        NOTE('The same pattern matters for AI services. Language model APIs return "too many requests" errors, and the correct response is to back off and retry.'),
      ],
      fixbug(
        'q6',
        'This retry loop should wait 1, then 2, then 4 seconds, but it always waits 1 second. Find the line, then pick the fix.',
        [
          [0, 'delay = 1'],
          [0, 'for attempt in range(3):'],
          [1, 'try:'],
          [2, 'return call()'],
          [1, 'except TimeoutError:'],
          [2, 'time.sleep(delay)'],
          [2, 'delay = delay'],
        ],
        7,
        'delay = delay * 2',
        [
          ['delay = delay + 0', 'This also leaves the delay unchanged, so every wait is still 1 second.'],
          ['delay = 1', 'This resets the delay to 1 every time, which gives constant waits.'],
          ['delay = delay / 2', 'This makes the wait shorter each time, the opposite of backing off.'],
        ],
        {
          lineWhy: { 1: 'Starting at 1 second is a sensible first wait.', 2: 'Three attempts is a reasonable limit.', 3: 'The `try` marks the risky call.', 4: 'Returning on success is right.', 5: 'Catching the specific timeout is right.', 6: 'Sleeping for the current delay is right.' },
          correct: 'The delay must grow after each failure. Doubling it gives waits of 1, 2 and 4 seconds, which is exponential backoff.',
          verify: [{ py: 'delays = []\ndelay = 1\nfor attempt in range(3):\n    delays.append(delay)\n    delay = delay * 2\nprint(delays)', expect: '[1, 2, 4]' }],
        },
      ),
    ),
  ],
  summary: [
    'A queue lets you reply fast and do slow work later, by separate workers.',
    'If jobs arrive faster than they finish, the queue grows. Add workers and apply back pressure.',
    'REST uses URLs and HTTP verbs. RPC calls named functions on another service.',
    'Retries need idempotent operations, or an idempotency key, and should use exponential backoff.',
  ],
  goDeeper: [PRIMER],
})
