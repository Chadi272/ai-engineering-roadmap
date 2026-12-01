import { CODE, NOTE, P, TABLE, arrange, blank, lesson, mc, piece, snippet } from '../kit.js'

const PYTEST = { label: 'pytest: getting started', url: 'https://docs.pytest.org/en/stable/getting-started.html' }

export default lesson({
  id: 'test-pytest',
  title: 'Writing tests with pytest',
  module: 'foundation',
  topic: 'testing',
  minutes: 6,
  pieces: [
    piece(
      'Why pytest',
      [
        P('**pytest** is the most popular Python test framework. You write plain functions whose names start with `test_`, and use plain `assert` statements. pytest finds the tests, runs them, and shows a helpful report of what failed and why.'),
        CODE('# test_math.py\ndef test_add():\n    assert 2 + 3 == 5'),
      ],
      mc(
        'q1',
        'How does pytest know which functions are tests?',
        ['By their names: functions starting with `test_`, in files named `test_*.py` or `*_test.py`', 'pytest discovers tests by naming convention, so you do not have to register them anywhere.'],
        [
          ['You must list each test in a configuration file.', 'Discovery is automatic. Names are enough.'],
          ['Only functions with a special decorator.', 'No decorator is needed for a normal test.'],
          ['pytest runs every function in the project.', 'It only runs the ones that follow the naming convention.'],
        ],
      ),
      { goDeeper: [PYTEST] },
    ),
    piece(
      'Running the tests',
      [
        P('From the project folder, run the `pytest` command. A dot means a test passed and an `F` means it failed. Add `-v` for one line per test, and `-k name` to run only the tests whose name contains `name`.'),
        TABLE(
          ['Command', 'What it does'],
          ['`pytest`', 'Run every test it can find'],
          ['`pytest -v`', 'Show each test by name'],
          ['`pytest -k discount`', 'Run only tests with "discount" in the name'],
          ['`pytest -x`', 'Stop at the first failure'],
        ),
      ],
      snippet(
        'q2',
        'Write the command that runs only the tests whose name contains "discount".',
        {
          placeholder: 'pytest ...',
          accept: ['pytest -k discount', 'pytest -k "discount"', "pytest -k 'discount'"],
          hint: 'The option that selects tests by name is `-k`.',
          near: [[/^pytest-vdiscount$/, '`-v` only makes the output more detailed. To choose tests by name, use `-k`.']],
          correct: 'Yes. `-k` takes an expression and runs the tests whose names match it, which is handy when you are working on one feature.',
          wrong: 'Not quite. Use `pytest`, then the `-k` option followed by the word to match.',
        },
      ),
    ),
    piece(
      'Expecting an error',
      [
        P('Sometimes the correct behaviour is to **raise an error**. Use `pytest.raises` to say "this must fail with this exception". The test passes only if the error happens.'),
        CODE('import pytest\n\ndef test_divide_by_zero():\n    with pytest.raises(ZeroDivisionError):\n        1 / 0'),
      ],
      blank(
        'q3',
        'Fill the blank so the test passes only if `int("x")` raises a `ValueError`.',
        'def test_bad_number():\n    with pytest.___(ValueError):\n        int("x")',
        ['raises'],
        'Yes. `pytest.raises` passes when the code inside the block raises that exception, and fails if it does not.',
        'The helper that says "this must raise an error" is named after what it checks for.',
        { verify: [{ py: 'import pytest\n\ndef test_bad_number():\n    with pytest.raises(ValueError):\n        int("x")\n\ntest_bad_number()\nprint("ok")', expect: 'ok' }] },
      ),
    ),
    piece(
      'Many cases, one test',
      [
        P('When several tests differ only in their inputs, use **parametrize**. It runs the same test once for each row, and pytest reports each row as its own test, so you can see exactly which case failed.'),
        CODE('@pytest.mark.parametrize("a, b, expected", [\n    (1, 2, 3),\n    (0, 0, 0),\n    (-1, 1, 0),\n])\ndef test_add(a, b, expected):\n    assert a + b == expected'),
      ],
      mc(
        'q4',
        'You have ten near-identical tests that differ only in their numbers. What is the neatest way to write them?',
        ['One test with `@pytest.mark.parametrize` and a table of inputs and expected results', 'The logic is written once, and each row becomes a separate reported case.'],
        [
          ['Copy and paste the test ten times', 'Duplication makes changes painful and hides the intent.'],
          ['One test with a loop that stops at the first failure', 'A loop hides which row failed and stops checking the rest.'],
          ['Delete nine of them', 'Different inputs are different cases worth checking.'],
        ],
      ),
    ),
    piece(
      'A complete test file',
      [
        P('Here is the shape of a small test file: import what you are testing, then write test functions that call it and assert.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to build the test file.',
        [
          [0, 'from calc import add'],
          [0, 'def test_add_positive_numbers():'],
          [1, 'result = add(2, 3)'],
          [1, 'assert result == 5'],
        ],
        {
          solution: 'import  →  def test_...  →  act  →  assert',
          correct: 'Right. The import comes first, then the test function, whose body calls the code and asserts on the result.',
          wrong: 'Not yet. The import goes at the top, the `def` follows, and inside it the call comes before the assertion.',
        },
      ),
    ),
    piece(
      'Reading a failure',
      [
        P('When a test fails, pytest shows the line that failed, and the **values** involved. Read it from the bottom: the last lines say what was compared and what was different. That usually tells you whether the code or the test is wrong.'),
        NOTE('A failing test is information, not an insult. The report is trying to help you.'),
      ],
      mc(
        'q6',
        'pytest reports `assert 3 == 4` for the line `assert average([2, 4, 6]) == 4`. What does it tell you?',
        ['`average([2, 4, 6])` returned 3, but the test expected 4', 'The left side shows the actual value, and the right side shows the expected one. The difference points at the bug.'],
        [
          ['The test file has a syntax error.', 'A syntax error would stop pytest before running. This is a normal assertion failure.'],
          ['pytest is broken.', 'pytest correctly reported that the two values differ.'],
          ['The test passed.', 'A passing test would show a dot, not a failed assertion.'],
        ],
      ),
    ),
  ],
  summary: [
    'pytest finds functions named `test_...` in files named `test_*.py`, and you use plain `assert`.',
    'Run `pytest`, with `-v` for detail, `-k name` to select tests and `-x` to stop at the first failure.',
    '`pytest.raises(ErrorType)` checks that code fails the right way.',
    '`@pytest.mark.parametrize` runs one test over many inputs, and a failure report shows the actual and expected values.',
  ],
  goDeeper: [PYTEST, { label: 'pytest: parametrize', url: 'https://docs.pytest.org/en/stable/how-to/parametrize.html' }],
})
