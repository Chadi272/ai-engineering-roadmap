import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, snippet } from '../kit.js'

const VENV = { label: 'Python docs: virtual environments and packages', url: 'https://docs.python.org/3/tutorial/venv.html' }

export default lesson({
  id: 'py-env-packaging',
  title: 'Virtual environments and packages',
  module: 'foundation',
  topic: 'python',
  minutes: 6,
  pieces: [
    piece(
      'One project, one environment',
      [
        P('Every project needs particular package versions. Install everything into one global Python and projects start to fight: one needs `pydantic` 1, another needs `pydantic` 2.'),
        P('A **virtual environment** is a private folder with its own Python and its own packages for one project. Projects can no longer break each other, and you can rebuild one from a list of its requirements.'),
      ],
      mc(
        'q1',
        'Why use a separate virtual environment for each project?',
        ['Each project gets its own package versions, so projects cannot break each other.', 'A virtual environment isolates the packages, so upgrading something for one project does not break another.'],
        [
          ['It makes Python run faster.', 'Speed is the same. The benefit is isolation, not performance.'],
          ['It is the only way to install packages at all.', 'You can install into the global Python, but it quickly causes version conflicts.'],
          ['It hides your code from other users.', 'An environment is about packages, not security or privacy.'],
        ],
      ),
      { goDeeper: [VENV] },
    ),
    piece(
      'Setting one up',
      [
        P('Creating and using an environment is four steps. These commands are for Windows; on macOS or Linux, activate with `source .venv/bin/activate` instead.'),
        CODE('python -m venv .venv\n.venv\\Scripts\\activate\npip install -r requirements.txt\npython main.py'),
      ],
      arrange(
        'q2',
        'Tap the commands in the order you would run them for a new project.',
        [
          [0, 'python -m venv .venv'],
          [0, '.venv\\Scripts\\activate'],
          [0, 'pip install -r requirements.txt'],
          [0, 'python main.py'],
        ],
        {
          solution: 'create  →  activate  →  install  →  run',
          correct: 'Right. Create the environment, activate it so `python` and `pip` point into it, install the requirements, then run.',
          wrong: 'Not yet. The environment must exist before you activate it, and it must be active before `pip` installs into it. Running the app comes last.',
        },
      ),
    ),
    piece(
      'Installing and pinning',
      [
        P('`pip install name` adds a package to the active environment. A file named `requirements.txt` lists what a project needs, one line per package. A line such as `requests==2.32.3` **pins** an exact version, so everyone gets the same one.'),
        TABLE(
          ['Line', 'Means'],
          ['`requests==2.32.3`', 'Exactly this version'],
          ['`requests>=2.30`', 'This version or any newer one'],
          ['`requests`', 'Any version at all'],
        ),
      ],
      snippet(
        'q3',
        'Write the command that installs the package `pydantic` into the active environment.',
        {
          placeholder: 'pip ...',
          accept: ['pip install pydantic', 'python -m pip install pydantic'],
          hint: 'The command is `pip`, then the action, then the package name.',
          correct: 'Yes. `python -m pip install ...` does the same thing and makes sure the `pip` that runs belongs to the Python you expect.',
          wrong: 'Not quite. Use `pip install` followed by the package name.',
        },
      ),
    ),
    piece(
      'Why exact versions matter',
      [
        P('Libraries change. A function can be renamed, removed or behave differently between versions. Without pinned versions, code that worked yesterday can break after a fresh install tomorrow.'),
        P('Pinning is especially important for AI libraries, which release breaking changes often.'),
      ],
      mc(
        'q4',
        'Your app works on your laptop but crashes on a new server after `pip install -r requirements.txt`. The file just lists package names with no versions. What is the most likely cause?',
        ['The server installed newer versions of some packages than the ones you tested with.', 'With no versions pinned, `pip` picks the latest. A newer release may have changed or removed something your code uses.'],
        [
          ['The server has the wrong operating system clock.', 'A wrong clock rarely breaks a Python app. Differing package versions are far more likely.'],
          ['Python does not allow `requirements.txt` on servers.', 'It is the standard way to share requirements.'],
          ['Virtual environments only work on laptops.', 'They work everywhere. The problem is unpinned versions.'],
        ],
      ),
    ),
    piece(
      'It installed, but the import fails',
      [
        P('A common beginner puzzle: `pip install` says "Successfully installed", yet `import` fails with `ModuleNotFoundError`. Almost always the package went into **one** Python while your editor or script runs **another**.'),
        NOTE('Check which Python is running with `python -c "import sys; print(sys.executable)"`, and make your editor use the project\'s `.venv`.'),
      ],
      mc(
        'q5',
        '`pip install requests` succeeded, but your editor says `ModuleNotFoundError: No module named \'requests\'`. What should you check first?',
        ['That the editor and the terminal use the same Python, meaning the project\'s virtual environment.', 'The package was installed into one Python, and the editor is running another. Selecting the project\'s `.venv` as the interpreter usually fixes it.'],
        [
          ['That your internet connection is on.', 'The install already finished, so the download worked.'],
          ['That the file name ends in `.txt`.', 'The file extension of your script has nothing to do with this error.'],
          ['That you typed the package name in capital letters.', 'Package names are not the issue here. The package is installed, just not in the Python you are running.'],
        ],
      ),
    ),
    piece(
      'Keep secrets out of the code',
      [
        P('API keys and passwords do **not** belong in source code, notebooks or a README. They get committed to Git, shared, and leaked. Read them from **environment variables**, and keep a local `.env` file out of version control by listing it in `.gitignore`.'),
        CODE('import os\napi_key = os.environ.get("API_KEY")'),
      ],
      snippet(
        'q6',
        'Write the line that reads the environment variable `API_KEY` into the variable `api_key`.',
        {
          placeholder: 'api_key = ...',
          accept: [
            'api_key = os.environ.get("API_KEY")',
            "api_key = os.environ.get('API_KEY')",
            'api_key = os.getenv("API_KEY")',
            "api_key = os.getenv('API_KEY')",
            'api_key = os.environ["API_KEY"]',
            "api_key = os.environ['API_KEY']",
          ],
          hint: 'Environment variables are available through the `os` module.',
          near: [[/api_key=["']/, 'A key typed directly into the code ends up in Git and in every copy of the file. Read it from the environment instead.']],
          correct: 'Yes. `os.environ.get` returns `None` when the variable is missing, while `os.environ["API_KEY"]` raises a `KeyError`. Both keep the secret out of your code.',
          wrong: 'Not quite. Use the `os` module to read the environment variable named `API_KEY`.',
          verify: [{ py: 'import os\nos.environ["API_KEY"] = "abc"\napi_key = os.environ.get("API_KEY")\nprint(api_key)', expect: 'abc' }],
        },
      ),
      { deepDive: ['If a key was ever committed, treat it as leaked even after you delete it: it stays in the Git history. Revoke it and create a new one. You will investigate exactly this in a Cloud and enterprise case.'] },
    ),
  ],
  summary: [
    'A virtual environment gives each project its own packages so projects cannot break each other.',
    'The setup is: create the environment, activate it, install the requirements, then run.',
    'Pin exact versions in `requirements.txt` so every machine gets the same packages.',
    'If an installed package cannot be imported, check that the editor and terminal use the same Python.',
    'Keep API keys out of source code: read them from environment variables and keep `.env` out of Git.',
  ],
  goDeeper: [VENV, { label: 'The Twelve-Factor App: config in the environment', url: 'https://12factor.net/config' }],
})
