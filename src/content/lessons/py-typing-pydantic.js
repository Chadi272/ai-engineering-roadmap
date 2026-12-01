import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict, snippet } from '../kit.js'

const TYPING = { label: 'Python docs: typing', url: 'https://docs.python.org/3/library/typing.html' }
const PYDANTIC = { label: 'Pydantic documentation', url: 'https://pydantic.dev/docs/' }

export default lesson({
  id: 'py-typing-pydantic',
  title: 'Type hints and Pydantic models',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'Type hints are notes, not rules',
      [
        P('A **type hint** such as `x: int` tells readers and tools what a value should be. Python itself does **not** check hints while the program runs.'),
        P('Editors and checkers such as mypy read them to catch mistakes early. At run time, nothing stops a wrong type from being passed in.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'def f(x: int):\n    return x\n\nprint(f("hello"))',
        ['hello', 'The hint says `int`, but Python ignores hints at run time, so the function returns the string unchanged.'],
        [
          ['An error: "hello" is not an int', 'Python does not enforce hints. A tool like mypy would warn, but running the code works.'],
          ['0', 'Python never converts a value because of a hint.'],
          ['None', 'The function returns `x`, which is the string that was passed in.'],
        ],
        { py: true },
      ),
      { goDeeper: [TYPING] },
    ),
    piece(
      'Reading and writing common hints',
      [
        P('Modern Python writes hints with built-in names. Use `list[str]` for a list of strings and `dict[str, int]` for a dict from strings to ints. A value that may be missing is written `X | None`.'),
        TABLE(
          ['You mean', 'You write'],
          ['A list of strings', '`list[str]`'],
          ['A dict from names to ages', '`dict[str, int]`'],
          ['Either an int or nothing', '`int | None`'],
          ['A function that returns nothing', '`-> None`'],
        ),
      ],
      mc(
        'q2',
        'Which hint means "a list of strings, or None"?',
        ['`list[str] | None`', '`list[str]` is the list of strings, and `| None` adds the "or nothing" option.'],
        [
          ['`list[str, None]`', '`list` takes a single type for its items. Listing two inside the brackets does not mean "or".'],
          ['`[str] | None`', '`[str]` is a list containing the class `str`, not a type hint.'],
          ['`list(str) | None`', 'Hints use square brackets. Round brackets would call `list`.'],
        ],
      ),
    ),
    piece(
      'Pydantic checks the data for you',
      [
        P('**Pydantic** turns hints into real checks. You describe your data as a class that extends `BaseModel`. When you create an instance, Pydantic validates the values and, where it safely can, converts them.'),
        CODE('from pydantic import BaseModel\n\nclass User(BaseModel):\n    name: str\n    age: int'),
      ],
      predict(
        'q3',
        'What does the last line print?',
        'from pydantic import BaseModel\n\nclass User(BaseModel):\n    name: str\n    age: int\n\nu = User(name="Ada", age="36")\nprint(u.age + 1)',
        ['37', 'Pydantic converts the text "36" to the integer 36 because it is a clean number, so `u.age + 1` is 37.'],
        [
          ['361', 'That would happen if `age` stayed a string. Pydantic converted it to an int first.'],
          ['An error, because "36" is a string', 'By default Pydantic accepts a numeric string for an `int` field and converts it. It only fails when the text is not a valid number.'],
          ['37.0', '`age` becomes the integer 36, so the sum is the integer 37.'],
        ],
        { py: true },
      ),
      { goDeeper: [PYDANTIC] },
    ),
    piece(
      'When the data is wrong',
      [
        P('If a value cannot be made to fit, Pydantic raises a `ValidationError` that lists exactly which fields failed and why. That is what you want at the edge of your program, such as a web request or an AI model\'s reply.'),
        CODE('from pydantic import ValidationError\n\ntry:\n    User(name="Ada", age="old")\nexcept ValidationError as e:\n    print(e.error_count())   # 1'),
      ],
      snippet(
        'q4',
        'Write the line that catches Pydantic\'s error for bad data.',
        {
          placeholder: 'except ...:',
          accept: ['except ValidationError:', 'except ValidationError as e:', 'except ValidationError as err:', 'except ValidationError as exc:'],
          hint: 'The error class is called `ValidationError`.',
          near: [
            [/^except:$/, 'A bare `except:` catches everything, including bugs you did not expect. Name the error you are handling.'],
            [/^exceptValueError/, '`ValidationError` is related to `ValueError` in Pydantic v2 but is its own class. Catch `ValidationError` so you handle exactly the bad-data case.'],
          ],
          correct: 'Yes. Catching the specific error means real bugs elsewhere are not hidden.',
          wrong: 'Not quite. Use `except`, then the class Pydantic raises for bad data, then a colon.',
          verify: [{ py: 'from pydantic import BaseModel, ValidationError\n\nclass User(BaseModel):\n    name: str\n    age: int\n\ntry:\n    User(name="Ada", age="old")\nexcept ValidationError as e:\n    print(e.error_count())', expect: '1' }],
        },
      ),
    ),
    piece(
      'Rules for values',
      [
        P('Hints say what **type** a value has. `Field` adds rules about the value: `ge` means greater than or equal, `le` less than or equal, `min_length` and `max_length` limit text.'),
        CODE('from pydantic import BaseModel, Field\n\nclass User(BaseModel):\n    age: int = Field(ge=0, le=120)'),
      ],
      blank(
        'q5',
        'Fill the blank so `age` can be at most 120.',
        'age: int = Field(ge=0, ___=120)',
        ['le'],
        'Yes. `le` means "less than or equal to", so 120 is allowed and 121 is not.',
        '`ge` means greater than or equal. The upper limit uses the matching short name for less than or equal.',
        { verify: [{ py: 'from pydantic import BaseModel, Field, ValidationError\n\nclass User(BaseModel):\n    age: int = Field(ge=0, le=120)\n\ntry:\n    User(age=121)\nexcept ValidationError:\n    print("rejected")', expect: 'rejected' }] },
      ),
    ),
    piece(
      'Why this matters for AI apps',
      [
        P('A language model returns **text**. If that text is supposed to be JSON, it can still be missing a field, contain the wrong type, or not be JSON at all. Validate it with a Pydantic model before the rest of your code trusts it.'),
        CODE('result = User.model_validate_json(model_reply)'),
        NOTE('Never parse model output with `eval()`. It would run any code the text contains.'),
      ],
      mc(
        'q6',
        'A model replies with JSON text. What is the safest way to turn it into an object your code can trust?',
        ['Validate it with a Pydantic model, such as `User.model_validate_json(text)`.', 'It checks that the text is valid JSON, that every field exists and that each value has the right type, and it raises a clear error if not.'],
        [
          ['Parse it with `json.loads` and use the fields directly.', '`json.loads` only checks that the text is valid JSON. Missing fields and wrong types still slip through and break your code later.'],
          ['Run it with `eval(text)`.', '`eval` executes whatever the text contains. If the model output was influenced by an attacker, that is remote code execution.'],
          ['Split the string on commas and colons.', 'This breaks on nested data, quotes and escapes, and still checks nothing about types.'],
        ],
        { hint: 'Think about which option actually checks the shape and types of the data.' },
      ),
      { deepDive: ['The Instructor library in your folder builds on exactly this idea: it asks the model for output that fits a Pydantic model and retries when validation fails. You will meet it in the Generative AI module.'] },
    ),
  ],
  summary: [
    'Type hints document what values should be; Python does not enforce them at run time.',
    'Pydantic turns a `BaseModel` class into real validation, converting safe values and raising `ValidationError` for bad ones.',
    '`Field(ge=..., le=...)` adds rules about the value, not just the type.',
    'Validate any model output with Pydantic before trusting it, and never use `eval` on it.',
  ],
  goDeeper: [TYPING, PYDANTIC, { label: 'instructor library in your folder', local: '04_Generative_AI/repos/instructor' }],
})
