import { CODE, FLOW, NOTE, P, TABLE, arrange, blank, lesson, mc, piece, snippet } from '../kit.js'

const GHA = { label: 'GitHub Docs: building and testing Python', url: 'https://docs.github.com/en/actions/use-cases-and-examples/building-and-testing/building-and-testing-python' }

export default lesson({
  id: 'test-ci',
  title: 'Running tests automatically',
  module: 'foundation',
  topic: 'testing',
  minutes: 6,
  pieces: [
    piece(
      'Tests nobody runs are not tests',
      [
        P('A test suite only protects you if it **runs**, every time. People forget, skip slow tests and run them on different machines with different results. **Continuous integration (CI)** runs the tests automatically on a clean machine for every change, so a broken change is flagged before it merges.'),
        P('You saw the mechanics in the GitHub Actions lesson. This lesson is about what to put in the pipeline.'),
      ],
      mc(
        'q1',
        'What is the biggest advantage of running tests in CI rather than only on your laptop?',
        ['Every change is checked the same way on a clean machine, so "works on my machine" problems are caught', 'CI gives one consistent, automatic check that nobody can forget to run.'],
        [
          ['Tests run faster than on a laptop', 'Speed varies. The advantage is consistency and automation.'],
          ['CI writes the tests for you', 'You still write the tests. CI runs them.'],
          ['CI makes code bug-free', 'It only reports whether your checks pass.'],
        ],
      ),
      { goDeeper: [GHA] },
    ),
    piece(
      'A typical pipeline',
      [
        P('A good pipeline runs cheap, fast checks first, so you hear about simple mistakes in seconds, then the slower ones.'),
        FLOW(['Install dependencies'], ['Lint and format check', 'seconds'], ['Unit tests', 'seconds to minutes'], ['Integration tests', 'minutes'], ['Build or deploy (only if all passed)']),
      ],
      arrange(
        'q2',
        'Tap the pipeline stages in a sensible order, fastest checks first.',
        [
          [0, 'Install dependencies'],
          [0, 'Run the linter'],
          [0, 'Run the unit tests'],
          [0, 'Run the slower integration tests'],
          [0, 'Build and deploy'],
        ],
        {
          solution: 'install  →  lint  →  unit tests  →  integration tests  →  deploy',
          correct: 'Right. Cheap checks first give fast feedback, and deployment only happens once everything else has passed.',
          wrong: 'Not yet. Dependencies must be installed first. Fast checks come before slow ones, and deployment is last.',
        },
      ),
    ),
    piece(
      'The workflow line that runs tests',
      [
        P('In a GitHub Actions workflow, the step that runs the tests is a `run:` line with the command. The workflow must fail when a test fails, which pytest does by exiting with a non-zero status.'),
        CODE('steps:\n  - uses: actions/checkout@v4\n  - run: pip install -r requirements.txt\n  - run: pytest'),
      ],
      snippet(
        'q3',
        'Write the workflow step line that runs the tests with pytest.',
        {
          placeholder: '- run: ...',
          accept: ['- run: pytest', 'run: pytest', '- run: python -m pytest', 'run: python -m pytest'],
          hint: 'A step that runs a shell command starts with `run:`.',
          near: [[/^-?uses:/, '`uses:` calls a published action. To run a shell command such as pytest, use `run:`.']],
          correct: 'Yes. If any test fails, pytest exits with an error code, the step fails, and the whole workflow is marked as failed.',
          wrong: 'Not quite. Write a step that begins with `run:` followed by the pytest command.',
        },
      ),
    ),
    piece(
      'Triggering on pull requests',
      [
        P('To check changes **before** they merge, trigger the workflow on `pull_request`. A pull request that fails the checks can then be blocked from merging.'),
        CODE('on:\n  pull_request:\n  push:\n    branches: [main]'),
      ],
      blank(
        'q4',
        'Fill the blank so the workflow runs on every pull request.',
        'on:\n  ___:\n  push:\n    branches: [main]',
        ['pull_request'],
        'Yes. With `pull_request`, every PR runs the checks, and branch protection can require them to pass.',
        'The trigger name combines the two words "pull" and "request" with an underscore.',
      ),
    ),
    piece(
      'Flaky tests',
      [
        P('A **flaky** test passes sometimes and fails sometimes with no code change. Causes include real network calls, the current time, random numbers, shared state and tests that depend on each other\'s order. Flaky tests are dangerous: people learn to ignore red builds, and then they miss real failures.'),
        TABLE(
          ['Cause', 'Fix'],
          ['Calls a real web API', 'Mock it'],
          ['Uses the current time', 'Pass in a fixed time'],
          ['Uses random numbers', 'Set a seed, or pass the value in'],
          ['Shares state with other tests', 'Use fresh fixtures'],
        ),
      ],
      mc(
        'q5',
        'A test fails about one run in ten, and nobody has changed the code. What should you do?',
        ['Find the source of the randomness or shared state and remove it, rather than simply re-running until it passes', 'Re-running hides the problem, and a team that tolerates flaky tests soon stops trusting its CI.'],
        [
          ['Re-run until it goes green and ignore it', 'This teaches everyone to ignore red builds, so real failures get missed.'],
          ['Delete the whole test suite', 'That removes your safety net. The fix is to make the one test deterministic.'],
          ['Disable CI', 'Then nothing would check changes at all.'],
        ],
      ),
    ),
    piece(
      'Secrets and cost in CI for AI apps',
      [
        P('Tests that call a **real** paid model in CI cost money on every push, and can fail when the provider is down. Keep the default pipeline on **mocked** model calls. Run a small number of **real** end-to-end checks separately, on a schedule or before releases, using keys stored as secrets.'),
        NOTE('Never print secrets in logs, and give CI keys the smallest permissions and spending limits you can.'),
      ],
      mc(
        'q6',
        'Your pipeline runs 200 tests on every push, and 150 of them call a paid model. Pushes are frequent. What is the better design?',
        ['Mock the model in most tests, and run a small set of real-model checks separately, such as nightly', 'Most tests become free, fast and stable, while a few real calls still confirm that the integration works.'],
        [
          ['Keep calling the paid model on every push', 'The cost grows with every push, and outages at the provider make your builds fail.'],
          ['Remove all tests that mention the model', 'Then the AI part of your app would go untested.'],
          ['Use the production key and no limits', 'A CI key with no limits is an expensive and risky shortcut.'],
        ],
      ),
    ),
  ],
  summary: [
    'CI runs the tests automatically on a clean machine for every change, giving one consistent check.',
    'Order the pipeline from fast and cheap checks to slow ones, and deploy only if everything passed.',
    'Trigger on `pull_request` so problems are caught before merging, and keep the workflow failing when a test fails.',
    'Fix flaky tests at the source. Mock paid model calls in the default pipeline and run a few real checks separately.',
  ],
  goDeeper: [GHA],
})
