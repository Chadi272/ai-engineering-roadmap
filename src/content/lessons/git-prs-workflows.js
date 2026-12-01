import { FLOW, NOTE, P, TABLE, GITPY, arrange, lesson, mc, piece, snippet } from '../kit.js'

const GHDOCS = { label: 'GitHub Docs: about pull requests', url: 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests' }

export default lesson({
  id: 'git-prs-workflows',
  title: 'Pull requests and team workflows',
  module: 'foundation',
  topic: 'git',
  minutes: 6,
  pieces: [
    piece(
      'What a pull request is',
      [
        P('A **pull request (PR)** is a proposal on GitHub to merge one branch into another. It shows the changes, lets teammates comment line by line, and runs automatic checks. Only after it is approved and the checks pass does the code join `main`.'),
        P('It is the place where a team reviews, discusses and quality-checks code before it ships.'),
      ],
      mc(
        'q1',
        'What is the main purpose of a pull request?',
        ['To propose merging a branch, and give the team a place to review and check it first.', 'It turns "I changed something" into a reviewable, discussable and testable proposal.'],
        [
          ['To delete a branch.', 'Branches can be deleted after merging, but a PR is about proposing changes.'],
          ['To download code from GitHub.', 'Downloading is clone, fetch or pull. A PR is a proposal to merge.'],
          ['To rename a repository.', 'A PR has nothing to do with repository names.'],
        ],
      ),
      { goDeeper: [GHDOCS] },
    ),
    piece(
      'The feature-branch workflow',
      [
        P('The most common team workflow is simple: never work directly on `main`. Create a branch per change, push it, open a PR, get it reviewed, merge, and delete the branch.'),
        FLOW(['Branch from main'], ['Commit your work'], ['Push the branch'], ['Open a pull request'], ['Review and checks'], ['Merge into main']),
      ],
      arrange(
        'q2',
        'Tap the steps in the order of a typical pull-request workflow.',
        [
          [0, 'Create a branch from the latest main'],
          [0, 'Commit your changes'],
          [0, 'Push the branch to GitHub'],
          [0, 'Open a pull request'],
          [0, 'Get a review, then merge'],
        ],
        {
          solution: 'branch  →  commit  →  push  →  open PR  →  review and merge',
          correct: 'Right. Work happens on a branch, you push it, and the PR is the review step before merging into `main`.',
          wrong: 'Not yet. The branch comes first, then the commits. You must push before a PR can be opened, and the review and merge come last.',
        },
      ),
    ),
    piece(
      'Small pull requests',
      [
        P('Reviewers do their best work on small changes. A 50-line PR gets a careful review in minutes. A 3,000-line PR gets a quick "looks fine" and hides bugs. Keep each PR to **one purpose**, with a title and description that say what and why.'),
      ],
      mc(
        'q3',
        'A teammate\'s PR changes 4,000 lines across 60 files: a new feature, a refactor and some unrelated fixes. What is the best advice?',
        ['Split it into smaller PRs that each do one thing.', 'Small, focused PRs can be reviewed properly, tested, and reverted individually if something goes wrong.'],
        [
          ['Merge it as it is, because it is already written.', 'A huge PR is hard to review, so bugs slip through.'],
          ['Ask for even more changes in the same PR.', 'This makes it even harder to review.'],
          ['Close it and never merge.', 'The work has value. It only needs to be split into reviewable pieces.'],
        ],
      ),
    ),
    piece(
      'Protecting main',
      [
        P('On a team, `main` should always work. GitHub **branch protection** can enforce that: no direct pushes, at least one approving review, and passing automatic checks before a merge is allowed.'),
        NOTE('This also protects you from your own slips, such as pushing a half-finished change straight to `main`.'),
      ],
      mc(
        'q4',
        'What does branch protection on `main` do?',
        ['It requires changes to go through a PR with approvals and passing checks, instead of being pushed directly.', 'The rules are enforced by GitHub, so nobody can skip review by accident.'],
        [
          ['It makes `main` read-only forever.', 'Changes still go in, through reviewed pull requests.'],
          ['It hides `main` from the team.', 'The branch stays visible. Protection only restricts how changes get in.'],
          ['It backs up `main` every hour.', 'Protection is about rules, not backups.'],
        ],
      ),
    ),
    piece(
      'Ways to merge',
      [
        P('GitHub offers three ways to merge a PR, and each leaves a different history.'),
        TABLE(
          ['Option', 'Result on main', 'Good for'],
          ['**Merge commit**', 'Keeps every commit and adds a merge commit', 'Preserving full history'],
          ['**Squash and merge**', 'Combines the whole PR into one commit', 'A tidy, one-commit-per-change history'],
          ['**Rebase and merge**', 'Replays each commit on top of main, with no merge commit', 'A straight-line history'],
        ),
      ],
      mc(
        'q5',
        'Your branch has 12 commits such as "wip", "fix typo" and "try again". You want `main` to show just one clean commit for the feature. Which merge option fits?',
        ['Squash and merge', 'It combines the whole branch into a single commit with one clear message on `main`.'],
        [
          ['Merge commit', 'This keeps all 12 commits, including the noisy ones, in history.'],
          ['Rebase and merge', 'This also keeps all 12 commits, just without a merge commit.'],
          ['Delete the branch', 'Deleting the branch loses the work. It does not merge it.'],
        ],
      ),
    ),
    piece(
      'Keeping secrets and big files out',
      [
        P('Anything committed stays in the history, even if you delete it later. So never commit API keys, passwords, large datasets or model weights. List such files in a **`.gitignore`**, and Git will not track them.'),
        P('The file `.env` often holds secrets for local development, so it belongs in `.gitignore`.'),
      ],
      snippet(
        'q6',
        'Write the line to put in `.gitignore` so that a file named `.env` is never tracked.',
        {
          placeholder: 'line in .gitignore',
          accept: ['.env'],
          hint: 'A `.gitignore` line is just the file name or pattern.',
          near: [[/^gitignore\.env$/, 'Inside the `.gitignore` file you write only the name to ignore, not a command.']],
          correct: 'Yes. Git skips any file matching a line in `.gitignore`. If a secret was ever committed, treat it as leaked and replace it.',
          wrong: 'Not quite. Write only the name of the file to ignore.',
          verify: [{ py: GITPY + 'w(".gitignore", ".env\\n")\nw(".env", "SECRET=1")\nprint(g("check-ignore", ".env"))', expect: '.env' }],
        },
      ),
    ),
  ],
  summary: [
    'A pull request proposes merging a branch and gives the team a place to review and run checks.',
    'The feature-branch workflow: branch, commit, push, open a PR, review, merge.',
    'Keep PRs small and focused, and protect `main` so changes need review and passing checks.',
    'Squash merges keep history tidy. Keep secrets and big files out of Git with `.gitignore`.',
  ],
  goDeeper: [GHDOCS, { label: 'GitHub Docs: about protected branches', url: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches' }],
})
