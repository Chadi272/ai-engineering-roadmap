import { CODE, FLOW, NOTE, P, TABLE, blank, lesson, mc, piece, snippet } from '../kit.js'

const GHA = { label: 'GitHub Actions documentation', url: 'https://docs.github.com/en/actions' }

const WORKFLOW = 'name: tests\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: pip install -r requirements.txt\n      - run: pytest'

export default lesson({
  id: 'git-actions',
  title: 'GitHub Actions basics',
  module: 'foundation',
  topic: 'git',
  minutes: 6,
  pieces: [
    piece(
      'Automation on every change',
      [
        P('**GitHub Actions** runs automatic tasks when something happens in your repository, such as a push or a pull request. The most common use is **continuous integration (CI)**: run the tests on every change, so a broken commit is caught before it is merged.'),
        P('You describe the task in a YAML file kept in the repository, under `.github/workflows/`.'),
      ],
      mc(
        'q1',
        'Why run tests automatically on every pull request, instead of trusting each developer to run them?',
        ['Everyone gets the same checks every time, and broken code is caught before it reaches `main`.', 'People forget, and different machines behave differently. A shared automatic check is consistent.'],
        [
          ['It makes the tests faster to write.', 'Automation does not write the tests. It runs them reliably.'],
          ['It removes the need for tests.', 'CI runs your tests. You still need to write them.'],
          ['It stops anyone from changing code.', 'It does not block changes. It reports whether they pass.'],
        ],
      ),
      { goDeeper: [GHA] },
    ),
    piece(
      'Reading a workflow',
      [
        P('Here is a small workflow. The pieces nest: a workflow has **triggers** (`on`), made of **jobs**, each a list of **steps**.'),
        CODE(WORKFLOW),
      ],
      mc(
        'q2',
        'According to the workflow above, when does it run?',
        ['On pushes to `main`, and on every pull request.', '`push` is limited to the `main` branch by `branches: [main]`, and `pull_request` has no filter, so every PR triggers it.'],
        [
          ['Only when someone pushes to any branch.', 'Pushes are limited to `main`, and pull requests also trigger it.'],
          ['Once a day at midnight.', 'There is no schedule in this file. A schedule would use `schedule:` with a cron time.'],
          ['Only when a release is published.', 'There is no `release` trigger here.'],
        ],
      ),
    ),
    piece(
      'Where it runs',
      [
        P('Each job runs on a fresh virtual machine that GitHub provides, chosen with `runs-on`. `ubuntu-latest` is a Linux machine and the usual choice because it is quick and cheap.'),
      ],
      blank(
        'q3',
        'Fill the blank so the job runs on the latest Ubuntu Linux machine.',
        'jobs:\n  test:\n    runs-on: ___-latest',
        ['ubuntu'],
        'Yes. The runner is a fresh machine for every run, so nothing is left over from earlier runs.',
        'The Linux distribution used by GitHub\'s standard runners is named in the full value `ubuntu-latest`.',
      ),
    ),
    piece(
      'Steps: actions and commands',
      [
        P('A step either **uses** a ready-made action, or **runs** a shell command. Almost every job begins by checking out your code, because the fresh machine starts empty. The standard action for that is `actions/checkout`.'),
        NOTE('Version numbers of actions move on. Check the action\'s page for the current recommended version.'),
      ],
      snippet(
        'q4',
        'Write the step line that checks out your repository\'s code using the official checkout action, version 4.',
        {
          placeholder: '- uses: ...',
          accept: ['- uses: actions/checkout@v4', 'uses: actions/checkout@v4'],
          hint: 'The pattern is `uses:` followed by the owner and action name, then `@` and the version.',
          near: [[/^-?run:/, '`run:` runs a shell command. To use a published action, write `uses:` and its name.']],
          correct: 'Yes. Without this step the job would have no files to test, because the runner starts empty.',
          wrong: 'Not quite. Write `- uses: actions/checkout@v4`, which names the action and its version.',
        },
      ),
    ),
    piece(
      'Secrets',
      [
        P('Workflows often need an API key or a password. **Never write it in the workflow file**: that file is part of the repository, so everyone who can read the repo can read the key. Instead store it as a **repository secret** in GitHub settings, and refer to it by name.'),
        CODE('env:\n  API_KEY: ${{ secrets.API_KEY }}'),
        P('GitHub masks secret values in the logs.'),
      ],
      mc(
        'q5',
        'Your tests call a paid AI API and need a key in CI. Where should the key live?',
        ['In a GitHub repository secret, read in the workflow as `${{ secrets.NAME }}`.', 'The value is stored encrypted, never appears in the repository, and is hidden in logs.'],
        [
          ['Typed directly in the workflow YAML file.', 'The file is committed, so anyone with repository access sees the key, and it stays in history.'],
          ['In the README for convenience.', 'A README is public to everyone who can read the repository.'],
          ['In the commit message.', 'Commit messages are permanent history and visible to anyone.'],
        ],
      ),
    ),
    piece(
      'What CI cannot do',
      [
        P('CI tells you whether the **checks you wrote** pass. It cannot judge anything you did not test. For AI apps this matters: a pipeline can be green while the model\'s answers got worse, unless you add an **evaluation step** that scores them.'),
        FLOW(['Push or PR'], ['Install and run unit tests'], ['Run evaluation on sample questions'], ['Block the merge if scores drop']),
      ],
      mc(
        'q6',
        'All unit tests in CI are green, but a prompt change made the chatbot\'s answers worse. Why did CI not catch it?',
        ['No step scored the answer quality, so nothing was checking it.', 'CI only runs what you give it. Unit tests passed, and nothing evaluated answer quality. An evaluation step would catch such a drop.'],
        [
          ['CI is broken for AI projects.', 'CI works fine. It needs checks that measure what matters.'],
          ['Green builds always mean the product is good.', 'A green build means the checks passed, and only for what the checks cover.'],
          ['GitHub Actions cannot run Python.', 'It runs Python easily. The gap was a missing quality check.'],
        ],
      ),
      { deepDive: ['You will build exactly this kind of evaluation gate later, in the Cloud and enterprise module, in the lesson on evaluation gates before release.'] },
    ),
  ],
  summary: [
    'GitHub Actions runs automatic workflows, defined in YAML under `.github/workflows/`, when events like pushes and pull requests happen.',
    'A workflow has triggers (`on`), jobs, and steps. Each job runs on a fresh machine chosen by `runs-on`.',
    'Steps either `use` a published action or `run` a command. Start with a checkout step.',
    'Keep keys in repository secrets, never in the file. CI only checks what you write tests for, including AI answer quality.',
  ],
  goDeeper: [GHA, { label: 'GitHub Docs: using secrets in GitHub Actions', url: 'https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions' }],
})
