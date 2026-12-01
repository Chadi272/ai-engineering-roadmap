import { CODE, NOTE, P, blank, fixbug, lesson, mc, piece, predict } from '../kit.js'

const DOCS = { label: 'Python docs: dataclasses', url: 'https://docs.python.org/3/library/dataclasses.html' }

export default lesson({
  id: 'py-classes-dataclasses',
  title: 'Classes and dataclasses',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'A class bundles data and behaviour',
      [
        P('A **class** is a blueprint. Calling it creates an **instance**. Each instance keeps its own data in attributes such as `self.value`, and shares the methods the class defines.'),
        CODE('class Counter:\n    def __init__(self):\n        self.value = 0\n\n    def inc(self):\n        self.value += 1'),
      ],
      predict(
        'q1',
        'What does the last line print?',
        'class Counter:\n    def __init__(self):\n        self.value = 0\n    def inc(self):\n        self.value += 1\n\na = Counter()\nb = Counter()\na.inc()\na.inc()\nprint(a.value, b.value)',
        ['2 0', '`self.value` belongs to each instance. `a` was incremented twice, and `b` was never touched, so it still holds 0.'],
        [
          ['2 2', 'Each instance has its own `value`. Changing it on `a` does not change `b`.'],
          ['0 0', '`a.inc()` ran twice, so `a.value` is 2.'],
          ['1 1', 'Nothing here is shared, and `a.inc()` ran twice.'],
        ],
        { py: true },
      ),
      { goDeeper: [{ label: 'Python tutorial: classes', url: 'https://docs.python.org/3/tutorial/classes.html' }] },
    ),
    piece(
      'Class attributes are shared',
      [
        P('An attribute defined in the class body, outside any method, belongs to the **class** and is shared by every instance. That is handy for constants, and a trap for mutable values such as lists.'),
      ],
      predict(
        'q2',
        'What does the last line print?',
        'class Bag:\n    items = []\n    def add(self, x):\n        self.items.append(x)\n\na = Bag()\nb = Bag()\na.add(1)\nprint(b.items)',
        ['[1]', '`items` is defined on the class, so `a` and `b` use the same list. Adding through `a` shows up through `b`.'],
        [
          ['[]', 'This would be true if each instance had its own list. Here the list lives on the class.'],
          ['[1, 1]', '`add` ran only once.'],
          ['An error', 'The code is valid: `self.items` finds the class attribute when the instance has none.'],
        ],
        { py: true },
      ),
      { deepDive: ['The fix is to create the list per instance, inside `__init__`: `self.items = []`.'] },
    ),
    piece(
      'Dataclasses write the boring parts',
      [
        P('Many classes only hold data. The `@dataclass` decorator reads the annotated fields and writes `__init__`, `__repr__` and `__eq__` for you.'),
        CODE('from dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n\nprint(Point(1, 2))   # Point(x=1, y=2)'),
      ],
      blank(
        'q3',
        'Fill the blank to turn this class into a dataclass.',
        'from dataclasses import dataclass\n\n___\nclass Point:\n    x: int\n    y: int',
        ['@dataclass', '@dataclass()'],
        'Yes. The decorator generates `__init__`, `__repr__` and `__eq__` from the annotated fields.',
        'The decorator has the same name as the function you imported.',
        { verify: [{ py: 'from dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n\nprint(Point(1, 2))', expect: 'Point(x=1, y=2)' }] },
      ),
    ),
    piece(
      'Equality for free',
      [
        P('Two instances of an ordinary class are equal only if they are the **same object**. A dataclass compares **field by field**, so two points with the same values are equal.'),
      ],
      predict(
        'q4',
        'What does the last line print?',
        'from dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n\nprint(Point(1, 2) == Point(1, 2))',
        ['True', 'The generated `__eq__` compares the fields. Both points hold x=1 and y=2, so they are equal.'],
        [
          ['False', 'That would be the answer for a plain class with no `__eq__`. A dataclass generates one that compares the fields.'],
          ['Point(x=1, y=2)', '`==` gives `True` or `False`, never an object.'],
          ['An error', 'Comparing dataclass instances with `==` is allowed and common.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Mutable defaults in dataclasses',
      [
        P('The same mutable-default trap exists here, but a dataclass refuses to let you fall into it. For a list or dict default, use `field(default_factory=list)`, which builds a fresh list for every instance.'),
        NOTE('Immutable defaults such as numbers and strings are fine: `count: int = 0`.'),
      ],
      fixbug(
        'q5',
        'This class raises an error as soon as Python reads it. Find the line, then pick the fix.',
        [
          [0, 'from dataclasses import dataclass, field'],
          [0, '@dataclass'],
          [0, 'class Document:'],
          [1, 'text: str'],
          [1, 'tags: list = []'],
        ],
        5,
        'tags: list = field(default_factory=list)',
        [
          ['tags: list = None', 'This avoids the error, but `tags` would be `None`, so `doc.tags.append(...)` would fail. The goal is an empty list for each document.'],
          ['tags: list = list', 'The default would be the `list` type itself, not an empty list.'],
          ['tags = []', 'Without an annotation this is not a field at all, so it becomes a shared class attribute again.'],
        ],
        {
          lineWhy: { 1: 'The import is fine. It brings in `field`, which the fix needs.', 2: 'The decorator is correct.', 3: 'The class line is correct.', 4: 'An immutable `str` field is fine.' },
          correct: 'A dataclass rejects a plain list default with a `ValueError`. `field(default_factory=list)` calls `list()` for each new instance, so documents never share one list.',
          verify: [{ py: 'from dataclasses import dataclass, field\n\n@dataclass\nclass Document:\n    text: str\n    tags: list = field(default_factory=list)\n\nprint(Document("hi").tags)', expect: '[]' }],
        },
      ),
    ),
    piece(
      'Passing things in',
      [
        P('A class that builds its own helper inside `__init__` is hard to test, because you cannot swap that helper out. Passing the helper in as a parameter is called **dependency injection**. It is a theme of the *Architecture Patterns with Python* book in your folder.'),
        CODE('class Retriever:\n    def __init__(self, embedder):\n        self.embedder = embedder   # given, not created here'),
      ],
      mc(
        'q6',
        'A `Retriever` needs an embedding model. Which design is easiest to test without calling a real, slow, paid model?',
        ['Pass the embedding model into `__init__`, so a test can hand in a fake one.', 'The class only needs something with the right method, so tests can supply a tiny fake that returns fixed numbers.'],
        [
          ['Create the real model inside `__init__`.', 'Every test would load the real model. You cannot replace it without editing the class.'],
          ['Make `Retriever` inherit from the model class.', 'This ties the two together tightly, and a retriever is not a kind of model. It is something that uses one.'],
          ['Store the model in a global variable.', 'Hidden globals make tests depend on each other and hide what the class needs.'],
        ],
      ),
      { goDeeper: [{ label: 'Architecture Patterns with Python: dependency injection chapter', local: '01_Foundation/repos/book/chapter_13_dependency_injection.asciidoc' }] },
    ),
  ],
  summary: [
    'Each instance keeps its own attributes in `self`; attributes on the class body are shared by all instances.',
    '`@dataclass` writes `__init__`, `__repr__` and `__eq__` from the annotated fields.',
    'Use `field(default_factory=list)` for list or dict defaults, never a bare `[]`.',
    'Passing collaborators into a class (dependency injection) makes it easy to test with fakes.',
  ],
  goDeeper: [DOCS, { label: 'Architecture Patterns with Python (cosmicpython) in your folder', local: '01_Foundation/repos/book' }],
})
