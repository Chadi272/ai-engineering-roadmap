import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const STREAM = { label: 'FastAPI: custom response (StreamingResponse)', url: 'https://fastapi.tiangolo.com/advanced/custom-response/' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }

export default lesson({
  id: 'api-serving-ai',
  title: 'Serving an AI feature: streaming and timeouts',
  module: 'foundation',
  topic: 'apis',
  minutes: 7,
  pieces: [
    piece(
      'Why stream',
      [
        P('A language model produces its answer **token by token**, and a long answer can take many seconds. If you wait for the whole answer before replying, the user stares at a blank screen. **Streaming** sends each piece as it is produced, so the first words appear almost at once.'),
        P('Total time barely changes, but the **time to first token** drops, and that is what makes a chat feel fast.'),
        FLOW(['Model produces token 1'], ['Server sends token 1 immediately'], ['Model produces token 2'], ['Server sends token 2 ...']),
      ],
      mc(
        'q1',
        'A model takes 8 seconds to finish an answer but produces the first word after 0.5 seconds. What does streaming improve?',
        ['The time until the user sees something: about 0.5 seconds instead of 8.', 'The full answer still takes 8 seconds, but the user starts reading right away, which feels much faster.'],
        [
          ['The total time to generate the answer, which becomes 0.5 seconds.', 'Streaming does not speed up the model. It only avoids waiting for the end before showing anything.'],
          ['The accuracy of the answer.', 'Streaming only changes how the text is delivered.'],
          ['The cost of the request.', 'The tokens generated and their price are the same.'],
        ],
      ),
      { goDeeper: [STREAM] },
    ),
    piece(
      'A generator is a stream',
      [
        P('In Python, a **generator** is a natural source for a stream: each `yield` hands out the next piece. Joining everything it yields reproduces the full answer.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'def tokens():\n    yield "Hel"\n    yield "lo"\n\nprint("".join(tokens()))',
        ['Hello', 'The generator hands out "Hel" and then "lo". Joining them with an empty string gives "Hello".'],
        [
          ['Hel lo', 'Joining with an empty string adds no space between the pieces.'],
          ['["Hel", "lo"]', '`"".join(...)` builds one string. It does not make a list.'],
          ['<generator object tokens>', 'The generator is consumed by `join`, so you get the text it produced.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Streaming from FastAPI',
      [
        P('FastAPI sends a generator as a stream with `StreamingResponse`. For text meant for a browser to read piece by piece, the media type is `text/event-stream` (server-sent events).'),
        CODE('from fastapi.responses import StreamingResponse\n\n@app.get("/stream")\ndef stream():\n    return StreamingResponse(tokens(), media_type="text/event-stream")'),
      ],
      snippet(
        'q3',
        'The generator `tokens()` exists. Write the return line that streams it with the media type `text/event-stream`.',
        {
          placeholder: 'return StreamingResponse(...)',
          accept: ['return StreamingResponse(tokens(), media_type="text/event-stream")', "return StreamingResponse(tokens(), media_type='text/event-stream')"],
          hint: 'Pass the generator call first, then `media_type=` with the type as text.',
          near: [[/^return"".join\(tokens\(\)\)$/, 'Joining first waits for every token before sending anything, which defeats streaming. Pass the generator itself to `StreamingResponse`.']],
          correct: 'Yes. FastAPI iterates over the generator and sends each piece as it is yielded.',
          wrong: 'Not quite. Return `StreamingResponse` with `tokens()` as its first argument and the media type as a keyword argument.',
        },
      ),
    ),
    piece(
      'Timeouts everywhere',
      [
        P('Calls to a model provider can hang or crawl. Without a **timeout**, one stuck call ties up a worker forever, and a bad hour at the provider becomes an outage for you. Set a timeout on every outbound call, retry only when it is safe, and decide what to show the user when it fails.'),
        TABLE(
          ['Problem', 'Protection'],
          ['Provider is slow or hangs', 'Timeout on the call'],
          ['Provider returns 429 or 5xx briefly', 'Retry with exponential backoff'],
          ['Provider is down for a while', 'A clear error, or a fallback model'],
        ),
      ],
      mc(
        'q4',
        'Your chat endpoint calls a model API with no timeout. The provider has a bad hour and some calls never return. What happens?',
        ['Workers pile up waiting on stuck calls, until your own service stops responding', 'Each hung call holds a connection and a worker, so a provider problem turns into your outage.'],
        [
          ['Python cancels hung calls automatically after a few seconds', 'There is no default timeout in most clients. A call can wait indefinitely.'],
          ['Nothing: the model recovers on its own', 'Maybe, but meanwhile your resources are all tied up.'],
          ['The users are charged less', 'Hung calls do not make anything cheaper. They make your service unavailable.'],
        ],
      ),
    ),
    piece(
      'Cost and abuse controls',
      [
        P('Every model call costs money, and attackers know it. Build in limits: a **maximum prompt length**, a **maximum number of output tokens**, per-user **rate limits**, and a daily **budget alert**. Treat them as part of the product, not an afterthought.'),
        NOTE('The OWASP list of risks for language model applications includes "unbounded consumption": letting users run up your bill or exhaust your capacity.'),
      ],
      mc(
        'q5',
        'Which set of safeguards best protects a public AI endpoint from runaway cost?',
        ['An input length limit, an output token limit, per-user rate limits and a budget alert', 'Together they bound how much any one request and any one user can spend, and warn you early if something unusual happens.'],
        [
          ['Only a very large server', 'A bigger server cannot stop someone sending expensive requests. It just lets them do more of it.'],
          ['A longer timeout', 'Longer timeouts let each call cost more time, not less.'],
          ['No limits, so users are never blocked', 'That leaves your bill in the hands of any anonymous user.'],
        ],
      ),
      { goDeeper: [OWASP] },
    ),
    piece(
      'Health checks',
      [
        P('Load balancers and orchestrators ask your service "are you alive?" through a **health endpoint**, such as `GET /health`. Keep it cheap and quick: it should confirm the service can respond, without calling the paid model every few seconds.'),
        CODE('@app.get("/health")\ndef health():\n    return {"status": "ok"}'),
      ],
      mc(
        'q6',
        'A health endpoint is polled every 5 seconds by a load balancer. What should it avoid doing?',
        ['Making a real call to the paid language model each time', 'That would cost money 17,000 times a day and add load. A health check should be cheap and fast.'],
        [
          ['Returning a small JSON status', 'That is exactly what a good health check does.'],
          ['Responding within a few milliseconds', 'Fast is what you want.'],
          ['Being reachable by the load balancer', 'It must be reachable. That is its purpose.'],
        ],
      ),
    ),
  ],
  summary: [
    'Streaming sends tokens as they are produced, which cuts time to first token and makes chat feel fast.',
    'A Python generator can be returned as `StreamingResponse(generator, media_type="text/event-stream")`.',
    'Set timeouts on every outbound model call, and retry with backoff only when it is safe.',
    'Limit prompt size, output size and request rate per user, and keep health checks cheap.',
  ],
  goDeeper: [STREAM, OWASP],
})
