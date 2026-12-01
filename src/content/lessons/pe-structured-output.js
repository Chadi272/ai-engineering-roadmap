import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const INSTRUCTOR = { label: 'Instructor: structured outputs for LLMs (repo in your folder)', local: '04_Generative_AI/repos/instructor' }
const INSTRUCTOR_DOCS = { label: 'Instructor documentation', url: 'https://python.useinstructor.com/' }
const PYDANTIC = { label: 'Pydantic documentation', url: 'https://docs.pydantic.dev/latest/' }

export default lesson({
  id: 'pe-structured-output',
  title: 'Structured outputs with Pydantic and Instructor',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 7,
  pieces: [
    piece(
      'From text to typed objects',
      [
        P('Asking for JSON and parsing it by hand works, but it is fragile. A better approach is to **describe the shape you want as a Pydantic model**, and let a library make sure the reply fits it. You met Pydantic in the Foundation module for validating API input. The same tool validates **model output**.'),
        CODE('from pydantic import BaseModel\n\nclass Ticket(BaseModel):\n    category: str\n    urgent: bool\n    summary: str'),
        P('The class is a **contract**: any reply that does not match it (missing field, wrong type) is rejected instead of silently flowing into your system.'),
      ],
      mc(
        'q1',
        'Why is a Pydantic model a good way to define what you expect from an LLM?',
        ['It is an explicit contract: replies that do not fit (missing fields, wrong types) are caught instead of silently passing through', 'The same validation you use for API input protects you from malformed model output.'],
        [
          ['It makes the LLM always return perfect output', 'It checks the output. It cannot force the model to be right.'],
          ['It replaces the need for prompts', 'You still write instructions. The model describes the shape.'],
          ['It trains the LLM on your data', 'Pydantic validates data. It does not train models.'],
        ],
      ),
      { goDeeper: [INSTRUCTOR_DOCS, PYDANTIC] },
    ),
    piece(
      'Validation in action',
      [
        P('Pydantic converts compatible values (the string "31" becomes the integer 31), and raises `ValidationError` for impossible ones. The library you use to call the model relies on exactly this behaviour.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'from pydantic import BaseModel\n\nclass User(BaseModel):\n    name: str\n    age: int\n\nu = User(name="Ana", age="31")\nprint(u.age + 1)',
        ['32', 'Pydantic converts the string "31" into the integer 31, so adding 1 gives 32.'],
        [
          ['311', 'That would be string concatenation. Pydantic gave an integer.'],
          ['An error', 'The string "31" is a valid integer, so Pydantic converts it.'],
          ['"31" + 1', 'The age was converted to an integer before the addition.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Constraints with Field and Literal',
      [
        P('Use types to **limit the possibilities**: `Literal["refund", "delivery", "other"]` allows only those values, and `Field(ge=0, le=1)` keeps a number in a range. Field descriptions are also sent to the model and guide what it writes.'),
        CODE('from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass Classification(BaseModel):\n    label: Literal["refund", "delivery", "other"]\n    confidence: float = Field(ge=0, le=1, description="How sure you are, from 0 to 1")'),
      ],
      fixbug(
        'q3',
        'The model sometimes returns labels like "Refunds" or "shipping", which break the routing code. Find the line, then pick the fix.',
        [
          [0, 'class Classification(BaseModel):'],
          [1, 'label: str'],
          [1, 'confidence: float'],
        ],
        2,
        'label: Literal["refund", "delivery", "other"]',
        [
          ['label: list[str]', 'That allows a list of any strings, which is even looser.'],
          ['label: int', 'Labels are words, and integers would break the code in a different way.'],
          ['label: str = "other"', 'A default value does not stop other strings from being accepted.'],
        ],
        {
          lineWhy: { 1: 'The class declaration is fine.', 3: 'A confidence score as a float is fine, although a range check would also be good.' },
          correct: 'A plain `str` accepts any text. A `Literal` accepts only the listed values, so invalid labels fail validation and can trigger a retry.',
          verify: [{ py: 'from typing import Literal\nfrom pydantic import BaseModel, ValidationError\n\nclass C(BaseModel):\n    label: Literal["refund", "delivery", "other"]\n\ntry:\n    C(label="Refunds")\nexcept ValidationError:\n    print("rejected")', expect: 'rejected' }],
        },
      ),
    ),
    piece(
      'Instructor: schema in, object out',
      [
        P('The **Instructor** library wraps a model API so that you pass your Pydantic class as `response_model` and get back a **validated object**. Behind the scenes, it sends your schema to the model, parses the reply, validates it, and **retries with the error message** if validation fails.'),
        CODE('import instructor\n\nclient = instructor.from_provider("provider/model-name")\n\nticket = client.chat.completions.create(\n    response_model=Ticket,\n    max_retries=3,\n    messages=[{"role": "user", "content": email_text}],\n)\nprint(ticket.category)'),
        NOTE('Library APIs change. The idea (response_model plus automatic validation and retries) is stable, but check the current documentation for exact setup and model names.'),
        FLOW(['Your Pydantic class'], ['Sent to the model as a schema'], ['Reply parsed and validated'], ['If invalid: retry with the error'], ['A typed object']),
      ],
      snippet(
        'q4',
        'In the call above, which keyword argument tells Instructor which Pydantic class to return? Write it as `name=Value`, using the class `Ticket`.',
        {
          placeholder: '... = Ticket',
          accept: ['response_model=Ticket'],
          hint: 'The argument is named for the model of the response.',
          near: [[/^model=Ticket$/, '`model` would name the language model. The class that describes the reply is the `response_model`.']],
          correct: 'Yes. `response_model=Ticket` makes Instructor send the schema, validate the reply and return a `Ticket`.',
          wrong: 'Not quite. The argument is `response_model=Ticket`.',
        },
      ),
    ),
    piece(
      'Retries use validation errors',
      [
        P('When the reply fails validation, Instructor sends the model **what was wrong** (for example "label must be one of refund, delivery, other") and asks again, up to `max_retries`. You can also add your own rules with **validators**, for example "the end date must be after the start date", and those errors are fed back too. This turns your business rules into feedback for the model.'),
        TABLE(
          ['Reply', 'Result'],
          ['Valid on the first try', 'Returned directly'],
          ['Invalid, then valid on a retry', 'Returned after the retry'],
          ['Still invalid after max_retries', 'An exception, which your code must handle'],
        ),
      ],
      mc(
        'q5',
        'What should your application do if the output is still invalid after all retries?',
        ['Catch the exception and fall back safely, for example by routing to a person or using a default, and log the case', 'A reliable system plans for the failure that remains.'],
        [
          ['Use the invalid output anyway', 'Invalid data can break later steps or cause wrong actions.'],
          ['Retry forever', 'Endless retries waste money and time.'],
          ['Ignore the user\'s request', 'Silently dropping requests is a poor experience.'],
        ],
      ),
    ),
    piece(
      'Other ways to get structure',
      [
        P('Instructor is not the only option. Many providers now offer **built-in structured outputs** that constrain generation to a JSON schema, and **function (tool) calling**, which returns arguments as JSON. These are strong when available. Libraries such as Instructor add a consistent interface across providers, plus Pydantic validation and retries. Choose by your provider, your need for portability, and how strict the guarantee must be.'),
        TABLE(
          ['Approach', 'Strength'],
          ['Ask for JSON in the prompt', 'Works anywhere, but weakest guarantee'],
          ['Provider structured outputs', 'Schema-constrained generation'],
          ['Tool calling', 'Typed arguments, natural for actions'],
          ['Instructor with Pydantic', 'Validation, retries and one interface across providers'],
        ),
      ],
      mc(
        'q6',
        'You must extract invoice fields from emails with strict types, and your team may switch model providers next year. Which approach fits?',
        ['A Pydantic model with a library such as Instructor, which validates, retries and works across providers', 'Validation and portability both matter here.'],
        [
          ['Ask for JSON in plain text and parse it with a regular expression', 'It is fragile and has no type validation.'],
          ['Hope the model formats it correctly every time', 'Hope is not a design.'],
          ['Write one prompt per provider with no shared schema', 'That duplicates work and makes behaviour inconsistent.'],
        ],
      ),
    ),
  ],
  summary: [
    'A Pydantic model is a contract for model output: wrong types or missing fields are rejected, not silently accepted.',
    'Use Literal for fixed choices and Field for ranges and descriptions, so invalid values fail validation.',
    'Instructor takes response_model, sends the schema, validates the reply and retries with the validation error as feedback.',
    'Handle the failure that remains after retries. Provider structured outputs and tool calling are other ways to get typed results.',
  ],
  goDeeper: [INSTRUCTOR, INSTRUCTOR_DOCS, PYDANTIC],
})
