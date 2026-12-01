import { CODE, NOTE, P, arrange, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const ERRORS = { label: 'Python tutorial: errors and exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' }
const JSONDOC = { label: 'Python docs: json', url: 'https://docs.python.org/3/library/json.html' }

export default lesson({
  id: 'py-errors-files-json',
  title: 'Errors, files and JSON',
  module: 'foundation',
  topic: 'python',
  minutes: 7,
  pieces: [
    piece(
      'try, except and finally',
      [
        P('Code that can fail goes in a `try` block. If an error happens, Python jumps to the matching `except`. A `finally` block runs **always**, whether or not there was an error, which makes it the place for clean-up.'),
        CODE('try:\n    n = int(text)\nexcept ValueError:\n    n = -1\nfinally:\n    print("done")'),
      ],
      predict(
        'q1',
        'What does this print?',
        'def parse(text):\n    try:\n        return int(text)\n    except ValueError:\n        return -1\n    finally:\n        print("done")\n\nprint(parse("x"))',
        ['done, then -1', '`int("x")` raises a `ValueError`, so the `except` returns -1. The `finally` block still runs before the function actually returns, so "done" prints first, then -1.'],
        [
          ['-1 only', 'The `finally` block always runs, even when a `return` is waiting, so "done" is printed too.'],
          ['-1, then done', '`finally` runs while the function is returning, before the caller gets -1 and prints it.'],
          ['A ValueError traceback', 'The `except ValueError` catches the error, so the program does not crash.'],
        ],
        { py: true, expect: 'done\n-1' },
      ),
      { goDeeper: [ERRORS] },
    ),
    piece(
      'Catch the error you expect',
      [
        P('Name the exception you know how to handle. A bare `except:` catches **everything**, including typos in your own code and the user pressing Ctrl+C, and then hides them.'),
        NOTE('Good habit: catch narrowly, handle it properly, and let anything unexpected crash loudly so you notice.'),
      ],
      mc(
        'q2',
        'Why is a bare `except:` that silently ignores errors a bad idea?',
        ['It hides real bugs along with the error you expected, so problems go unnoticed.', 'A typo or a missing variable raises an error too. A bare `except:` swallows it, and the program carries on with wrong results.'],
        [
          ['It makes the program slower.', 'Speed is not the issue. The danger is silently hiding errors.'],
          ['Python does not allow it.', 'It is allowed, which is part of the problem.'],
          ['It only works for file errors.', 'A bare `except:` catches every kind of exception, not just file errors.'],
        ],
      ),
    ),
    piece(
      'Files and the with statement',
      [
        P('`with open(...) as f:` opens a file and **closes it for you** when the block ends, even if an error happens. Always prefer it to opening and closing by hand.'),
        CODE('with open("notes.txt") as f:\n    text = f.read()'),
      ],
      snippet(
        'q3',
        'Write the line that opens `notes.txt` for reading with a `with` statement, calling the file object `f`.',
        {
          placeholder: 'with ...:',
          accept: [
            'with open("notes.txt") as f:',
            "with open('notes.txt') as f:",
            'with open("notes.txt", "r") as f:',
            "with open('notes.txt', 'r') as f:",
            'with open("notes.txt", encoding="utf-8") as f:',
            "with open('notes.txt', encoding='utf-8') as f:",
          ],
          hint: 'The pattern is `with open(name) as variable:`.',
          near: [[/^f=open/, 'That opens the file but does not close it for you. `with` guarantees it is closed, even after an error.']],
          correct: 'Yes. The file is closed automatically when the indented block ends.',
          wrong: 'Not quite. Start with `with`, call `open` with the file name, then `as f` and a colon.',
        },
      ),
      { deepDive: ['Pass `encoding="utf-8"` when you read or write text. Without it, Python uses the system default, which differs between computers and is a classic source of garbled characters.'] },
    ),
    piece(
      'JSON in, Python out',
      [
        P('JSON is the common text format for data. `json.loads(text)` turns JSON text into Python lists, dicts, strings and numbers. `json.dumps(obj)` goes the other way.'),
        CODE('import json\ndata = json.loads(\'{"model": "gpt", "tokens": [1, 2, 3]}\')'),
      ],
      predict(
        'q4',
        'What does the last line print?',
        'import json\n\ndata = json.loads(\'{"model": "gpt", "tokens": [1, 2, 3]}\')\nprint(data["tokens"][1] + len(data["model"]))',
        ['5', '`data["tokens"][1]` is 2 and `len("gpt")` is 3, so the sum is 5.'],
        [
          ['4', '`len("gpt")` is 3, not 2.'],
          ['6', 'Index 1 of [1, 2, 3] is 2, not 3. Indexes start at 0.'],
          ['An error, because JSON is just text', '`json.loads` has already turned the text into a Python dict and list, so indexing works.'],
        ],
        { py: true },
      ),
      { goDeeper: [JSONDOC] },
    ),
    piece(
      'A config loader',
      [
        P('A small, useful pattern: read a JSON config file, and fall back to an empty dict when the file is not there yet.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to build `load_config`.',
        [
          [0, 'import json'],
          [0, 'from pathlib import Path'],
          [0, 'def load_config(path):'],
          [1, 'try:'],
          [2, 'return json.loads(Path(path).read_text())'],
          [1, 'except FileNotFoundError:'],
          [2, 'return {}'],
        ],
        {
          alt: [[2, 1, 3, 4, 5, 6, 7]],
          solution: 'imports  →  def  →  try  →  return json…  →  except  →  return {}',
          correct: 'Right. The two imports can come in either order. Then comes the function, the risky call inside `try`, and the fallback in `except FileNotFoundError`.',
          wrong: 'Not yet. Imports come first, then the `def`. Inside the function, `try:` goes before the code it protects, and `except` follows it.',
          verify: [{ py: 'import json\nfrom pathlib import Path\n\ndef load_config(path):\n    try:\n        return json.loads(Path(path).read_text())\n    except FileNotFoundError:\n        return {}\n\nprint(load_config("no_such_file_here.json"))', expect: '{}' }],
        },
      ),
    ),
    piece(
      'Writing JSON to a file',
      [
        P('`json.dump(obj, file)` writes straight into an open file. `json.dumps(obj)` returns the JSON as a string. The one without the `s` takes a file.'),
      ],
      fixbug(
        'q6',
        'This code should save `data` as JSON in `out.json`, but it fails. Find the line, then pick the fix.',
        [
          [0, 'import json'],
          [0, 'data = {"a": 1}'],
          [0, 'with open("out.json", "w") as f:'],
          [1, 'json.dump(data, "out.json")'],
        ],
        4,
        'json.dump(data, f)',
        [
          ['json.dumps(data, f)', '`dumps` returns a string and does not take a file as its second argument, so this raises an error.'],
          ['f.write(data)', '`write` needs text, but `data` is a dict, so this raises a `TypeError`.'],
          ['json.load(data, f)', '`load` reads JSON from a file. It does not write anything.'],
        ],
        {
          lineWhy: { 1: 'Importing the module is fine.', 2: 'The dict is fine.', 3: 'Opening the file for writing with `with` is fine.' },
          correct: '`json.dump` needs the **open file object** (`f`), not the file name. It writes the JSON into that file.',
          verify: [{ py: 'import json, io\n\nf = io.StringIO()\njson.dump({"a": 1}, f)\nprint(f.getvalue())', expect: '{"a": 1}' }],
        },
      ),
    ),
  ],
  summary: [
    '`finally` always runs, so it is the place for clean-up.',
    'Catch the specific exception you can handle, and never hide every error with a bare `except:`.',
    '`with open(...) as f:` closes the file for you, even after an error.',
    '`json.loads` and `json.dumps` convert between text and Python data; `json.load` and `json.dump` do the same with files.',
  ],
  goDeeper: [ERRORS, JSONDOC],
})
