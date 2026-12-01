import { CODE, NOTE, P, arrange, blank, lesson, mc, piece, snippet } from '../kit.js'

const FASTAPI = { label: 'FastAPI: first steps', url: 'https://fastapi.tiangolo.com/tutorial/first-steps/' }

export default lesson({
  id: 'api-fastapi-first',
  title: 'Your first FastAPI endpoint',
  module: 'foundation',
  topic: 'apis',
  minutes: 6,
  pieces: [
    piece(
      'A tiny app',
      [
        P('**FastAPI** is a Python framework for building web APIs. An app is an object, and each **endpoint** is a function that you register with a decorator saying which method and URL it answers. Returning a dict makes FastAPI send it back as JSON.'),
        CODE('from fastapi import FastAPI\n\napp = FastAPI()\n\n@app.get("/hello")\ndef hello():\n    return {"message": "hi"}'),
      ],
      arrange(
        'q1',
        'Tap the lines in order to build an app with a GET endpoint at `/hello`.',
        [
          [0, 'from fastapi import FastAPI'],
          [0, 'app = FastAPI()'],
          [0, '@app.get("/hello")'],
          [0, 'def hello():'],
          [1, 'return {"message": "hi"}'],
        ],
        {
          solution: 'import  →  app = FastAPI()  →  @app.get  →  def  →  return',
          correct: 'Right. Import the class, create the app, then the decorator goes directly above the function it registers, and the function returns the data.',
          wrong: 'Not yet. The import and `app` come first. The decorator sits right above the `def`, and the `return` is inside the function.',
        },
      ),
      { goDeeper: [FASTAPI] },
    ),
    piece(
      'Running it',
      [
        P('FastAPI apps are served by an ASGI server such as **uvicorn**. If your file is `main.py` and your app object is called `app`, you start it with the command below. The `--reload` option restarts the server whenever you save the file, which is handy while developing.'),
        CODE('uvicorn main:app --reload'),
      ],
      snippet(
        'q2',
        'Write the command that runs the app `app` from the file `main.py` with uvicorn, restarting on every code change.',
        {
          placeholder: 'uvicorn ...',
          accept: ['uvicorn main:app --reload'],
          hint: 'The pattern is `uvicorn module:variable`, followed by a reload option.',
          near: [[/^uvicornmain\.py:app/, 'Leave off `.py`. The pattern is `module:variable`, so `main:app`.']],
          correct: 'Yes. `main` is the module (the file `main.py`) and `app` is the variable inside it.',
          wrong: 'Not quite. Use `uvicorn`, then `main:app`, then `--reload`.',
        },
      ),
    ),
    piece(
      'Matching the HTTP method',
      [
        P('The decorator name matches the HTTP method: `@app.get`, `@app.post`, `@app.put`, `@app.delete`. The first argument is the URL path.'),
      ],
      blank(
        'q3',
        'Fill the blank so this endpoint answers GET requests.',
        '@app.___("/items")\ndef list_items():\n    return []',
        ['get'],
        'Yes. `@app.get` registers the function for GET requests to `/items`.',
        'The decorator is named after the HTTP method used to read data, in lower case.',
      ),
    ),
    piece(
      'Path parameters',
      [
        P('Curly braces in the path capture part of the URL. FastAPI passes the captured value to a function parameter of the **same name**, and uses its type hint to convert and **validate** it.'),
        CODE('@app.get("/users/{user_id}")\ndef get_user(user_id: int):\n    return {"id": user_id}'),
        P('A request to `/users/7` returns `{"id": 7}`. A request to `/users/abc` fails validation and returns a 422 error, because `abc` is not an integer.'),
      ],
      mc(
        'q4',
        'With the endpoint above, what does a request to `/users/abc` return?',
        ['A 422 error saying `user_id` is not a valid integer', 'The type hint `int` makes FastAPI validate the path value. It rejects text that is not a number before your function runs.'],
        [
          ['`{"id": "abc"}`', 'The hint says `int`, so FastAPI refuses to pass a non-number to your function.'],
          ['`{"id": 0}`', 'FastAPI does not silently replace invalid values with zero.'],
          ['A 200 response with an empty body', 'A request that fails validation is rejected with an error, not accepted.'],
        ],
      ),
    ),
    piece(
      'Query parameters',
      [
        P('Function parameters that are **not** in the path become **query parameters**, the part after `?` in the URL. Give them a default to make them optional.'),
        CODE('@app.get("/items")\ndef list_items(limit: int = 10):\n    return {"limit": limit}'),
        P('`/items` gives limit 10, and `/items?limit=3` gives limit 3.'),
      ],
      mc(
        'q5',
        'In `def list_items(limit: int = 10)` on the path `/items`, how does a client ask for 25 items?',
        ['`GET /items?limit=25`', 'A parameter that is not part of the path is read from the query string, and the client supplies it after the question mark.'],
        [
          ['`GET /items/25`', 'That would need `{limit}` in the path. Here it is a query parameter.'],
          ['`POST /items` with the number in the URL', 'The method does not change how query parameters work.'],
          ['It cannot be changed: the default is fixed.', 'A default is only used when the client does not give a value.'],
        ],
      ),
    ),
    piece(
      'Free documentation',
      [
        P('FastAPI builds interactive documentation for you from your code and type hints. With the server running, open `/docs` in a browser to see every endpoint, its parameters and a "Try it out" button. It follows the **OpenAPI** standard, which other tools can read to generate client code.'),
        NOTE('Because the documentation comes from the code, it cannot drift out of date as long as the code is the source of truth.'),
      ],
      mc(
        'q6',
        'Where does FastAPI get the information for its automatic `/docs` page?',
        ['From your function signatures, type hints and decorators', 'The framework reads the code you already wrote: paths, methods, parameter types and models.'],
        [
          ['From a separate file you must write by hand', 'You do not have to maintain a separate document. It is generated.'],
          ['From the browser\'s history', 'The documentation describes the API and does not depend on who visits it.'],
          ['From the uvicorn command-line options', 'uvicorn only serves the app. The documentation comes from the app\'s own definitions.'],
        ],
      ),
    ),
  ],
  summary: [
    'A FastAPI app is an object with endpoint functions registered by decorators such as `@app.get("/path")`.',
    'Run it with `uvicorn main:app --reload`.',
    'Names in curly braces are path parameters. Other parameters are query parameters. Type hints convert and validate both.',
    'FastAPI generates interactive documentation at `/docs` from your code.',
  ],
  goDeeper: [FASTAPI, { label: 'FastAPI: path parameters', url: 'https://fastapi.tiangolo.com/tutorial/path-params/' }],
})
