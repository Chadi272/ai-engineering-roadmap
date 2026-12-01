import { CODE, NOTE, P, blank, fixbug, lesson, mc, piece, predict } from '../kit.js'

const BODY = { label: 'FastAPI: request body', url: 'https://fastapi.tiangolo.com/tutorial/body/' }
const RESPONSE = { label: 'FastAPI: response model', url: 'https://fastapi.tiangolo.com/tutorial/response-model/' }

export default lesson({
  id: 'api-validation',
  title: 'Request and response models',
  module: 'foundation',
  topic: 'apis',
  minutes: 6,
  pieces: [
    piece(
      'Describing the body with a model',
      [
        P('For a POST request, the data arrives in the **body**. Describe its shape with a Pydantic model, and use that model as the type of a function parameter. FastAPI reads the JSON, validates it against the model and gives you a ready, typed object.'),
        CODE('from pydantic import BaseModel\n\nclass Item(BaseModel):\n    name: str\n    price: float\n\n@app.post("/items")\ndef create_item(item: Item):\n    return {"name": item.name, "price": item.price}'),
      ],
      blank(
        'q1',
        'Fill the blank so FastAPI validates the request body as an `Item`.',
        '@app.post("/items")\ndef create_item(item: ___):\n    return item',
        ['Item'],
        'Yes. A parameter whose type is a Pydantic model is read from the request body and validated against that model.',
        'The parameter\'s type is the model class defined above.',
      ),
      { goDeeper: [BODY] },
    ),
    piece(
      'What validation does',
      [
        P('Because the body is validated, your function only runs with data that fits the model. If a field is missing or has the wrong type, FastAPI replies with a **422** status and a clear message saying which field failed, and your code is never called.'),
      ],
      mc(
        'q2',
        'A client posts `{"name": "pen"}` to the endpoint above, which requires a `price` too. What happens?',
        ['FastAPI replies with a 422 error that names the missing `price` field.', 'The body does not match the model, so FastAPI rejects it before your function runs.'],
        [
          ['The function runs and `item.price` is 0.', 'A required field has no default, so the data is rejected rather than filled in.'],
          ['The server crashes with a 500 error.', 'Validation failures are expected and are reported as 422 errors, not crashes.'],
          ['The function runs and `item.price` is None.', 'The model requires a price, so the request never reaches the function.'],
        ],
      ),
    ),
    piece(
      'Conversion',
      [
        P('Pydantic also **converts** values when it is safe. A price sent as the text `"2.5"` becomes the float 2.5. Values that cannot be converted are rejected.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'from pydantic import BaseModel\n\nclass Item(BaseModel):\n    name: str\n    price: float\n\nitem = Item(name="pen", price="2.5")\nprint(item.price * 2)',
        ['5.0', 'The text "2.5" is converted to the float 2.5, so doubling it gives 5.0.'],
        [
          ['2.52.5', 'That would happen if the price stayed a string. Pydantic converted it to a number first.'],
          ['An error, because "2.5" is a string', 'A clean numeric string is converted for a `float` field. Only text that is not a number fails.'],
          ['5', 'The field is a `float`, so the result is the float 5.0.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Hiding fields in the response',
      [
        P('What you accept and what you return are often different. A signup request carries a password, and the reply must never send it back. Declare a second model for the output and name it with `response_model`. FastAPI then filters the reply to just those fields.'),
        CODE('class UserIn(BaseModel):\n    name: str\n    password: str\n\nclass UserOut(BaseModel):\n    name: str'),
      ],
      fixbug(
        'q4',
        'This endpoint returns the whole user, including the password. Find the line, then pick the fix.',
        [
          [0, '@app.post("/users")'],
          [0, 'def create_user(user: UserIn):'],
          [1, 'return user'],
        ],
        1,
        '@app.post("/users", response_model=UserOut)',
        [
          ['@app.post("/users", status_code=201)', 'A status code changes the number in the response. It does not remove any fields.'],
          ['@app.get("/users")', 'This changes the method, and still returns every field.'],
          ['@app.post("/users", exclude=True)', '`exclude` is not an option of the decorator, so this would raise an error.'],
        ],
        {
          lineWhy: { 2: 'Accepting the full `UserIn` is right: the server needs the password.', 3: 'Returning the object is fine once the response is filtered.' },
          correct: '`response_model=UserOut` tells FastAPI to send back only the fields of `UserOut`, so the password never leaves the server.',
        },
      ),
      { goDeeper: [RESPONSE] },
    ),
    piece(
      'Rules inside the model',
      [
        P('You can add rules to a model with `Field`, just as in the Pydantic lesson. The API then rejects invalid requests with no extra code: a negative price, an empty name, a quantity of a million.'),
        CODE('from pydantic import Field\n\nclass Order(BaseModel):\n    quantity: int = Field(ge=1, le=100)'),
      ],
      mc(
        'q5',
        'Where is the best place to enforce "quantity must be between 1 and 100" for an order endpoint?',
        ['In the request model, with `Field(ge=1, le=100)`', 'The framework then rejects bad requests automatically, with a clear 422 message, before your own code runs.'],
        [
          ['Only in the database, after saving', 'You want to refuse bad data at the door, not discover it after storing it.'],
          ['Only in the browser form', 'Anyone can call your API directly and skip the form. Servers must check everything themselves.'],
          ['Nowhere: trust the client', 'Clients cannot be trusted. They may send anything.'],
        ],
      ),
    ),
    piece(
      'Never trust the input',
      [
        P('Everything arriving over the network could have been sent by anyone. **Validation at the edge** is the first line of defence: it stops malformed data, oversized values and many attacks before they reach your logic.'),
        NOTE('For AI endpoints, limit the size of text fields. A huge prompt costs money and can be used to abuse your service.'),
      ],
      mc(
        'q6',
        'Your `/chat` endpoint accepts a `message: str` with no length limit and forwards it to a paid language model. What is the risk?',
        ['Someone could send enormous messages, running up your costs or overloading the service.', 'Each oversized prompt costs money and time, so the lack of a limit is an easy way to abuse the endpoint.'],
        [
          ['There is no risk, because strings are always short.', 'A string can be any length unless you limit it.'],
          ['FastAPI automatically truncates long messages.', 'FastAPI does not invent limits. You must declare them, for example with `Field(max_length=...)`.'],
          ['The model will refuse long messages for free.', 'The provider will usually still bill for what it receives.'],
        ],
      ),
    ),
  ],
  summary: [
    'A Pydantic model as a parameter type makes FastAPI read, validate and convert the request body.',
    'Invalid bodies are rejected with a 422 error that names the problem, before your code runs.',
    '`response_model` filters the output so that secrets such as passwords are never returned.',
    'Validate at the edge with `Field` rules, including length limits on text sent to paid models.',
  ],
  goDeeper: [BODY, RESPONSE],
})
