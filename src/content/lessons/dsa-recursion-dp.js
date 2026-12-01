import { CODE, NOTE, P, arrange, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const ERICKSON = { label: 'Algorithms by Jeff Erickson: recursion and dynamic programming (PDF in your folder)', local: '01_Foundation/pdfs/Algorithms_Jeff_Erickson.pdf' }

export default lesson({
  id: 'dsa-recursion-dp',
  title: 'Recursion and dynamic programming',
  module: 'foundation',
  topic: 'dsa',
  minutes: 7,
  pieces: [
    piece(
      'Recursion: a function that calls itself',
      [
        P('A **recursive** function solves a problem by solving a smaller version of the same problem. It needs two parts: a **base case** that answers the smallest problem directly, and a **recursive case** that shrinks the problem and calls itself.'),
        CODE('def factorial(n):\n    if n <= 1:          # base case\n        return 1\n    return n * factorial(n - 1)   # recursive case'),
      ],
      predict(
        'q1',
        'What does this print?',
        'def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(4))',
        ['24', 'factorial(4) = 4 × 3 × 2 × 1 = 24. Each call multiplies n by the answer for the smaller problem n - 1, until the base case returns 1.'],
        [
          ['10', 'That would be 4 + 3 + 2 + 1. The function multiplies, it does not add.'],
          ['16', 'This is 4 × 4. Each call uses a smaller number, not 4 again.'],
          ['1', 'The base case returns 1 only for the smallest call. The results multiply back up the chain.'],
        ],
        { py: true },
      ),
      { goDeeper: [ERICKSON] },
    ),
    piece(
      'The missing shrink',
      [
        P('Every recursive call must move **closer** to the base case. If it does not, the calls never stop, and Python ends the program with a `RecursionError` once the stack gets too deep.'),
      ],
      fixbug(
        'q2',
        'This countdown should print 3, 2, 1 and stop, but it recurses forever. Find the line, then pick the fix.',
        [
          [0, 'def count_down(n):'],
          [1, 'if n == 0:'],
          [2, 'return'],
          [1, 'print(n)'],
          [1, 'count_down(n)'],
        ],
        5,
        'count_down(n - 1)',
        [
          ['count_down(n + 1)', 'The number moves away from 0, so the base case is never reached.'],
          ['count_down(0)', 'This jumps straight to the base case and prints nothing more, so 2 and 1 are never printed.'],
          ['return count_down(n)', 'This still calls itself with the same number, so it never gets closer to the base case.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.', 2: 'The base case is correct: stop at 0.', 3: 'Returning at the base case is correct.', 4: 'Printing the current number is correct.' },
          correct: 'Each call must work on a **smaller** problem. Passing `n - 1` moves toward the base case `n == 0`.',
          verify: [{ py: 'def count_down(n):\n    if n == 0:\n        return\n    print(n)\n    count_down(n - 1)\n\ncount_down(3)', expect: '3\n2\n1' }],
        },
      ),
    ),
    piece(
      'Repeated work',
      [
        P('Some recursive problems solve the **same** smaller problem many times. The Fibonacci numbers are the classic case: `fib(n) = fib(n-1) + fib(n-2)`.'),
        CODE('def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)'),
        P('`fib(5)` calls `fib(3)` twice and `fib(2)` three times. For larger `n` the repeats explode.'),
      ],
      mc(
        'q3',
        'The plain recursive `fib(40)` takes many seconds, even though only 40 different values ever need computing. Why?',
        ['It recomputes the same smaller values over and over.', 'Each call splits into two more calls, and the same subproblems are solved again and again, so the work grows exponentially.'],
        [
          ['Python cannot do recursion quickly.', 'The speed of one call is fine. The problem is the sheer number of repeated calls.'],
          ['The numbers are too large for Python.', 'Python handles big integers easily. The slowness comes from the repeated calls.'],
          ['Recursion always takes exponential time.', 'Many recursive algorithms are fast. This one is slow because its subproblems overlap.'],
        ],
      ),
    ),
    piece(
      'Memoization: remember the answers',
      [
        P('**Dynamic programming** fixes repeated work by solving each subproblem **once** and remembering the answer. The top-down version is called **memoization**. In Python it is one line: `functools.cache` stores the result for each set of arguments.'),
        CODE('from functools import cache\n\n@cache\ndef fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)'),
      ],
      snippet(
        'q4',
        'The function should remember results it has already computed. Write the decorator line to put above `def fib(n):`, using `cache` imported from `functools`.',
        {
          placeholder: '@...',
          accept: ['@cache'],
          hint: 'A decorator starts with `@` followed by its name.',
          near: [[/^cache$/, 'The `@` makes it a decorator. Without it, `cache` on its own line does nothing.']],
          correct: 'Yes. With `@cache`, each value of `fib(n)` is computed once. The call count drops from exponential to linear.',
          wrong: 'Not quite. A decorator is written as `@` followed by the name of the function you imported.',
          verify: [{ py: 'from functools import cache\n\n@cache\ndef fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(40))', expect: '102334155' }],
        },
      ),
    ),
    piece(
      'Building up from the bottom',
      [
        P('The **bottom-up** version avoids recursion. Start from the smallest answers and build toward the one you want, keeping only what you need. For Fibonacci you only ever need the last two numbers.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to compute the n-th Fibonacci number bottom-up.',
        [
          [0, 'def fib(n):'],
          [1, 'a, b = 0, 1'],
          [1, 'for _ in range(n):'],
          [2, 'a, b = b, a + b'],
          [1, 'return a'],
        ],
        {
          solution: 'def  →  a, b = 0, 1  →  for  →  a, b = b, a + b  →  return a',
          correct: 'Right. Start with the first two numbers, repeat the update n times, then return `a`. It runs in O(n) time and O(1) memory.',
          wrong: 'Not yet. Set the starting values before the loop, put the update inside it, and return after the loop.',
          verify: [{ py: 'def fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint(fib(10))', expect: '55' }],
        },
      ),
    ),
    piece(
      'A table of answers',
      [
        P('Many dynamic-programming problems fill a **table**, where each entry is built from earlier ones. Here is "in how many ways can coins of 1 and 2 make up a total?". The table `dp[amount]` holds the number of ways for each amount.'),
        CODE('def ways(n):\n    dp = [1] + [0] * n        # one way to make 0: use nothing\n    for coin in (1, 2):\n        for amount in range(coin, n + 1):\n            dp[amount] += dp[amount - coin]\n    return dp[n]'),
      ],
      predict(
        'q6',
        'What does this print?',
        'def ways(n):\n    dp = [1] + [0] * n\n    for coin in (1, 2):\n        for amount in range(coin, n + 1):\n            dp[amount] += dp[amount - coin]\n    return dp[n]\n\nprint(ways(4))',
        ['3', 'The ways to make 4 from 1s and 2s are 1+1+1+1, 1+1+2 and 2+2, which is three.'],
        [
          ['2', 'There are three ways: 1+1+1+1, 1+1+2 and 2+2. (The order inside a way does not count as a new way.)'],
          ['4', 'Four would count 1+2+1 and 2+1+1 as separate from 1+1+2, but this table counts each combination once.'],
          ['5', 'There are only three combinations of 1s and 2s that sum to 4.'],
        ],
        { py: true },
      ),
      { deepDive: ['Dynamic programming is the idea behind many tools you will meet later: sequence alignment, the Viterbi algorithm and the shortest-path algorithms from the previous lesson all fill tables from smaller answers.'] },
    ),
  ],
  summary: [
    'Recursion needs a base case and a recursive case that moves toward it.',
    'A recursive call that does not shrink the problem never stops and ends in a RecursionError.',
    'When subproblems repeat, remember the answers: memoize (`functools.cache`) or build a table bottom-up.',
    'Dynamic programming turns exponential repeated work into linear or polynomial work.',
  ],
  goDeeper: [ERICKSON, { label: 'Python docs: functools.cache', url: 'https://docs.python.org/3/library/functools.html#functools.cache' }, { label: 'interactive-coding-challenges: recursion and dynamic programming', local: '01_Foundation/repos/interactive-coding-challenges/recursion_dynamic' }],
})
