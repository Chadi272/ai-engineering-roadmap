import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MDN = { label: 'MDN: an overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview' }
const FASTAPI = { label: 'FastAPI documentation', url: 'https://fastapi.tiangolo.com/' }

export default lesson({
  id: 'api-http-rest',
  title: 'HTTP and REST basics',
  module: 'foundation',
  topic: 'apis',
  minutes: 6,
  pieces: [
    piece(
      'Requests and responses',
      [
        P('An **API** over HTTP is a conversation: a client sends a **request**, and a server sends back a **response**. A request has a **method** (what to do), a **URL** (what to do it to), **headers** (extra information) and sometimes a **body** (data).'),
        CODE('POST /orders HTTP/1.1\nHost: shop.example.com\nContent-Type: application/json\n\n{"item": "pen", "qty": 2}'),
      ],
      mc(
        'q1',
        'Which part of an HTTP request says what the client wants to do?',
        ['The method, such as GET or POST', 'The method is the verb of the request. The URL says what it applies to.'],
        [
          ['The status code', 'A status code is part of the response, not the request.'],
          ['The Host header', 'The Host header names the server the request is going to.'],
          ['The response body', 'The body of the response comes back from the server after the request.'],
        ],
      ),
      { goDeeper: [MDN] },
    ),
    piece(
      'The main methods',
      [
        P('Each method has a conventional meaning, which is part of what makes APIs predictable.'),
        TABLE(
          ['Method', 'Meaning', 'Example'],
          ['`GET`', 'Read data. Changes nothing.', '`GET /orders/7`'],
          ['`POST`', 'Create something new', '`POST /orders`'],
          ['`PUT` / `PATCH`', 'Replace or partly update something', '`PATCH /orders/7`'],
          ['`DELETE`', 'Remove something', '`DELETE /orders/7`'],
        ),
      ],
      mc(
        'q2',
        'A client wants to place a new order. Which request is the most conventional?',
        ['`POST /orders` with the order details in the body', 'POST is the usual method for creating a new resource in a collection.'],
        [
          ['`GET /orders?create=true`', 'GET should never change data. Anything that creates something should use POST.'],
          ['`DELETE /orders`', 'DELETE removes data.'],
          ['`GET /createOrder`', 'A verb in the URL and a GET that changes data both break the usual conventions.'],
        ],
      ),
    ),
    piece(
      'Status codes',
      [
        P('Every response starts with a three-digit **status code**. The first digit tells you the family.'),
        TABLE(
          ['Code', 'Meaning'],
          ['`200` OK', 'It worked'],
          ['`201` Created', 'A new resource was created'],
          ['`400` Bad Request / `422` Unprocessable', 'The request data is invalid'],
          ['`401` Unauthorized', 'Not logged in or bad credentials'],
          ['`403` Forbidden', 'Logged in, but not allowed'],
          ['`404` Not Found', 'No such resource'],
          ['`429` Too Many Requests', 'Slow down: rate limit hit'],
          ['`500` Internal Server Error', 'The server failed'],
        ),
      ],
      snippet(
        'q3',
        'Which status code means the resource was not found? Write just the number.',
        {
          placeholder: 'number',
          accept: ['404'],
          hint: 'It is the most famous status code on the web.',
          near: [[/^500$/, '500 means the server itself failed. A missing resource is a client-side mistake, so it has its own code.']],
          correct: 'Yes. 4xx codes mean the client did something wrong, such as asking for something that does not exist.',
          wrong: 'Not quite. It is a 4xx code, and the most familiar one: "page not found".',
        },
      ),
    ),
    piece(
      '401 or 403?',
      [
        P('These two are often mixed up. **401** says "I do not know who you are": the credentials are missing or wrong. **403** says "I know who you are, and you may not do this".'),
        NOTE('The name "Unauthorized" for 401 is misleading: it is really about authentication.'),
      ],
      mc(
        'q4',
        'A logged-in regular user calls an endpoint that only admins may use. Which status code should the server return?',
        ['403 Forbidden', 'The server knows who the user is, but they do not have permission for this action.'],
        [
          ['401 Unauthorized', 'A 401 would be right if the user had not logged in or the token were invalid.'],
          ['200 OK', 'The action should not succeed for someone without permission.'],
          ['404 Not Found', 'Hiding the endpoint can be a deliberate choice, but 403 is the standard answer when you want to say "not allowed".'],
        ],
      ),
    ),
    piece(
      'JSON',
      [
        P('Most web APIs send and receive **JSON**. It is text, so Python turns its dicts and lists into JSON on the way out and back again on the way in. Note that JSON writes `true` and `false` in lower case, and `null` for none.'),
      ],
      predict(
        'q5',
        'What does this print?',
        'import json\n\nprint(json.dumps({"id": 1, "ok": True}))',
        ['{"id": 1, "ok": true}', 'JSON uses double quotes and lower-case `true`. Python\'s `True` is converted when the dict is dumped to JSON text.'],
        [
          ["{'id': 1, 'ok': True}", 'That is how Python prints a dict. JSON requires double quotes and lower-case `true`.'],
          ['{"id": 1, "ok": True}', 'JSON has no `True`. It writes `true` in lower case.'],
          ['id=1&ok=true', 'That is a form-encoded query string, a different format from JSON.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'REST-style URLs',
      [
        P('**REST** is a style for designing APIs around **resources**: things such as users and orders. URLs name the resource with a **plural noun**, and the HTTP method says the action. Nested paths show relationships.'),
        CODE('GET    /users/42\nGET    /users/42/orders\nPOST   /users/42/orders'),
      ],
      mc(
        'q6',
        'Which URL design follows REST conventions best for "list the orders of user 42"?',
        ['`GET /users/42/orders`', 'It names the resource with nouns, and the GET method gives the action. Reading an order list does not need a verb in the URL.'],
        [
          ['`GET /getUserOrders?id=42`', 'The verb is in the URL even though the method already says "get".'],
          ['`POST /listOrders/42`', 'POST is for creating, and the URL contains a verb.'],
          ['`GET /do?action=orders&u=42`', 'This hides what the resource is, and cannot be understood from the URL.'],
        ],
      ),
    ),
  ],
  summary: [
    'An HTTP request has a method, a URL, headers and sometimes a body. The server answers with a status code and a body.',
    'GET reads, POST creates, PUT/PATCH update and DELETE removes.',
    'Status codes: 2xx success, 4xx the client was wrong (401 not authenticated, 403 not allowed, 404 not found, 429 slow down), 5xx the server failed.',
    'REST uses plural nouns in URLs and lets the HTTP method be the verb. Data usually travels as JSON.',
  ],
  goDeeper: [MDN, FASTAPI],
})
