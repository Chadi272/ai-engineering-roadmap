import { CODE, FLOW, NOTE, P, GITPY, lesson, mc, piece, predict, snippet } from '../kit.js'

const PROGIT = { label: 'Pro Git, chapter 3: Git branching', url: 'https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell' }

export default lesson({
  id: 'git-branching',
  title: 'Branches and merging',
  module: 'foundation',
  topic: 'git',
  minutes: 7,
  pieces: [
    piece(
      'A branch is just a pointer',
      [
        P('A **branch** is a movable label that points at a commit. When you commit, the current branch\'s label moves forward to the new commit. Creating a branch only creates another label, so it takes almost no space or time.'),
        P('`HEAD` is the pointer to the branch you are on now.'),
      ],
      mc(
        'q1',
        'What is a Git branch, technically?',
        ['A lightweight, movable pointer to a commit.', 'A branch is only a name that points at a commit and moves as you commit. That is why branches are cheap.'],
        [
          ['A full copy of the project folder.', 'Git does not copy files for a branch. It only creates a new pointer.'],
          ['A separate repository.', 'Branches live inside one repository and share its history.'],
          ['A backup that Git makes every night.', 'Backups are not what branches are. They are labels used to organise work.'],
        ],
      ),
      { goDeeper: [PROGIT] },
    ),
    piece(
      'Creating and switching',
      [
        P('Use `git switch` to move between branches, and `-c` to create one and switch to it in one step. The older `git checkout -b` does the same.'),
        CODE('git switch -c feature/login'),
      ],
      snippet(
        'q2',
        'Write the command that creates a new branch called `feature/login` and switches to it.',
        {
          placeholder: 'git ...',
          accept: ['git switch -c feature/login', 'git checkout -b feature/login'],
          hint: 'It is `git switch` with a flag that means "create".',
          near: [[/^gitbranchfeature\/login$/, '`git branch feature/login` creates the branch but leaves you where you were. To create and move onto it in one step, use `git switch -c`.']],
          correct: 'Yes. `git checkout -b feature/login` is the older equivalent that you will still see in many guides.',
          wrong: 'Not quite. Use `git switch -c` followed by the branch name.',
        },
      ),
    ),
    piece(
      'Where am I?',
      [
        P('`git branch --show-current` prints the name of the branch you are on. It is a quick way to check before you commit, so you do not commit to the wrong branch.'),
      ],
      predict(
        'q3',
        'What does the last command print?',
        'git switch -c feature\ngit commit -m "work"\ngit switch main\ngit switch feature\ngit branch --show-current',
        ['feature', 'You moved to `main` and then back to `feature`, so the current branch is `feature`.'],
        [
          ['main', 'The last switch moved back to `feature`.'],
          ['work', '`work` is a commit message, not a branch name.'],
          ['HEAD', '`HEAD` is a pointer. The command prints the name of the branch it points at.'],
        ],
        { py: GITPY + 'g("switch", "-c", "feature")\ncommit("work")\ng("switch", "main")\ng("switch", "feature")\nprint(g("branch", "--show-current"))' },
      ),
    ),
    piece(
      'Merging: the fast-forward',
      [
        P('`git merge feature` brings the commits from `feature` into the branch you are on. If `main` has not moved since `feature` branched off, Git simply slides the `main` label forward to the same commit. That is a **fast-forward**, and it creates no new commit.'),
        FLOW(['main: A'], ['feature: A → B'], ['merge into main', 'label slides forward: main = A → B']),
      ],
      predict(
        'q4',
        'Assume each commit contains a change. What does `git log --format=%s` print, newest first?',
        'git commit -m "A"          # on main\ngit switch -c feature\ngit commit -m "B"\ngit switch main\ngit merge feature\ngit log --format=%s',
        ['B, then A', 'Nothing new happened on `main` while `feature` had B, so the merge is a fast-forward: `main` moves to B and there is no extra merge commit.'],
        [
          ['A, then B', 'The log shows the newest commit first, and the newest is B.'],
          ['Merge feature, B, A', 'A fast-forward creates no merge commit, because the two branches had not diverged.'],
          ['A', 'The merge brought B into `main`, so it appears in the log.'],
        ],
        { py: GITPY + 'commit("A")\ng("switch", "-c", "feature")\ncommit("B")\ng("switch", "main")\ng("merge", "feature")\nprint(log())', expect: 'B\nA' },
      ),
    ),
    piece(
      'Merging: when both branches moved',
      [
        P('If **both** branches have new commits, a fast-forward is impossible, because the histories have split. Git creates a **merge commit** with two parents, tying them together.'),
      ],
      predict(
        'q5',
        'Assume each commit contains a different change. After the merge, how many commits does `git rev-list --count main` show? (Count A, B, C and the merge commit.)',
        'git commit -m "A"          # on main\ngit switch -c feature\ngit commit -m "B"\ngit switch main\ngit commit -m "C"\ngit merge feature\ngit rev-list --count main',
        ['4', 'The commits reachable from `main` are A, B (from `feature`), C and the merge commit that joins them. That makes four.'],
        [
          ['3', 'That would be a fast-forward. Because `main` also got C, Git must create a fourth commit to join the branches.'],
          ['2', 'Both A and C are on `main`, plus B from `feature` and the merge commit.'],
          ['5', 'There are only four: A, B, C and the merge commit.'],
        ],
        { py: GITPY + 'commit("A")\ng("switch", "-c", "feature")\ncommit("B")\ng("switch", "main")\ncommit("C")\ng("merge", "feature", "--no-edit")\nprint(int(g("rev-list", "--count", "main")) - 1)' },
      ),
    ),
    piece(
      'Why branches matter',
      [
        P('Branches let you work on a feature, a bug fix or an experiment without disturbing the code everyone else relies on. `main` stays working while you try things, and you merge only when the work is ready.'),
        NOTE('On AI projects, branches are ideal for experiments: try a new prompt, chunk size or model on a branch, and keep it only if the results are better.'),
      ],
      mc(
        'q6',
        'You want to try a risky new retrieval approach without breaking the version your team uses. What is the best way to do this?',
        ['Create a branch for the experiment, and merge it only if it works.', 'The experiment stays isolated, `main` keeps working, and throwing the branch away costs nothing.'],
        [
          ['Edit `main` directly and hope it works.', 'If it breaks, everyone who uses `main` is affected.'],
          ['Email yourself a zip of the files.', 'This loses history and makes merging back by hand painful.'],
          ['Delete the repository and start again.', 'That throws away all history and is never needed for an experiment.'],
        ],
      ),
    ),
  ],
  summary: [
    'A branch is a movable pointer to a commit, so creating one is instant and cheap.',
    '`git switch -c name` creates and moves onto a branch. `git branch --show-current` tells you where you are.',
    'A fast-forward merge just moves a label. A merge commit joins two histories that both moved.',
    'Use branches to isolate features and experiments from `main`.',
  ],
  goDeeper: [PROGIT],
})
