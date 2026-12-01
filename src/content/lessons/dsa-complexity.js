import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ERICKSON = { label: 'Algorithms by Jeff Erickson (PDF in your folder)', local: '01_Foundation/pdfs/Algorithms_Jeff_Erickson.pdf' }
const BIGO = { label: 'Python wiki: time complexity of built-in operations', url: 'https://wiki.python.org/moin/TimeComplexity' }

export default lesson({
  id: 'dsa-complexity',
  title: 'Big-O: how algorithms scale',
  module: 'foundation',
  topic: 'dsa',
  minutes: 6,
  pieces: [
    piece(
      'Counting steps, not seconds',
      [
        P('Two programs can both be correct and still differ enormously in speed once the data gets large. **Big-O** describes how the number of steps **grows** as the input size `n` grows. It ignores constant factors and small details.'),
        P('If doubling the input roughly doubles the work, the algorithm is `O(n)`. If doubling it quadruples the work, it is `O(n²)`.'),
      ],
      mc(
        'q1',
        'A function takes 2 seconds for 1,000 items and about 8 seconds for 2,000 items. Which growth does that suggest?',
        ['O(n²): doubling the input roughly quadruples the time.', 'Twice the items took about four times as long, which is the signature of quadratic growth.'],
        [
          ['O(1): the time does not depend on the input.', 'The time clearly went up when the input doubled.'],
          ['O(n): the time doubles when the input doubles.', 'Linear growth would give about 4 seconds, not 8.'],
          ['O(log n): the time grows very slowly.', 'Logarithmic growth would add only a tiny amount when the input doubles.'],
        ],
      ),
      { goDeeper: [ERICKSON] },
    ),
    piece(
      'The common growth rates',
      [
        P('A handful of growth rates cover most code. From best to worst:'),
        TABLE(
          ['Name', 'Example'],
          ['`O(1)` constant', 'Reading `items[5]`, or looking up a dict key'],
          ['`O(log n)` logarithmic', 'Binary search in a sorted list'],
          ['`O(n)` linear', 'Looping once over a list'],
          ['`O(n log n)`', 'Good sorting algorithms such as merge sort'],
          ['`O(n²)` quadratic', 'A loop inside a loop over the same data'],
        ),
      ],
      mc(
        'q2',
        'You search a sorted list of one million numbers by repeatedly halving the range you look in. About how many steps does that need at most?',
        ['About 20 steps, because it is O(log n).', 'Halving a million items down to one takes about 20 steps. That is why binary search is so fast.'],
        [
          ['About 1,000,000 steps, because it is O(n).', 'That is a linear scan. Halving the range each time is much faster.'],
          ['About 1,000 steps, because it is O(√n).', 'Halving gives a logarithm, not a square root.'],
          ['Exactly 1 step, because it is O(1).', 'You still have to narrow the range down, so more than one step is needed.'],
        ],
      ),
      { goDeeper: [BIGO] },
    ),
    piece(
      'Nested loops multiply',
      [
        P('When one loop sits inside another, the inner body runs once for every pair of outer and inner steps. With `n` items in each, that is `n × n` runs.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'n = 4\ncount = 0\nfor i in range(n):\n    for j in range(n):\n        count += 1\nprint(count)',
        ['16', 'The inner body runs 4 times for each of the 4 outer steps, so 4 × 4 = 16. In general it is n², which is why nested loops get slow quickly.'],
        [
          ['4', 'That would be a single loop. The inner loop runs 4 times for every outer step.'],
          ['8', 'The loops multiply, they do not add. 4 × 4, not 4 + 4.'],
          ['24', 'There are two nested loops of 4, which gives 4 × 4 = 16.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Same answer, very different cost',
      [
        P('Often the right data structure changes the Big-O. Checking whether an item is in a **list** scans the list, which is `O(n)`. Checking a **set** or **dict** is `O(1)` on average.'),
        CODE('def has_duplicate(items):\n    seen = []\n    for item in items:\n        if item in seen:   # scans the whole list\n            return True\n        seen.append(item)\n    return False'),
      ],
      mc(
        'q4',
        'The function above is O(n²) because `item in seen` scans a list. What is the simplest change that makes the whole function O(n)?',
        ['Use a `set` for `seen`, with `seen.add(item)`.', 'A set answers "is it in here?" in about constant time, so each of the n items costs O(1) and the loop is O(n).'],
        [
          ['Sort `seen` after every append.', 'Sorting costs even more on each step, and `in` on a sorted list is still a scan.'],
          ['Replace `for` with `while`.', 'A different loop keyword does not change how many steps `in` takes.'],
          ['Use a tuple for `seen`.', 'A tuple is searched in the same slow way as a list, and it cannot be appended to.'],
        ],
      ),
    ),
    piece(
      'Reading Big-O off a dict',
      [
        P('Big-O is a way of talking about cost, so it helps to have the common cases memorised. Python\'s `dict` and `set` use a **hash table**, which you will meet in the next lesson.'),
      ],
      snippet(
        'q5',
        'What is the average time complexity of looking up a key in a Python dict? Write it in the form O(...).',
        {
          placeholder: 'O(...)',
          accept: ['O(1)'],
          hint: 'The time does not grow with the size of the dict.',
          near: [
            [/^O\(n\)$/, 'O(n) would mean scanning every key. A dict jumps straight to where the key should be, so the time does not grow with its size.'],
            [/^O\(logn\)$/, 'O(log n) is the cost of searching a sorted structure. A dict uses a hash to go directly to the right place.'],
          ],
          correct: 'Yes. On average a dict lookup takes constant time, O(1), however many keys it holds.',
          wrong: 'Not quite. Lookups in a dict take the same time however big it gets. Which growth rate is that?',
        },
      ),
    ),
    piece(
      'Big-O is a guide, not the whole story',
      [
        P('Big-O tells you what happens as data **grows**. For small inputs, a simple `O(n²)` method can beat a clever `O(n log n)` one, because constants matter when `n` is small.'),
        NOTE('Rule of thumb: pick a sensible structure first, measure if it is slow, then optimise the part that actually dominates.'),
      ],
      mc(
        'q6',
        'Your code compares every pair of items in a list of 20 items, which is O(n²). It runs in a millisecond. What should you do?',
        ['Leave it. For 20 items the cost is tiny, and simpler code is easier to get right.', 'Big-O matters when n grows. At 20 items there is nothing to fix, and clever code would only add bugs.'],
        [
          ['Rewrite it immediately, because O(n²) is always unacceptable.', 'It is only unacceptable when n becomes large. Measure before optimising.'],
          ['Switch to a language with better Big-O.', 'Big-O belongs to the algorithm, not the language.'],
          ['Add more loops so the work is spread out.', 'More loops would only add work.'],
        ],
      ),
    ),
  ],
  summary: [
    'Big-O describes how the number of steps grows with the input size, ignoring constants.',
    'Common rates, best to worst: O(1), O(log n), O(n), O(n log n), O(n²).',
    'A loop inside a loop over the same data is O(n²).',
    'Choosing a better data structure, such as a set instead of a list for membership checks, often changes the Big-O.',
  ],
  goDeeper: [ERICKSON, BIGO, { label: 'Open Data Structures by Pat Morin (PDF in your folder)', local: '01_Foundation/pdfs/Open_Data_Structures_Pat_Morin.pdf' }],
})
