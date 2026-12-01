import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, snippet } from '../kit.js'

const ERRORS = { label: 'FastAPI: handling errors', url: 'https://fastapi.tiangolo.com/tutorial/handling-errors/' }
const SECURITY = { label: 'FastAPI: security', url: 'https://fastapi.tiangolo.com/tutorial/security/' }

export default lesson({
  id: 'api-errors-auth',
  title: 'Errors, authentication and rate limits',
  module: 'foundation',
  topic: 'apis',
  minutes: 7,
  pieces: [
    piece(
      'Returning proper errors',
      [
        P('When something is wrong, tell the client **what kind** of wrong, with the right status code, and a short message. In FastAPI you do that by raising `HTTPException`. FastAPI turns it into a JSON reply.'),
        CODE('from fastapi import HTTPException\n\nraise HTTPException(status_code=404, detail="Item not found")'),
      ],
      snippet(
        'q1',
        'Write the line that makes FastAPI reply with status 404 and the detail "Item not found".',
        {
          placeholder: 'raise ...',
          accept: [
            'raise HTTPException(status_code=404, detail="Item not found")',
            "raise HTTPException(status_code=404, detail='Item not found')",
            'raise HTTPException(404, "Item not found")',
            "raise HTTPException(404, 'Item not found')",
          ],
          hint: 'You raise an exception class that carries a status code and a detail message.',
          near: [[/^returnHTTPException/, 'An exception must be raised, not returned. `return` would send back the exception object as ordinary data with a 200 status.']],
          correct: 'Yes. `raise` stops your function and FastAPI sends the 404 reply with that detail.',
          wrong: 'Not quite. Use `raise HTTPException(...)` with the status code 404 and the detail text.',
        },
      ),
      { goDeeper: [ERRORS] },
    ),
    piece(
      'Authentication and authorization',
      [
        TABLE(
          ['Term', 'Question it answers', 'Failure code'],
          ['**Authentication**', 'Who are you?', '401'],
          ['**Authorization**', 'Are you allowed to do this?', '403'],
        ),
        P('Both are needed. A valid login (authentication) does not mean the user may delete someone else\'s data (authorization).'),
      ],
      mc(
        'q2',
        'A logged-in user changes the number in the URL from `/orders/17` to `/orders/18` and sees someone else\'s order. Which control is missing?',
        ['Authorization: a check that order 18 belongs to this user', 'The user was authenticated, but the endpoint never checked that they may see that particular order.'],
        [
          ['Authentication: the user needs to log in', 'They are already logged in. The missing check is whether they may access that order.'],
          ['A faster server', 'Speed is not the issue. This is a permissions bug.'],
          ['A longer URL', 'Hiding the id is not a fix. The server must check ownership on every request.'],
        ],
      ),
    ),
    piece(
      'Where to put credentials',
      [
        P('Send API keys and tokens in an **HTTP header**, usually `Authorization: Bearer <token>`. Never put them in the URL or query string: URLs are saved in browser history, server logs and proxies.'),
        CODE('GET /private HTTP/1.1\nAuthorization: Bearer eyJhbGciOi...'),
      ],
      mc(
        'q3',
        'Why is `GET /data?api_key=abc123` a poor way to send an API key?',
        ['URLs end up in logs, browser history and proxy records, so the key leaks easily.', 'Headers are not normally logged in the same way, while full URLs often are.'],
        [
          ['Query strings are too long for keys.', 'Length is not the main issue. Exposure is.'],
          ['Keys cannot contain letters and digits.', 'They can. The problem is where the key travels and is stored.'],
          ['HTTP does not allow query strings.', 'Query strings are allowed. They are simply a bad place for secrets.'],
        ],
      ),
    ),
    piece(
      'A reusable check',
      [
        P('FastAPI lets you write a check once as a **dependency** and attach it to any endpoint. The dependency below reads an API key from a header, compares it with the expected value and raises 401 if it is wrong.'),
      ],
      arrange(
        'q4',
        'Tap the lines in order to build the key check.',
        [
          [0, 'def require_key(x_api_key: str = Header()):'],
          [1, 'if x_api_key != settings.api_key:'],
          [2, 'raise HTTPException(status_code=401)'],
        ],
        {
          solution: 'def  →  if wrong key  →  raise 401',
          correct: 'Right. The function reads the header, compares it with the expected key, and raises 401 if it does not match. Then attach it with `Depends(require_key)`.',
          wrong: 'Not yet. The `def` comes first, then the test, and the `raise` belongs inside the `if`.',
        },
      ),
      { goDeeper: [SECURITY] },
    ),
    piece(
      'Do not leak internals',
      [
        P('Error messages are for **helping the client fix its request**, not for describing your server. A raw stack trace or a database error text can reveal file paths, table names and library versions, all of which help an attacker.'),
        NOTE('Log the full detail on the server. Send the client a short, safe message.'),
      ],
      mc(
        'q5',
        'A database query fails. Which reply to the client is best?',
        ['A generic 500 error with a short message, while the full error is logged on the server', 'The client learns that something failed, and you still get the detail you need to fix it, without exposing internals.'],
        [
          ['The full stack trace and the SQL text', 'This exposes table names, file paths and internals that attackers can use.'],
          ['A 200 OK with an empty body', 'Hiding a failure behind success breaks the client and makes bugs invisible.'],
          ['The database password, to help debugging', 'Never. Secrets must not appear in any reply.'],
        ],
      ),
    ),
    piece(
      'Rate limits',
      [
        P('A **rate limit** caps how many requests a client may make in a period. When it is exceeded, the server replies **429 Too Many Requests**, often with a `Retry-After` header saying how long to wait. Limits protect against abuse and accidents, and for AI endpoints they also protect your **bill**.'),
      ],
      mc(
        'q6',
        'A public endpoint forwards each request to a paid language model. What should protect it from one user sending thousands of requests?',
        ['A per-user rate limit, returning 429 when it is exceeded', 'A limit bounds how much any single client can spend, and tells well-behaved clients when to retry.'],
        [
          ['Nothing: the model provider will handle it for free', 'The provider will usually bill you for the usage.'],
          ['Returning 200 for every request', 'This does not slow down abuse. It only hides it.'],
          ['Making the endpoint slower', 'Slowness hurts honest users and does not cap the total cost.'],
        ],
      ),
    ),
  ],
  summary: [
    'Raise `HTTPException(status_code=..., detail=...)` to return the right status code and message.',
    'Authentication asks who you are (401). Authorization asks whether you may do this (403). You need both.',
    'Send credentials in headers, never in URLs. Keep secrets and internals out of error messages.',
    'Rate limits (429) protect your service and, for AI endpoints, your costs.',
  ],
  goDeeper: [ERRORS, SECURITY, { label: 'OWASP API Security Top 10', url: 'https://owasp.org/API-Security/' }],
})
