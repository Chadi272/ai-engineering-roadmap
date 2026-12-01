import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const SORTING = { label: 'Python docs: Sorting HOW TO', url: 'https://docs.python.org/3/howto/sorting.html' }

const BSEARCH = (update) => `def bsearch(items, target):\n    lo, hi = 0, len(items) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if items[mid] == target:\n            return mid\n        if items[mid] < target:\n            ${update}\n        else:\n            hi = mid - 1\n    return -1`

export default lesson({
  id: 'dsa-sorting-searching',
  title: 'Sorting and searching',
  module: 'foundation',
  topic: 'dsa',
  minutes: 7,
  pieces: [
    piece(
      'Binary search',
      [
        P('If a list is **sorted**, you do not need to look at every item. Look at the middle: if it is too small, the target must be in the right half, otherwise in the left half. Discard the other half and repeat. Each step halves the search, so it takes `O(log n)` steps.'),
      ],
      predict(
        'q1',
        'What does this print?',
        `${BSEARCH('lo = mid + 1')}\n\nprint(bsearch([1, 3, 5, 7, 9, 11], 7))`,
        ['3', 'The function returns the **index** of the target. The value 7 sits at index 3 in the list.'],
        [
          ['7', 'The function returns the position of the target, not the target itself.'],
          ['4', 'Indexes start at 0, so the fourth item has index 3.'],
          ['-1', 'It returns -1 only when the target is not in the list. 7 is in the list.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A subtle bug',
      [
        P('Binary search is famous for small mistakes. If the middle item is too small, the target cannot be **at** the middle, so the new lower bound must skip past it.'),
      ],
      fixbug(
        'q2',
        'This binary search sometimes never finishes. Find the line, then pick the fix.',
        [
          [0, 'def bsearch(items, target):'],
          [1, 'lo, hi = 0, len(items) - 1'],
          [1, 'while lo <= hi:'],
          [2, 'mid = (lo + hi) // 2'],
          [2, 'if items[mid] == target:'],
          [3, 'return mid'],
          [2, 'if items[mid] < target:'],
          [3, 'lo = mid'],
          [2, 'else:'],
          [3, 'hi = mid - 1'],
          [1, 'return -1'],
        ],
        8,
        'lo = mid + 1',
        [
          ['lo = mid - 1', 'This moves the lower bound backwards, so the search can go in the wrong direction and never narrows.'],
          ['hi = mid + 1', 'This changes the upper bound, which is the wrong end when the middle item is too small.'],
          ['lo = mid + 2', 'This skips an item that might be the target, so the search could miss it.'],
        ],
        {
          lineWhy: { 2: 'Setting up the bounds is correct.', 3: 'The loop should run while the range is non-empty. That is correct.', 4: 'The middle of the range is computed correctly.', 6: 'The match returns the position. That is correct.', 7: 'This is the right test.', 10: 'The upper bound moves correctly in the other branch.', 11: 'Returning -1 when nothing is found is correct.' },
          correct: 'With `lo = mid`, if `lo` and `hi` are one apart and the middle item is too small, `mid` stays equal to `lo` and the range never shrinks. The middle has already been checked, so the new lower bound is `mid + 1`.',
          verify: [{ py: `${BSEARCH('lo = mid + 1')}\n\nprint(bsearch([1, 3, 5, 7, 9, 11], 11), bsearch([1, 3, 5], 4))`, expect: '5 -1' }],
        },
      ),
    ),
    piece(
      'Sorted first, or not at all',
      [
        P('Binary search only works on **sorted** data. On unsorted data it can skip the target and give a wrong answer. If you will search many times, sort once, then search quickly each time. If you search only once, a plain scan is cheaper than sorting first.'),
      ],
      mc(
        'q3',
        'You have 1,000,000 unsorted numbers and need to check just **one** value. What is the cheapest approach?',
        ['Scan the list once, which is O(n).', 'Sorting costs O(n log n), more than a single scan. Sorting pays off only if you search many times.'],
        [
          ['Sort the list, then use binary search.', 'Sorting first costs O(n log n), which is more than one O(n) scan.'],
          ['Use binary search directly on the unsorted list.', 'Binary search needs sorted data. On unsorted data it can miss the value.'],
          ['Build a graph of the numbers.', 'A graph adds work and gives no benefit for a single lookup.'],
        ],
      ),
    ),
    piece(
      'Sorting in Python',
      [
        P('Python\'s built-in `sorted()` returns a new sorted list, and `list.sort()` sorts in place. Both take a `key` function that says **what to sort by**.'),
        CODE('words = ["pear", "fig", "banana"]\nprint(sorted(words, key=len))   # [\'fig\', \'pear\', \'banana\']'),
      ],
      snippet(
        'q4',
        'Write the expression that returns the list `words` sorted by length, shortest first.',
        {
          placeholder: 'sorted(...)',
          accept: ['sorted(words, key=len)'],
          hint: 'Use `sorted` with a `key=` argument, and `len` as the key function.',
          near: [
            [/^sorted\(words\)$/, '`sorted(words)` sorts alphabetically by default. To sort by length, tell it what to sort by with `key=`.'],
            [/^words\.sort\(/, '`words.sort(...)` sorts in place and returns `None`, so it is not an expression that gives you the sorted list.'],
          ],
          correct: 'Yes. `key=len` makes Python compare the lengths of the words, not the words themselves.',
          wrong: 'Not quite. Use `sorted`, pass `words`, and add `key=len`.',
          verify: [{ py: 'words = ["pear", "fig", "banana"]\nprint(sorted(words, key=len))', expect: "['fig', 'pear', 'banana']" }],
        },
      ),
    ),
    piece(
      'Sorting is stable',
      [
        P('Python\'s sort is **stable**: when two items compare as equal, they keep the order they had before. That lets you sort in stages, for example by name first and then by score.'),
      ],
      predict(
        'q5',
        'What does this print?',
        'pairs = [("b", 2), ("a", 2), ("c", 1)]\nprint(sorted(pairs, key=lambda p: p[1]))',
        ["[('c', 1), ('b', 2), ('a', 2)]", 'Sorted by the number, `c` (1) comes first. `b` and `a` tie on 2, and a stable sort keeps them in their original order, so `b` stays before `a`.'],
        [
          ["[('a', 2), ('b', 2), ('c', 1)]", 'The key is the number, not the letter. Items are not sorted by their letter here.'],
          ["[('c', 1), ('a', 2), ('b', 2)]", 'A stable sort keeps tied items in their original order, and `b` was before `a`.'],
          ["[('b', 2), ('a', 2), ('c', 1)]", 'This is the original order. The sort puts the smallest number first.'],
        ],
        { py: true },
      ),
      { deepDive: ['Python uses Timsort, a hybrid of merge sort and insertion sort. It is stable, runs in O(n log n) in the worst case, and is very fast on data that is already partly sorted.'], goDeeper: [SORTING] },
    ),
    piece(
      'Which sort in practice?',
      [
        TABLE(
          ['Algorithm', 'Typical time', 'Note'],
          ['Insertion sort', 'O(n²)', 'Simple; fine for tiny lists'],
          ['Merge sort', 'O(n log n)', 'Splits, sorts halves, merges; stable'],
          ['Quicksort', 'O(n log n) average', 'Fast in practice; worst case O(n²)'],
          ['Python `sorted()`', 'O(n log n)', 'Timsort; stable and well tuned'],
        ),
        NOTE('Writing your own sort is a great way to learn, and almost never the right call in a real project.'),
      ],
      mc(
        'q6',
        'You need to sort a million records in a real application. What should you do?',
        ['Use the built-in `sorted()` or `list.sort()`.', 'It is O(n log n), stable, thoroughly tested and written in fast C code. A hand-written sort would be slower and riskier.'],
        [
          ['Write your own insertion sort.', 'Insertion sort is O(n²), which would be painfully slow on a million records.'],
          ['Write your own quicksort for speed.', 'The built-in sort is already faster in practice and handles awkward cases that hand-written code often gets wrong.'],
          ['Do not sort; search each record one by one.', 'That repeats work and is far slower when you need ordered data.'],
        ],
      ),
    ),
  ],
  summary: [
    'Binary search halves a sorted list each step, taking O(log n). It needs sorted data and careful bounds: `lo = mid + 1`.',
    'For a single lookup in unsorted data, a plain scan beats sorting first.',
    '`sorted(items, key=...)` sorts by whatever the key function returns.',
    'Python\'s sort is stable and O(n log n). In real code, use it rather than your own.',
  ],
  goDeeper: [SORTING, { label: 'interactive-coding-challenges: sorting and searching', local: '01_Foundation/repos/interactive-coding-challenges/sorting_searching' }, { label: 'Algorithms by Jeff Erickson (PDF in your folder)', local: '01_Foundation/pdfs/Algorithms_Jeff_Erickson.pdf' }],
})
