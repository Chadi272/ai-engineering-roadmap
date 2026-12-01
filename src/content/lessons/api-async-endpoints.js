import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, snippet } from '../kit.js'

const ASYNC = { label: 'FastAPI: concurrency and async / await', url: 'https://fastapi.tiangolo.com/async/' }
const BG = { label: 'FastAPI: background tasks', url: 'https://fastapi.tiangolo.com/tutorial/background-tasks/' }

export default lesson({
  id: 'api-async-endpoints',
  title: 'Async endpoints and background work',
  module: 'foundation',
  topic: 'apis',
  minutes: 7,
  pieces: [
    piece(
      'async def or def?',
      [
        P('FastAPI lets you write endpoints as either `def` or `async def`. The choice matters. An `async def` endpoint runs **on the event loop** itself, so it must never block. A plain `def` endpoint is run by FastAPI in a **thread pool**, so a slow, blocking call there only occupies one thread.'),
        TABLE(
          ['Your endpoint calls...', 'Use'],
          ['An async library (async HTTP client, async database driver)', '`async def` and `await` it'],
          ['A normal blocking library (`requests`, a classic database driver)', 'plain `def`'],
          ['Nothing slow, just calculates', 'Either'],
        ),
      ],
      mc(
        'q1',
        'An endpoint calls the blocking `requests` library to fetch a web page. Which is the safer way to define it?',
        ['A plain `def`, so FastAPI runs it in a thread and other requests are not frozen.', 'Blocking code in a plain `def` only ties up one worker thread, instead of stalling the whole event loop.'],
        [
          ['`async def`, which makes any code non-blocking.', 'The keyword does not make blocking code asynchronous. A blocking call inside `async def` freezes the loop.'],
          ['`async def` plus extra `await` words.', 'You can only `await` things that are awaitable. `requests` calls are not.'],
          ['It does not matter at all.', 'It matters a lot under load. One blocking call in an async endpoint can stall every other request.'],
        ],
      ),
      { goDeeper: [ASYNC] },
    ),
    piece(
      'The blocking trap',
      [
        P('This is the same rule you met in the asyncio lesson, now with real consequences: while one request blocks the event loop, **every other user waits**.'),
        CODE('@app.get("/slow")\nasync def slow():\n    time.sleep(2)        # blocks the whole server for 2 seconds\n    return {"ok": True}'),
      ],
      fixbug(
        'q2',
        'This `async def` endpoint freezes the whole server for 2 seconds on every call. Find the line, then pick the fix.',
        [
          [0, '@app.get("/slow")'],
          [0, 'async def slow():'],
          [1, 'time.sleep(2)'],
          [1, 'return {"ok": True}'],
        ],
        3,
        'await asyncio.sleep(2)',
        [
          ['asyncio.sleep(2)', 'Without `await`, nothing waits. The coroutine is created and thrown away, and Python warns that it was never awaited.'],
          ['time.sleep(0)', 'This shortens the block rather than removing it.'],
          ['sleep(2)', 'This is the same blocking call under a shorter name, and `sleep` would not even be defined without an import.'],
        ],
        {
          lineWhy: { 1: 'The decorator is fine.', 2: 'An async endpoint is fine, as long as nothing inside blocks.', 4: 'Returning the dict is fine.' },
          correct: '`time.sleep` blocks the whole event loop. `await asyncio.sleep` pauses only this request and lets the loop serve others in the meantime.',
        },
      ),
    ),
    piece(
      'Doing two things at once',
      [
        P('An async endpoint can start several slow calls together with `asyncio.gather`. If an endpoint must call two independent services, each taking about 1 second, running them together takes about 1 second instead of 2.'),
        FLOW(['Request arrives'], ['Start service A and service B together'], ['Wait for the slower one (about 1 s)'], ['Combine and respond']),
      ],
      mc(
        'q3',
        'A chat endpoint needs a vector search (800 ms) and a user-profile lookup (600 ms), which do not depend on each other. Using `asyncio.gather` with async clients, about how long does this part take?',
        ['About 800 ms, the longer of the two', 'The waits overlap, so the total is close to the slowest call rather than the sum.'],
        [
          ['About 1,400 ms', 'That is the time if the calls run one after the other.'],
          ['About 600 ms', 'You still have to wait for the slower call, which takes 800 ms.'],
          ['About 200 ms', 'The calls overlap, but the result still waits for the slowest one.'],
        ],
      ),
    ),
    piece(
      'Work after the response',
      [
        P('Some work does not need to finish before the client gets its answer, such as sending a notification email. FastAPI\'s `BackgroundTasks` runs a function **after** the response has been sent.'),
        CODE('@app.post("/signup")\ndef signup(address: str, background_tasks: BackgroundTasks):\n    background_tasks.add_task(send_email, address)\n    return {"status": "ok"}'),
      ],
      snippet(
        'q4',
        'The object `background_tasks` is available. Write the line that schedules `send_email(address)` to run after the response is sent.',
        {
          placeholder: 'background_tasks. ...',
          accept: ['background_tasks.add_task(send_email, address)'],
          hint: 'The method is `add_task`, then the function, then its arguments separated by commas.',
          near: [[/^background_tasks\.add_task\(send_email\(address\)\)$/, 'Passing `send_email(address)` calls it right away and hands over its result. Give the function and its arguments separately: `add_task(send_email, address)`.']],
          correct: 'Yes. The function and its arguments are passed separately, and FastAPI calls it after the response has gone out.',
          wrong: 'Not quite. Call `add_task` and pass the function itself, followed by its arguments.',
        },
      ),
      { goDeeper: [BG] },
    ),
    piece(
      'When background tasks are not enough',
      [
        P('`BackgroundTasks` runs inside the **same server process**. If the server restarts, the task is lost, and a long task holds resources. For jobs that are long, important or must be retried, use a proper **queue with separate workers**, as in the earlier system-architecture lesson.'),
        NOTE('A rule of thumb: seconds and nice-to-have, use a background task. Minutes or must-not-lose, use a queue.'),
      ],
      mc(
        'q5',
        'An endpoint starts a 20-minute video-processing job that must not be lost if the server restarts. What should it do?',
        ['Put a job on a queue and let a separate worker process it, then check the status later', 'A queue and worker survive server restarts and can retry failed jobs, which a background task in the web process cannot.'],
        [
          ['Run it as a `BackgroundTask` in the web process', 'If the server restarts or crashes during the 20 minutes, the work is lost with it.'],
          ['Make the client keep the connection open for 20 minutes', 'Connections time out and a user would be left waiting. The job belongs in the background.'],
          ['Run it inside the request and hope for the best', 'It would block a worker for 20 minutes and almost certainly time out.'],
        ],
      ),
    ),
    piece(
      'Calling a language model',
      [
        P('Calls to a language model are slow, usually seconds. Use an **async client** inside an `async def` endpoint and `await` the call, so the server can handle other users while one waits for the model.'),
        CODE('@app.post("/ask")\nasync def ask(q: Question):\n    reply = await llm_client.complete(q.text)\n    return {"answer": reply}'),
      ],
      mc(
        'q6',
        'Your server handles many users, and each chat request waits about 4 seconds for a language model. What is the best design?',
        ['An `async def` endpoint that `await`s an async model client, so waiting does not block other requests', 'While one request waits for the model, the event loop serves other users, so a small server can handle many chats at once.'],
        [
          ['A `def` endpoint that blocks, with one worker per user', 'This works only with many workers, and uses far more memory and threads.'],
          ['An `async def` endpoint that calls a blocking client', 'That freezes the event loop for 4 seconds on every request.'],
          ['Ask users to take turns', 'A good design serves them concurrently.'],
        ],
      ),
    ),
  ],
  summary: [
    '`async def` runs on the event loop and must never block. A plain `def` runs in a thread pool and may block.',
    'Use `await asyncio.sleep`, not `time.sleep`, and use async clients inside async endpoints.',
    '`asyncio.gather` runs independent slow calls together, so the total is about the slowest.',
    '`BackgroundTasks` is for short, nice-to-have work after the response. Long or critical jobs need a queue and workers.',
  ],
  goDeeper: [ASYNC, BG],
})
