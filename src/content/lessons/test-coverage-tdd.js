import { CODE, FLOW, NOTE, P, arrange, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const COV = { label: 'pytest-cov documentation', url: 'https://pytest-cov.readthedocs.io/' }

export default lesson({
  id: 'test-coverage-tdd',
  title: 'Coverage, edge cases and test-driven development',
  module: 'foundation',
  topic: 'testing',
  minutes: 7,
  pieces: [
    piece(
      'What coverage measures',
      [
        P('**Code coverage** is the share of your code\'s lines that ran while the tests ran. It is easy to compute and useful for spotting code that **no test touches**. Install the `pytest-cov` plugin and run it with `--cov`.'),
        CODE('pytest --cov=app'),
      ],
      snippet(
        'q1',
        'Write the command that runs pytest and reports coverage for the package `app`.',
        {
          placeholder: 'pytest ...',
          accept: ['pytest --cov=app', 'pytest --cov app'],
          hint: 'The option is `--cov`, followed by the package to measure.',
          near: [[/^pytest-vapp$/, '`-v` makes the output more detailed, but does not measure coverage. Use `--cov`.']],
          correct: 'Yes. The report lists each file with its percentage of lines covered, and which line numbers were missed.',
          wrong: 'Not quite. Use `pytest` with the `--cov` option naming the package.',
        },
      ),
      { goDeeper: [COV] },
    ),
    piece(
      'Reading a coverage number',
      [
        P('Coverage is `lines run ÷ lines total`.'),
      ],
      predict(
        'q2',
        'The tests ran 45 of the 60 lines in a file. What does this print?',
        'run, total = 45, 60\nprint(f"{run / total:.0%}")',
        ['75%', '45 ÷ 60 = 0.75, which the format `:.0%` prints as 75%.'],
        [
          ['45%', '45 is the number of lines run, not the percentage.'],
          ['60%', '60 is the total number of lines. The coverage is run divided by total.'],
          ['25%', 'That is the share of lines that did **not** run.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Coverage is not quality',
      [
        P('High coverage does **not** mean the code is correct. A line can run without anything checking its result. A test with no assertion still gives that line coverage, yet it proves nothing.'),
        NOTE('Use coverage to find **untested** code. Do not use it as a score to maximise.'),
      ],
      fixbug(
        'q3',
        'This test runs the code and reports full coverage for `total`, but it would still pass if `total` were broken. Find the line, then pick the fix.',
        [
          [0, 'def test_total():'],
          [1, 'result = total([1, 2])'],
          [1, 'print(result)'],
        ],
        3,
        'assert result == 3',
        [
          ['print(result == 3)', 'This prints True or False, but the test still passes either way, because nothing is asserted.'],
          ['result = 3', 'This overwrites the answer instead of checking it.'],
          ['return result', 'A test function that returns a value still passes, because pytest only looks for failed assertions or errors.'],
        ],
        {
          lineWhy: { 1: 'The test name is fine.', 2: 'Calling the code under test is fine. It is what earns the coverage.' },
          correct: 'Printing never fails. An `assert` is what turns the result into a check, so the test can actually fail when `total` is wrong.',
        },
      ),
    ),
    piece(
      'Edge cases',
      [
        P('Bugs cluster at the **edges** of what your code accepts. Think of the empty input, a single item, the smallest and largest allowed values, zero, negative numbers, and inputs with odd characters. A good test list covers these on purpose.'),
      ],
      mc(
        'q4',
        'You wrote `average(numbers)`. Which edge case deserves a test most, because the function might crash?',
        ['An empty list', 'Dividing the total by a length of 0 raises `ZeroDivisionError`, so decide what the function should do and test it.'],
        [
          ['A list of three typical numbers', 'That is the normal case, which usually works.'],
          ['A list with the number 5 in it', 'There is nothing special about 5.'],
          ['A list of ten numbers', 'More typical numbers add little new information.'],
        ],
      ),
    ),
    piece(
      'Test-driven development',
      [
        P('**TDD** turns the usual order upside down: write a **failing test first**, then write just enough code to make it pass, then clean up. The cycle is called **red, green, refactor**.'),
        FLOW(['Red', 'write a test that fails'], ['Green', 'write the simplest code that passes'], ['Refactor', 'tidy the code, tests stay green']),
      ],
      arrange(
        'q5',
        'Tap the TDD steps in order.',
        [
          [0, 'Write a test for the new behaviour and watch it fail'],
          [0, 'Write the simplest code that makes the test pass'],
          [0, 'Run all the tests and see them pass'],
          [0, 'Refactor the code and re-run the tests'],
        ],
        {
          solution: 'failing test  →  simplest code  →  all pass  →  refactor',
          correct: 'Right. Red, then green, then refactor, with the tests protecting you at every step.',
          wrong: 'Not yet. The test comes first and must fail. Code follows, and cleaning up happens last, with the tests still passing.',
        },
      ),
    ),
    piece(
      'Why write the test first',
      [
        P('Writing the test first forces you to decide **what the code should do** before you decide how. It proves the test can fail, keeps the code simple, and leaves a test behind for every behaviour. You do not have to use TDD everywhere, but it is very effective for logic with clear rules.'),
        NOTE('When you fix a bug, write a test that reproduces it first. The fix is then proven, and the bug can never quietly return.'),
      ],
      mc(
        'q6',
        'Users report a bug: an empty search query crashes the app. What is the best first step before changing the code?',
        ['Write a test that reproduces the crash, and see it fail', 'The failing test proves you understand the bug. Once it passes after your fix, you know the bug is gone and will stay gone.'],
        [
          ['Change the code and hope it works', 'Without a test you cannot be sure the fix works, or that it stays fixed.'],
          ['Tell users not to search for empty queries', 'The app should handle empty input gracefully.'],
          ['Delete the search feature', 'Removing a feature is not a fix for a bug that can be understood and repaired.'],
        ],
      ),
    ),
  ],
  summary: [
    'Coverage is the share of lines run by tests. Use it to find untested code, not as a score to maximise.',
    'A test without an assertion adds coverage but proves nothing.',
    'Test the edges: empty input, a single item, zero, negatives and the smallest and largest values.',
    'TDD is red, green, refactor. Reproduce every bug with a failing test before fixing it.',
  ],
  goDeeper: [COV, { label: 'Architecture Patterns with Python: testing chapters', local: '01_Foundation/repos/book' }],
})
