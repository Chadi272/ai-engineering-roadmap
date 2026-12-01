import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const FIXTURES = { label: 'pytest: fixtures', url: 'https://docs.pytest.org/en/stable/how-to/fixtures.html' }
const MOCK = { label: 'Python docs: unittest.mock', url: 'https://docs.python.org/3/library/unittest.mock.html' }

export default lesson({
  id: 'test-fixtures-mocks',
  title: 'Fixtures and mocking',
  module: 'foundation',
  topic: 'testing',
  minutes: 7,
  pieces: [
    piece(
      'Fixtures: shared set-up',
      [
        P('Many tests need the same starting objects: a user, a small database, a temporary folder. A **fixture** is a function that builds one, and pytest hands it to any test that asks for it **by naming it as a parameter**. Each test gets a fresh one, so tests cannot affect each other.'),
        CODE('import pytest\n\n@pytest.fixture\ndef user():\n    return {"name": "Ada", "age": 36}\n\ndef test_name(user):\n    assert user["name"] == "Ada"'),
      ],
      mc(
        'q1',
        'How does a test receive a fixture called `user`?',
        ['By listing `user` as a parameter of the test function', 'pytest looks at the parameter names, finds the fixture with that name, runs it and passes the result in.'],
        [
          ['By calling `user()` inside the test', 'That works for a plain function, but then it is not a fixture and pytest does no set-up or clean-up for you.'],
          ['By importing it from the `pytest` module', 'Fixtures are your own functions, found by name in the test file or a `conftest.py`.'],
          ['By setting a global variable', 'Globals make tests depend on each other. Fixtures give each test its own copy.'],
        ],
      ),
      { goDeeper: [FIXTURES] },
    ),
    piece(
      'Isolated tests',
      [
        P('Tests should be **independent**: any one can run alone, in any order, and give the same result. A fixture that returns a **new** object each time guarantees that one test\'s changes never leak into another\'s.'),
      ],
      predict(
        'q2',
        'Pytest runs the two tests in order, each with its own `items` fixture. What happens?',
        'import pytest\n\n@pytest.fixture\ndef items():\n    return []\n\ndef test_add(items):\n    items.append(1)\n    assert len(items) == 1\n\ndef test_empty(items):\n    assert len(items) == 0',
        ['Both pass', 'The fixture builds a new empty list for each test. The append in the first test does not affect the second.'],
        [
          ['`test_empty` fails, because the list already has an item', 'That would happen with one shared list. A fixture creates a fresh one for every test.'],
          ['`test_add` fails, because the list is empty', 'It appends 1 first, so the length is 1.'],
          ['Neither runs, because fixtures must be called', 'pytest calls fixtures for you.'],
        ],
        { hint: 'Think about whether the two tests share one list or each get their own.' },
      ),
    ),
    piece(
      'Why mock',
      [
        P('Some code talks to things you do not want in a unit test: the internet, a paid AI model, a database, the clock. Those are **slow**, **cost money**, can **fail randomly** and are hard to control. A **mock** is a stand-in object that you control: it returns what you tell it, and records how it was used.'),
        TABLE(
          ['Real thing', 'In a unit test, use'],
          ['A paid language model', 'A mock that returns a fixed reply'],
          ['A web API', 'A mock that returns a fixed response'],
          ['The current time', 'A fixed time you choose'],
        ),
      ],
      mc(
        'q3',
        'Why replace a paid language model with a mock in unit tests?',
        ['Tests are free, fast and repeatable, because the mock returns the same thing every time', 'A real model costs money, takes seconds and gives different answers, none of which suits a test that must be exact.'],
        [
          ['To check that the model is smart', 'A mock tests your code, not the model. Model quality needs a separate evaluation.'],
          ['Because mocks are more accurate than real models', 'A mock gives a fixed answer that you chose. It makes no claim about accuracy.'],
          ['To avoid writing assertions', 'You still assert on how your code behaves with the mock\'s answer.'],
        ],
      ),
    ),
    piece(
      'Using a mock',
      [
        P('`unittest.mock.Mock` creates an object that accepts any call. Set `return_value` to decide what it returns, and use `assert_called_once_with` to check how it was called.'),
        CODE('from unittest.mock import Mock\n\nllm = Mock()\nllm.complete.return_value = "Paris"\nprint(llm.complete("capital of France?"))   # Paris'),
      ],
      predict(
        'q4',
        'What does this print?',
        'from unittest.mock import Mock\n\nllm = Mock()\nllm.complete.return_value = "Paris"\nprint(llm.complete("capital of France?"))\nprint(llm.complete.call_count)',
        ['Paris, then 1', 'The mock returns the value you set, and also counts the calls. It was called once.'],
        [
          ['Nothing: the mock has no real model behind it', 'A mock returns whatever its `return_value` says.'],
          ['Paris, then 0', 'The call happened, so the count is 1.'],
          ['The capital of France, then 1', 'The mock does not answer questions. It returns exactly the string you set.'],
        ],
        { py: true, expect: 'Paris\n1' },
      ),
      { goDeeper: [MOCK] },
    ),
    piece(
      'Testing code that uses a model',
      [
        P('Combine this with the idea from the classes lesson: if your function **receives** the model client as a parameter, a test can pass in a mock. If the function creates its own client inside, you must patch it, which is clumsier.'),
        CODE('def answer(question, llm):\n    reply = llm.complete(question)\n    return reply.strip().title()'),
      ],
      snippet(
        'q5',
        'In a test, the mock `llm` should return the text "  hello world " whenever `complete` is called. Write the line that sets that up.',
        {
          placeholder: 'llm. ...',
          accept: ['llm.complete.return_value = "  hello world "', "llm.complete.return_value = '  hello world '"],
          hint: 'Set the `return_value` attribute of the `complete` method on the mock.',
          near: [[/^llm\.complete\(["']/, 'That calls the method instead of configuring it. Set `llm.complete.return_value` to the text you want it to return.']],
          correct: 'Yes. Then `answer("hi", llm)` returns "Hello World", and the test needs no real model.',
          wrong: 'Not quite. Assign the text to `llm.complete.return_value`.',
        },
      ),
    ),
    piece(
      'Do not mock everything',
      [
        P('Mocks are powerful, and easy to overuse. If you mock every collaborator, the test only checks that your code calls the mocks in the order you wrote, and it can pass while the real system is broken. Mock the things that are **slow, costly or uncontrollable**, and use the real objects for the rest.'),
        NOTE('Pair unit tests that use mocks with a few **integration tests** that run the real pieces together.'),
      ],
      mc(
        'q6',
        'A function adds up prices in a list. The test mocks the `sum` function and the list. The test passes, but a real run gives the wrong total. What went wrong?',
        ['The test mocked the very logic it should have checked, so it could not catch the bug', 'Mocking the code under test removes the thing that needs checking. Use real values for pure logic.'],
        [
          ['Mocks cannot be used in tests', 'They can, in the right places such as slow or paid services.'],
          ['The list was too short', 'Length is not the issue. The test never ran the real calculation.'],
          ['The test should have used more mocks', 'More mocking would move the test even further from reality.'],
        ],
      ),
    ),
  ],
  summary: [
    'A fixture builds a fresh object for each test that names it as a parameter, keeping tests independent.',
    'Mock slow, paid or random dependencies, such as a language model, so tests are fast, free and repeatable.',
    '`Mock()` with `return_value` controls the answers, and `call_count` or `assert_called_once_with` checks usage.',
    'Pass dependencies in so they are easy to replace, and do not mock the logic you are trying to test.',
  ],
  goDeeper: [FIXTURES, MOCK],
})
