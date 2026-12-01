import { CODE, FLOW, NOTE, P, blank, lesson, mc, piece, predict } from '../kit.js'

const BOOK = { label: 'Architecture Patterns with Python (cosmicpython) in your folder', local: '01_Foundation/repos/book' }

export default lesson({
  id: 'sa-clean-architecture',
  title: 'Domain model, repository and service layer',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 7,
  pieces: [
    piece(
      'The domain model',
      [
        P('The **domain model** is your business rules written as plain Python objects and functions, with no database, web framework or API code inside. If you run a shop, it holds ideas like `Order` and `Product`. If you build a RAG system, it holds ideas like `Document` and `Chunk`.'),
        P('Keeping it free of technical details makes it easy to understand and to test, because nothing needs to be running except Python.'),
      ],
      mc(
        'q1',
        'What belongs in the domain model?',
        ['The business rules, as plain Python objects, with no database or web code.', 'Because it does not depend on technology, you can test the rules quickly, and change the database or framework later without touching them.'],
        [
          ['SQL queries and connection strings.', 'Those are storage details, which belong outside the domain model.'],
          ['HTTP request handling and JSON parsing.', 'That is web code. The domain model should know nothing about it.'],
          ['Settings for the web server.', 'Server settings are infrastructure, not business rules.'],
        ],
      ),
      { goDeeper: [{ label: 'Chapter: Domain Modeling', local: '01_Foundation/repos/book/chapter_01_domain_model.asciidoc' }] },
    ),
    piece(
      'The repository pattern',
      [
        P('Somewhere, objects must be saved and loaded. A **repository** is an object that looks like a simple collection (`add`, `get`) and hides how storage really works. The rest of the code asks the repository for things and never writes SQL itself.'),
        P('The big win is testing: in tests you swap the real, slow database repository for a **fake** one that just keeps items in memory.'),
        CODE('class FakeRepository:\n    def __init__(self, items):\n        self._items = set(items)\n\n    def add(self, item):\n        self._items.add(item)\n\n    def list(self):\n        return list(self._items)'),
      ],
      blank(
        'q2',
        'Fill the blank to complete the in-memory repository\'s `add` method.',
        'class FakeRepository:\n    def __init__(self, items):\n        self._items = set(items)\n\n    def add(self, item):\n        self._items.___(item)',
        ['add'],
        'Yes. A `set` gets new items with `add`. Because the fake only uses plain Python, tests need no database.',
        'A set has a method for putting an item in. It is not `append`, which belongs to lists.',
        { verify: [{ py: 'class FakeRepository:\n    def __init__(self, items):\n        self._items = set(items)\n\n    def add(self, item):\n        self._items.add(item)\n\n    def list(self):\n        return list(self._items)\n\nr = FakeRepository(["a"])\nr.add("b")\nprint(sorted(r.list()))', expect: "['a', 'b']" }] },
      ),
      { goDeeper: [{ label: 'Chapter: Repository Pattern', local: '01_Foundation/repos/book/chapter_02_repository.asciidoc' }] },
    ),
    piece(
      'Why swap in a fake?',
      [
        P('Tests that touch a real database are slow, need set-up and clean-up, and fail for reasons that have nothing to do with your logic. Tests that use a fake repository run in milliseconds and fail only when your own code is wrong.'),
      ],
      mc(
        'q3',
        'Why is a fake in-memory repository useful in tests?',
        ['Tests run fast and need no database, so a failure points at your own logic.', 'Nothing external can fail, so the test checks only the business behaviour.'],
        [
          ['It checks that the real database is configured properly.', 'A fake never touches the real database. That needs a separate kind of test.'],
          ['It makes the production app faster.', 'The fake is only used in tests. It does not run in production.'],
          ['It removes the need to write tests.', 'It makes tests easier to write and run. It does not replace them.'],
        ],
      ),
    ),
    piece(
      'The service layer',
      [
        P('A **service layer** holds each use case, such as "register a user" or "allocate stock", as a function. It coordinates: load things through the repository, ask the domain model to do the work, and save the result. Web handlers stay thin and just call the service.'),
        FLOW(['Web request'], ['Handler', 'thin: parse input, call the service'], ['Service function', 'runs the use case'], ['Repository and domain model']),
      ],
      predict(
        'q4',
        'What does this print?',
        'class FakeRepo:\n    def __init__(self):\n        self.saved = []\n    def add(self, x):\n        self.saved.append(x)\n\ndef register(name, repo):\n    repo.add(name.strip().title())\n\nrepo = FakeRepo()\nregister("  ada lovelace ", repo)\nprint(repo.saved)',
        ["['Ada Lovelace']", 'The service strips the spaces and capitalises each word, then asks the repository to save it. The fake repository just keeps it in a list.'],
        [
          ["['  ada lovelace ']", 'The service cleans the name with `strip()` and `title()` before saving.'],
          ['[]', 'The service calls `repo.add`, so something was saved.'],
          ["['ada lovelace']", '`title()` capitalises the first letter of each word.'],
        ],
        { py: true },
      ),
      { goDeeper: [{ label: 'Chapter: Service Layer', local: '01_Foundation/repos/book/chapter_04_service_layer.asciidoc' }] },
    ),
    piece(
      'Keep handlers thin',
      [
        P('When business logic is written inside web handlers, it can only be tested through the web, it gets copied into every new endpoint, and it becomes tangled with HTTP details.'),
        NOTE('An AI app has the same shape: the endpoint receives a question, a service function runs the retrieval and generation steps, and repositories fetch the documents.'),
      ],
      mc(
        'q5',
        'Your web endpoint contains 80 lines of rules about who is allowed to cancel an order. A second endpoint needs the same rules. What is the best refactoring?',
        ['Move the rules into a service function, and have both endpoints call it.', 'The rules live in one place, are testable without the web layer, and any new endpoint can reuse them.'],
        [
          ['Copy the 80 lines into the second endpoint.', 'Duplicated rules drift apart and get out of sync.'],
          ['Put the rules in the database as a column.', 'Rules are logic, not data. A column cannot express them.'],
          ['Leave it. Endpoints should hold business logic.', 'Thin endpoints are easier to test and reuse. Logic should live below them.'],
        ],
      ),
    ),
    piece(
      'Depend on abstractions',
      [
        P('The principle behind all of this is **dependency inversion**: high-level business code should depend on a simple interface, and low-level details such as the database should plug in behind it. Dependencies point **inward**, toward the domain, never outward from it.'),
        P('You saw the practical form in the earlier lesson on dependency injection: pass the helper in instead of creating it inside.'),
      ],
      mc(
        'q6',
        'Which design follows dependency inversion?',
        ['The domain code depends on a repository interface, and a database class implements it.', 'The business code only knows the simple interface, so any storage that implements it, real or fake, can be plugged in.'],
        [
          ['The domain code imports the database library and calls it directly.', 'Then the business logic is tied to one database and cannot be tested without it.'],
          ['The database class imports every business rule.', 'The dependency arrows should point toward the domain, not away from it.'],
          ['There are no classes, only global variables.', 'Globals hide dependencies and make code hard to test.'],
        ],
      ),
    ),
  ],
  summary: [
    'The domain model holds the business rules as plain Python, with no database or web code.',
    'A repository hides storage behind simple `add` and `get` methods, and tests can use an in-memory fake.',
    'The service layer holds each use case as a function, so web handlers stay thin.',
    'Dependency inversion: business code depends on interfaces, and details plug in behind them.',
  ],
  goDeeper: [BOOK],
})
