import { CODE, LIST, NOTE, P, TABLE, arrange, blank, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const DOCS = { label: 'Python tutorial: data structures', url: 'https://docs.python.org/3/tutorial/datastructures.html' }

export default lesson({
  id: 'py-types-structures',
  title: 'Variables, types and core data structures',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'Names, values and types',
      [
        P('In Python a variable is a **name** that points to a value. The **type** belongs to the value, not to the name, so one name can point to different kinds of values over time.'),
        P('The everyday types are `int`, `float`, `str`, `bool` and `None`. Python checks types while the code runs, not before. This is called **dynamic typing**.'),
        CODE('x = 5\nprint(type(x).__name__)   # int\nx = "five"\nprint(type(x).__name__)   # str'),
      ],
      predict(
        'q1',
        'What does this print?',
        'count = 3\ncount = count + 0.5\nprint(type(count).__name__)',
        ['float', 'Adding a float to an int gives a float, so `count` now points to the value 3.5, which is a float.'],
        [
          ['int', 'The value 3.5 is not a whole number, so it cannot be an int.'],
          ['str', 'Nothing here turns a number into text.'],
          ['number', 'Python has no type called `number`. It has `int` and `float`.'],
        ],
        { py: true },
      ),
      { goDeeper: [DOCS] },
    ),
    piece(
      'Lists, tuples, dicts and sets',
      [
        P('Four built-in containers cover most needs. Pick by what you will do with the data.'),
        TABLE(
          ['Type', 'Ordered', 'Changeable', 'Use it for'],
          ['`list`', 'yes', 'yes', 'A sequence you add to and loop over'],
          ['`tuple`', 'yes', 'no', 'A fixed group, such as (x, y)'],
          ['`dict`', 'by insertion', 'yes', 'Looking up a value by its key'],
          ['`set`', 'no', 'yes', 'Unique items and fast "is it in here?" checks'],
        ),
      ],
      mc(
        'q2',
        'You process a stream of user ids and must check, very quickly, whether each id has been seen before. Each id should be stored once. Which structure fits best?',
        ['A `set`', 'A set stores each item once and answers "is it in here?" in roughly constant time, however many ids it holds.'],
        [
          ['A `list`', 'A list works, but checking membership scans the items one by one, which gets slow as it grows.'],
          ['A `tuple`', 'A tuple cannot change after it is created, so you could not add new ids as they arrive.'],
          ['A `str`', 'Joining ids into one string gives you no quick membership check and no clean way to add or remove an id.'],
        ],
      ),
    ),
    piece(
      'Slicing',
      [
        P('A slice `items[start:stop]` takes the items from `start` up to, but not including, `stop`. A negative index counts from the end, so `-1` is the last item.'),
        CODE('nums = [10, 20, 30, 40, 50]\nprint(nums[0:2])   # [10, 20]\nprint(nums[-2])    # 40'),
      ],
      predict(
        'q3',
        'What does this print?',
        'nums = [10, 20, 30, 40, 50]\nprint(nums[1:4], nums[-1])',
        ['[20, 30, 40] 50', 'The slice starts at index 1 (20) and stops before index 4, so it holds 20, 30 and 40. Index -1 is the last item, 50.'],
        [
          ['[20, 30, 40, 50] 50', 'The stop index is not included, so the slice ends before index 4 and 50 is left out.'],
          ['[10, 20, 30, 40] 10', 'The slice starts at index 1, not 0, and -1 is the last item, not the first.'],
          ['[20, 30, 40] 10', 'The slice is right, but -1 is the last item (50), not the first.'],
        ],
        { py: true },
      ),
      { deepDive: ['A slice always makes a new list. `nums[:]` is a quick way to copy a whole list, though it is a shallow copy: any lists nested inside are still shared.'] },
    ),
    piece(
      'Dictionaries for counting',
      [
        P('A dict maps keys to values. `d[key]` raises a `KeyError` if the key is missing, but `d.get(key, default)` returns the default instead.'),
        P('That makes `get` the natural tool for counting things, such as how often each word appears.'),
        CODE('counts = {}\ncounts["a"] = counts.get("a", 0) + 1\nprint(counts)   # {\'a\': 1}'),
      ],
      snippet(
        'q4',
        'Inside a loop over `words`, write the line that adds one to the count for `word` in the dict `counts`. A word you have not seen yet should start from 0.',
        {
          placeholder: 'counts[word] = ...',
          accept: ['counts[word] = counts.get(word, 0) + 1', 'counts[word] = 1 + counts.get(word, 0)'],
          hint: 'Use `counts.get(word, 0)` to read the current count safely.',
          near: [
            [/counts\[word\]\+=1/, 'That works only when `word` is already a key. For a new word Python raises a `KeyError`. `get()` supplies a starting value.'],
            [/counts\[word\]=counts\[word\]\+1/, 'Reading `counts[word]` fails with a `KeyError` for a word you have not counted yet. Use `get()` with a default.'],
          ],
          correct: 'Yes. `get(word, 0)` returns 0 for a new word, so the first time through you store 1.',
          wrong: 'Not quite. Read the current count with `counts.get(word, 0)`, add 1, and store it back under `word`.',
          verify: [{ py: "words = ['a', 'b', 'a']\ncounts = {}\nfor word in words:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)", expect: "{'a': 2, 'b': 1}" }],
        },
      ),
    ),
    piece(
      'Removing duplicates, keeping order',
      [
        P('A `set` alone forgets order. To remove duplicates **and** keep the first appearance of each item, combine a set (for fast "seen it?" checks) with a list (for the order).'),
      ],
      arrange(
        'q5',
        'Tap the lines in the right order to keep the first copy of every item.',
        [
          [0, 'seen = set()'],
          [0, 'unique = []'],
          [0, 'for item in items:'],
          [1, 'if item not in seen:'],
          [2, 'seen.add(item)'],
          [2, 'unique.append(item)'],
        ],
        {
          alt: [[2, 1, 3, 4, 5, 6]],
          solution: 'seen = set()  →  unique = []  →  for  →  if not seen  →  add  →  append',
          correct: 'That works. The two empty containers are created first (in either order), then the loop checks each item against `seen` before adding it to both.',
          wrong: 'Not yet. Create `seen` and `unique` before the loop, check `item not in seen` before you add it, and `seen.add` before or after `append` both work but both must sit inside the `if`.',
          verify: [{ py: "items = [3, 1, 3, 2, 1]\nseen = set()\nunique = []\nfor item in items:\n    if item not in seen:\n        seen.add(item)\n        unique.append(item)\nprint(unique)", expect: '[3, 1, 2]' }],
        },
      ),
    ),
    piece(
      'Two names, one list',
      [
        P('Assigning a list to another name does **not** copy it. Both names point to the same list, so changing it through one name changes what the other sees.'),
        NOTE('Copying a list on purpose: `b = a.copy()`.'),
      ],
      fixbug(
        'q6',
        'The goal is to add 4 to `b` while leaving `a` as [1, 2, 3]. Find the line that causes the problem, then pick the fix.',
        [
          [0, 'a = [1, 2, 3]'],
          [0, 'b = a'],
          [0, 'b.append(4)'],
          [0, 'print(a)   # we want [1, 2, 3]'],
        ],
        2,
        'b = a.copy()',
        [
          ['b = a.pop()', '`pop()` removes the last item and returns it. `b` would be the number 3, not a list.'],
          ['b = a.reverse()', '`reverse()` changes `a` in place and returns `None`, so `b` would be `None`.'],
          ['b = a.sort()', '`sort()` changes `a` in place and returns `None`, so `b` would be `None`.'],
        ],
        {
          lineWhy: { 1: 'Creating the list is fine.', 3: '`append` is fine. The trouble is that `b` and `a` are the same list.', 4: 'Printing is fine. It just shows what happened earlier.' },
          correct: '`b = a` only gives the same list a second name. `a.copy()` builds a new list, so appending to `b` no longer touches `a`.',
          verify: [{ py: 'a = [1, 2, 3]\nb = a.copy()\nb.append(4)\nprint(a)', expect: '[1, 2, 3]' }],
        },
      ),
    ),
  ],
  summary: [
    'A variable is a name pointing to a value, and the type belongs to the value.',
    'Choose lists for sequences, tuples for fixed groups, dicts for lookups by key and sets for uniqueness and fast membership checks.',
    'Slices stop before the stop index, and negative indexes count from the end.',
    '`dict.get(key, default)` is the safe way to read a key that may be missing.',
    'Assignment never copies a list: use `.copy()` when you need an independent one.',
  ],
  goDeeper: [
    DOCS,
    { label: 'interactive-coding-challenges: arrays and strings', local: '01_Foundation/repos/interactive-coding-challenges/arrays_strings' },
  ],
})
