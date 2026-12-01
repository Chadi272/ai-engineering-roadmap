import { CODE, NOTE, P, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const TESTING = { label: 'Python docs: unittest (the standard library test framework)', url: 'https://docs.python.org/3/library/unittest.html' }

export default lesson({
  id: 'test-unit',
  title: 'Unit tests and assertions',
  module: 'foundation',
  topic: 'testing',
  minutes: 6,
  pieces: [
    piece(
      'Why test',
      [
        P('A **test** is code that checks other code. You run it automatically, and it either passes or fails. Tests catch mistakes the moment you make them, document how the code is meant to behave, and let you change code later without fear.'),
        P('A **unit test** checks one small piece, usually a single function, in isolation and in milliseconds.'),
      ],
      mc(
        'q1',
        'What is the main benefit of having tests for your code?',
        ['They tell you quickly when a change breaks something that used to work.', 'You can change code with confidence, because a failing test points at the problem right away.'],
        [
          ['They make the code run faster.', 'Tests do not change how fast the code runs.'],
          ['They remove the need to ever read the code.', 'Tests complement reading and reviewing. They do not replace it.'],
          ['They prevent anyone from changing the code.', 'Tests allow safe changes. They do not block them.'],
        ],
      ),
      { goDeeper: [TESTING] },
    ),
    piece(
      'The assertion',
      [
        P('The heart of every test is an **assertion**: a statement that must be true. In Python the `assert` keyword raises an `AssertionError` when its condition is false, and a test runner reports that as a failure.'),
        CODE('def add(a, b):\n    return a + b\n\nassert add(2, 3) == 5'),
      ],
      predict(
        'q2',
        'What does this print?',
        'def add(a, b):\n    return a - b\n\ntry:\n    assert add(2, 3) == 5\n    print("passed")\nexcept AssertionError:\n    print("failed")',
        ['failed', '`add(2, 3)` returns -1 because of the minus sign, so `assert -1 == 5` raises an `AssertionError` and the `except` branch runs.'],
        [
          ['passed', 'The function subtracts, so the result is -1, not 5. The assertion fails.'],
          ['-1', 'The code prints a word, not the result of the function.'],
          ['Nothing is printed', 'Either "passed" or "failed" is printed. The assertion fails here, so it is "failed".'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Arrange, act, assert',
      [
        P('A clear test has three parts: **arrange** the inputs, **act** by calling the code, and **assert** on the result. Keep each test about **one** behaviour, and give it a name that says what it checks.'),
        CODE('def test_discount_is_applied_to_total():\n    total = 200                       # arrange\n    result = apply_discount(total, 0.1)   # act\n    assert result == 180              # assert'),
      ],
      snippet(
        'q3',
        'Write the line that asserts that `result` equals 180.',
        {
          placeholder: 'assert ...',
          accept: ['assert result == 180'],
          hint: 'Use the keyword `assert` followed by the condition that must be true.',
          near: [[/^assertresult=180$/, 'A single `=` assigns a value. To compare, use `==`.']],
          correct: 'Yes. If `result` were anything but 180, the test would fail with an `AssertionError`.',
          wrong: 'Not quite. Write `assert`, then the comparison with `==`.',
        },
      ),
    ),
    piece(
      'Tests should be able to fail',
      [
        P('A test that can never fail is worthless. It gives you false confidence. Imagine you write the test first, and see it **fail** for the right reason, before you make it pass. Then you know the test really checks something.'),
      ],
      mc(
        'q4',
        'You write a test and it passes immediately, before you have written any of the code it should check. What does that tell you?',
        ['The test is probably not checking anything useful', 'A real test of missing code should fail. A test that passes against nothing may assert something that is always true.'],
        [
          ['Your code is perfect.', 'There is no code yet. The pass says something is wrong with the test.'],
          ['You can delete the code.', 'The point is the opposite. The test is not testing the code.'],
          ['Tests never fail.', 'They fail when they are written well and the code is wrong.'],
        ],
      ),
    ),
    piece(
      'A wrong expectation',
      [
        P('When a test fails, either the code or the test is wrong. Work out which. Here the function is meant to return the **average**, and the test was written correctly, but the code has a bug.'),
      ],
      fixbug(
        'q5',
        'The test `assert average([2, 4, 6]) == 4` fails. Find the buggy line, then pick the fix.',
        [
          [0, 'def average(numbers):'],
          [1, 'total = sum(numbers)'],
          [1, 'return total / (len(numbers) + 1)'],
        ],
        3,
        'return total / len(numbers)',
        [
          ['return total * len(numbers)', 'Multiplying would give 36, not 4. The average divides by the count.'],
          ['return total / 2', 'This gives 6, not 4, and it ignores how many numbers there are. The divisor must be the count.'],
          ['return total', 'This returns the sum, 12, instead of the average.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.', 2: 'The sum is computed correctly: 12.' },
          correct: 'Dividing 12 by 4 instead of 3 gave 3. The average divides the total by the **number** of items, with no extra one added.',
          verify: [{ py: 'def average(numbers):\n    total = sum(numbers)\n    return total / len(numbers)\n\nassert average([2, 4, 6]) == 4\nprint("ok")', expect: 'ok' }],
        },
      ),
    ),
    piece(
      'What to test',
      [
        P('You cannot test every possible input. Aim for the cases that matter: a **typical** input, the **edges** (empty list, zero, the largest allowed value) and the **error** cases (invalid input). Bugs hide at the edges.'),
        NOTE('Ask yourself: what would a user or another function plausibly pass in that I did not think of?'),
      ],
      mc(
        'q6',
        'You are testing a function that returns the largest item in a list. Which set of test inputs is the most useful?',
        ['A normal list, a one-item list, an empty list, and a list with duplicates or negatives', 'These cover the typical case and the edge cases where bugs usually hide, including what the function should do when there is nothing to return.'],
        [
          ['Only one list that you know works', 'One happy-path example misses the edge cases where most bugs live.'],
          ['Ten lists that are all nearly identical', 'Repeating the same kind of case adds little information.'],
          ['No inputs: the function is too simple to fail', 'Simple functions still have edge cases, such as an empty list.'],
        ],
      ),
    ),
  ],
  summary: [
    'A test is code that checks code. A unit test checks one small piece, fast and in isolation.',
    'The `assert` statement raises an `AssertionError` when its condition is false.',
    'Arrange the inputs, act by calling the code, assert on the result. One behaviour per test, with a descriptive name.',
    'Test typical inputs, edge cases and error cases, and make sure a test can actually fail.',
  ],
  goDeeper: [TESTING, { label: 'pytest documentation', url: 'https://docs.pytest.org/' }],
})
