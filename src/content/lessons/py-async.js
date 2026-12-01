import { CODE, FLOW, NOTE, P, blank, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const DOCS = { label: 'Python docs: asyncio', url: 'https://docs.python.org/3/library/asyncio.html' }

export default lesson({
  id: 'py-async',
  title: 'Async code with asyncio',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'Waiting is the slow part',
      [
        P('Calling a language model, a database or a web API mostly means **waiting** for a reply. A normal program sits idle during that wait. With `asyncio`, one program can start several calls and let the waits overlap.'),
        P('It runs on a single thread. An **event loop** switches to another task whenever one is waiting.'),
        FLOW(['Start call 1', 'then wait'], ['Start call 2', 'while call 1 waits'], ['Start call 3', 'while both wait'], ['Collect all results']),
      ],
      mc(
        'q1',
        'Your app calls a slow API three times. Each call takes 2 seconds of waiting and none depends on another. About how long does `asyncio.gather` need for all three?',
        ['About 2 seconds, because the waits overlap.', 'While one call waits for the network, the event loop starts the others. The total is close to the longest single wait.'],
        [
          ['About 6 seconds, because calls still run one after another.', 'That is what a plain loop would take. `gather` lets the three waits happen at the same time.'],
          ['Almost no time, because async makes the network faster.', 'Async does not speed up the network or the server. It just avoids wasting the waiting time.'],
          ['About 3 seconds, because each call takes a third.', 'Each call still takes its full 2 seconds. They simply overlap.'],
        ],
      ),
      { goDeeper: [DOCS] },
    ),
    piece(
      'async def and await',
      [
        P('A function defined with `async def` is a **coroutine**. Calling it does not run it; it gives you a coroutine object. `await` runs it and waits for its result, handing control back to the event loop in the meantime.'),
        P('`await` is only allowed inside an `async def`. To start the whole thing from normal code, use `asyncio.run(main())` once, at the top.'),
        CODE('import asyncio\n\nasync def main():\n    await asyncio.sleep(1)\n    print("hello")\n\nasyncio.run(main())'),
      ],
      snippet(
        'q2',
        'Write the line that starts the program by running the coroutine `main()`.',
        {
          placeholder: 'asyncio.run(...)',
          accept: ['asyncio.run(main())'],
          hint: 'Use `asyncio.run` and pass it the call `main()`.',
          near: [[/^main\(\)$/, 'Calling `main()` alone only creates a coroutine object. Nothing runs until an event loop runs it, which is what `asyncio.run` does.']],
          correct: 'Yes. `asyncio.run` starts an event loop, runs `main()` to completion and closes the loop.',
          wrong: 'Not quite. You need `asyncio.run(` followed by the call to the coroutine, then a closing bracket.',
        },
      ),
    ),
    piece(
      'Running tasks together',
      [
        P('`await asyncio.gather(a(), b())` starts both coroutines and waits until both are finished. The one that finishes first prints first, regardless of which was listed first.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'import asyncio\n\nasync def work(name, delay):\n    await asyncio.sleep(delay)\n    print(name)\n\nasync def main():\n    await asyncio.gather(work("slow", 0.2), work("fast", 0.1))\n\nasyncio.run(main())',
        ['fast, then slow', 'Both start together. "fast" waits 0.1 seconds and "slow" waits 0.2, so "fast" finishes and prints first.'],
        [
          ['slow, then fast', 'That is the order they were listed in, but they run together. The shorter wait finishes first.'],
          ['Only slow', '`gather` waits for every task, so both print.'],
          ['Nothing, because there is no return', 'The `print` calls inside `work` run as each task finishes.'],
        ],
        { py: true, expect: 'fast\nslow' },
      ),
    ),
    piece(
      'Do not forget await',
      [
        P('Calling a coroutine without `await` gives you a coroutine **object**, not its result. The mistake often shows up later as a confusing error.'),
      ],
      blank(
        'q4',
        'Fill the blank so `value` holds the number the coroutine returns.',
        'async def main():\n    value = ___ get_answer()\n    print(value + 1)',
        ['await'],
        'Yes. `await` runs the coroutine and gives back what it returns.',
        'You need the keyword that waits for a coroutine and returns its result.',
        { verify: [{ py: 'import asyncio\n\nasync def get_answer():\n    return 42\n\nasync def main():\n    value = await get_answer()\n    print(value + 1)\n\nasyncio.run(main())', expect: '43' }] },
      ),
    ),
    piece(
      'Spot the missing await',
      [
        P('When you see `TypeError: unsupported operand type(s)` involving a "coroutine", an `await` is usually missing. Python also warns "coroutine ... was never awaited".'),
      ],
      fixbug(
        'q5',
        'This code should print 43, but it fails. Find the line, then pick the fix.',
        [
          [0, 'async def get_answer():'],
          [1, 'return 42'],
          [0, 'async def main():'],
          [1, 'value = get_answer()'],
          [1, 'print(value + 1)'],
        ],
        4,
        'value = await get_answer()',
        [
          ['value = asyncio.run(get_answer())', '`asyncio.run` cannot be called from inside a running event loop. Use `await` instead.'],
          ['value = get_answer().result', 'A coroutine has no `result` attribute. That belongs to a different object, a future.'],
          ['value = yield get_answer()', '`yield` makes this a generator, which is not what is wanted here.'],
        ],
        {
          lineWhy: { 1: 'A coroutine is declared with `async def`. That is right.', 2: 'Returning 42 is right.', 3: 'The `main` function is right.', 5: 'The addition is right once `value` is a number.' },
          correct: 'Without `await`, `value` was a coroutine object, and `object + 1` fails. `await` runs the coroutine and gives you 42.',
          verify: [{ py: 'import asyncio\n\nasync def get_answer():\n    return 42\n\nasync def main():\n    value = await get_answer()\n    print(value + 1)\n\nasyncio.run(main())', expect: '43' }],
        },
      ),
    ),
    piece(
      'Never block the loop',
      [
        P('The event loop can only switch tasks at an `await`. A normal blocking call, such as `time.sleep(1)` or a heavy calculation, freezes **every** task until it finishes.'),
        NOTE('Inside `async def`, use `await asyncio.sleep(1)` to wait, and an async-friendly library (or a thread) for blocking work.'),
      ],
      mc(
        'q6',
        'Inside an `async def`, you call `time.sleep(5)` while 100 other requests are waiting to be handled. What happens?',
        ['All 100 requests are stalled for 5 seconds, because the loop is blocked.', '`time.sleep` does not give control back to the event loop, so no other task can run until it returns.'],
        [
          ['Only this request waits; the other 100 carry on.', 'That is what `await asyncio.sleep(5)` would do. `time.sleep` blocks the whole thread the loop runs on.'],
          ['Python raises an error, because sleep is not allowed in async code.', 'It is allowed. That is what makes it a hidden trap.'],
          ['The loop automatically moves the sleep to another thread.', 'Python does not do that for you. You must use `await asyncio.sleep` or hand blocking work to a thread yourself.'],
        ],
      ),
      { deepDive: ['The same rule matters for web servers. A FastAPI `async def` endpoint that calls a blocking library freezes the whole server for every user. You will see this in the Building APIs topic.'] },
    ),
  ],
  summary: [
    'Async code overlaps waiting time on a single thread, so several slow calls can finish in about the time of one.',
    '`async def` makes a coroutine, `await` runs it and waits, and `asyncio.run(main())` starts everything.',
    '`asyncio.gather` runs coroutines together and finishes when all are done.',
    'Forgetting `await` gives you a coroutine object instead of a result; blocking calls inside async code freeze everything.',
  ],
  goDeeper: [DOCS, { label: 'FastAPI: concurrency and async / await', url: 'https://fastapi.tiangolo.com/async/' }],
})
