import { CODE, NOTE, P, arrange, blank, lesson, mc, piece, predict } from '../kit.js'

const DOCS = { label: 'Python tutorial: defining functions', url: 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions' }

export default lesson({
  id: 'py-functions-comprehensions',
  title: 'Functions, comprehensions and generators',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'Functions return what you tell them to',
      [
        P('A function runs when you call it, and hands a value back only through `return`. A function that never reaches a `return` gives back `None`.'),
        CODE('def double(n):\n    return n * 2\n\nprint(double(4))   # 8'),
      ],
      predict(
        'q1',
        'What does this print?',
        'def add(a, b):\n    a + b\n\nprint(add(2, 3))',
        ['None', 'The line `a + b` calculates 5 and throws it away. With no `return`, the function gives back `None`.'],
        [
          ['5', 'The sum is calculated but never returned, so the caller never receives it.'],
          ['2 3', 'Python prints only what `print` is given, and that is the value the function returned.'],
          ['An error', 'The code is valid. A function without `return` is allowed and simply returns `None`.'],
        ],
        { py: true },
      ),
      { goDeeper: [DOCS] },
    ),
    piece(
      'The mutable default trap',
      [
        P('Default values are created **once**, when the function is defined, not each time it is called. If the default is a list or dict that the function changes, those changes pile up between calls.'),
        CODE('def add_item(item, items=[]):\n    items.append(item)\n    return items'),
        NOTE('The safe pattern is `items=None`, then `if items is None: items = []` inside the function.'),
      ],
      predict(
        'q2',
        'What does the last line print?',
        'def add_item(item, items=[]):\n    items.append(item)\n    return items\n\nadd_item("a")\nprint(add_item("b"))',
        ["['a', 'b']", "Both calls share the one default list, so it still holds 'a' from the first call when 'b' is added."],
        [
          ["['b']", 'This is what you would expect if every call got a fresh list. A default is built once and reused.'],
          ["['a']", "The second call appends 'b' to the same list as well."],
          ["['b', 'a']", 'Items are appended to the end, so the order is the order of the calls.'],
        ],
        { py: true },
      ),
      { deepDive: ['This is one of the most common Python bugs in real code. It is also why many linters warn about mutable defaults.'] },
    ),
    piece(
      'List comprehensions',
      [
        P('A comprehension builds a list in one line: `[expression for item in items if condition]`. The `if` part is optional and keeps only the items that pass.'),
        CODE('nums = [1, 2, 3, 4, 5, 6]\nsquares = [n * n for n in nums]\nprint(squares)   # [1, 4, 9, 16, 25, 36]'),
      ],
      blank(
        'q3',
        'Fill the blank so `squares` holds the squares of the even numbers only.',
        'nums = [1, 2, 3, 4, 5, 6]\nsquares = [n * n for n in nums if ___]',
        ['n % 2 == 0', 'n%2==0', 'not n % 2', 'not n%2'],
        'Yes. `n % 2` is the remainder after dividing by 2, so `n % 2 == 0` is true for even numbers. The result is [4, 16, 36].',
        'The condition should be true only for even numbers. An even number leaves a remainder of 0 when divided by 2.',
        { verify: [{ py: 'nums = [1, 2, 3, 4, 5, 6]\nsquares = [n * n for n in nums if n % 2 == 0]\nprint(squares)', expect: '[4, 16, 36]' }] },
      ),
    ),
    piece(
      'Generators produce values on demand',
      [
        P('A function with `yield` is a **generator**. It does not build the whole result. It hands out one value each time you ask, then pauses until you ask again.'),
        P('That keeps memory use small, which matters when the data is a huge file or an endless stream.'),
      ],
      predict(
        'q4',
        'What does the last line print?',
        'def count_up(limit):\n    n = 1\n    while n <= limit:\n        yield n\n        n += 1\n\ngen = count_up(3)\nprint(next(gen), next(gen))',
        ['1 2', 'Each `next(gen)` runs the function until the next `yield`. The first call gives 1 and the second gives 2. The generator then waits at the second `yield`.'],
        [
          ['1 2 3', 'Only two values were asked for. A generator gives one value per `next` call.'],
          ['[1, 2, 3]', 'A generator does not build a list. It produces values one at a time when asked.'],
          ['3 3', 'Nothing here runs to the end. Each `next` stops at the next `yield`.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A generator in practice',
      [
        P('Generators shine for pipelines: read a line, clean it, pass it on, never holding the whole file. Below is a small generator that skips blank lines and strips spaces.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to build the generator.',
        [
          [0, 'def clean_lines(lines):'],
          [1, 'for line in lines:'],
          [2, 'line = line.strip()'],
          [2, 'if line:'],
          [3, 'yield line'],
        ],
        {
          solution: 'def  →  for  →  strip  →  if line  →  yield',
          correct: 'Right. Each line is stripped first, so a line of only spaces becomes empty and is skipped by `if line:`.',
          wrong: 'Not yet. The `def` comes first, then the loop. A line must be stripped before you test whether it is empty, and `yield` comes last.',
          verify: [{ py: "def clean_lines(lines):\n    for line in lines:\n        line = line.strip()\n        if line:\n            yield line\n\nprint(list(clean_lines(['a ', ' ', 'b'])))", expect: "['a', 'b']" }],
        },
      ),
    ),
    piece(
      'Choosing a list or a generator',
      [
        P('A list holds every item in memory at once, and you can index it or loop over it many times. A generator holds almost nothing, but you can loop over it only once.'),
        P('So: use a list when you need all the items together or will reuse them. Use a generator when you process items one at a time, especially large ones.'),
      ],
      mc(
        'q6',
        'You must scan a 20 GB log file and keep only the lines that contain ERROR. Which approach is best?',
        ['Loop over the file lazily and `yield` only the matching lines.', 'Only one line is in memory at a time, so the file can be far bigger than your RAM.'],
        [
          ['Read the whole file into a list with `readlines()`, then filter it.', '`readlines()` loads all 20 GB into memory first, which is likely to crash or crawl.'],
          ['Sort the lines first so ERROR lines are together.', 'Sorting needs every line in memory and changes the order. It does not solve the memory problem.'],
          ['Use a `tuple` instead of a list.', 'A tuple still holds all the items in memory. The problem is loading everything, not the container type.'],
        ],
      ),
    ),
  ],
  summary: [
    'A function returns a value only through `return`; without one, it returns `None`.',
    'Default values are built once, so never use a mutable default such as `[]`: use `None` and create the list inside.',
    'A comprehension builds a list in one line, with an optional `if` to filter.',
    'A generator uses `yield` to hand out values one at a time, keeping memory small.',
  ],
  goDeeper: [
    DOCS,
    { label: 'Python tutorial: generators', url: 'https://docs.python.org/3/tutorial/classes.html#generators' },
  ],
})
