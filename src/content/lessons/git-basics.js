import { CODE, FLOW, NOTE, P, TABLE, GITPY, arrange, lesson, mc, piece, predict, snippet } from '../kit.js'

const PROGIT = { label: 'Pro Git, chapter 2: Git basics', url: 'https://git-scm.com/book/en/v2/Git-Basics-Getting-a-Git-Repository' }

export default lesson({
  id: 'git-basics',
  title: 'Commits and the three areas of Git',
  module: 'foundation',
  topic: 'git',
  minutes: 7,
  pieces: [
    piece(
      'Three places your changes can live',
      [
        P('Git keeps your work in three areas, and most beginner confusion comes from not knowing which one a change is in.'),
        TABLE(
          ['Area', 'What it holds', 'How a change gets there'],
          ['**Working directory**', 'The files on disk that you edit', 'You save the file'],
          ['**Staging area** (index)', 'The changes you picked for the next commit', '`git add`'],
          ['**Repository**', 'The saved history of commits', '`git commit`'],
        ),
        FLOW(['Edit files', 'working directory'], ['git add', 'staging area'], ['git commit', 'repository']),
      ],
      mc(
        'q1',
        'You edited `app.py` and ran `git add app.py`. Where is that change now?',
        ['In the staging area, ready to be included in the next commit.', '`git add` copies the change into the staging area. It is not in the history until you commit.'],
        [
          ['In the repository history.', 'Nothing is saved to history until `git commit`.'],
          ['On the remote server.', 'Nothing leaves your machine until you push.'],
          ['Nowhere: `git add` only checks the file.', '`git add` records the change in the staging area.'],
        ],
      ),
      { goDeeper: [PROGIT] },
    ),
    piece(
      'Reading git status',
      [
        P('`git status --short` shows two letters for each file. The **first** letter is the state in the staging area, the **second** is the state in the working directory. `A` means added, `M` means modified, `??` means untracked.'),
        NOTE('That is why a file can show two letters at once: staged one way, changed again in the working directory.'),
      ],
      predict(
        'q2',
        'What does the last command print?',
        'echo one > a.txt\ngit add a.txt\necho two > a.txt\ngit status --short',
        ['AM a.txt', 'The first `A` says the new file is staged. The second `M` says it was modified again after staging, so the working copy differs from the staged one.'],
        [
          ['A  a.txt', 'This would be the result with no edit after `git add`. The later edit shows up as a second letter.'],
          ['?? a.txt', '`??` means untracked. The file was added, so Git is tracking it.'],
          [' M a.txt', 'A single `M` in the second column means tracked, modified and unstaged. The file was new and staged.'],
        ],
        { py: GITPY + 'w("a.txt", "one")\ng("add", "a.txt")\nw("a.txt", "two")\nprint(g("status", "--short"))' },
      ),
    ),
    piece(
      'Making a commit',
      [
        P('A **commit** is a snapshot of everything in the staging area, plus a message, an author, a time and a pointer to the previous commit. The message is for humans: say **what** changed and **why**, in a short line.'),
        CODE('git commit -m "Add login form validation"'),
      ],
      snippet(
        'q3',
        'Write the command that commits the staged changes with the message "Add login".',
        {
          placeholder: 'git commit ...',
          accept: ['git commit -m "Add login"', "git commit -m 'Add login'"],
          hint: 'The `-m` option lets you give the message on the command line.',
          near: [[/^gitcommit$/, 'Without `-m`, Git opens a text editor for the message. On the command line, add `-m` and the message in quotes.']],
          correct: 'Yes. `-m` gives the commit message directly.',
          wrong: 'Not quite. Use `git commit`, then `-m`, then the message in quotes.',
        },
      ),
    ),
    piece(
      'The everyday cycle',
      [
        P('Almost all your daily Git use is one loop: look, stage, save, and review.'),
      ],
      arrange(
        'q4',
        'Tap the commands in the usual order for saving a change.',
        [
          [0, 'git status'],
          [0, 'git add notes.txt'],
          [0, 'git commit -m "Add notes"'],
          [0, 'git log --oneline'],
        ],
        {
          solution: 'status  →  add  →  commit  →  log',
          correct: 'Right. Check what changed, stage it, commit it, then look at the history to confirm.',
          wrong: 'Not yet. Look at the status first, stage before you commit, and read the log last to confirm the result.',
        },
      ),
    ),
    piece(
      'A trap with -a',
      [
        P('`git commit -a` stages **tracked** files that changed and commits them in one step. It does **not** pick up brand-new files, because Git is not tracking them yet. They still need a `git add`.'),
      ],
      predict(
        'q5',
        'Which files are tracked by Git at the end?',
        'echo one > tracked.txt\ngit add tracked.txt\ngit commit -m "first"\necho two > tracked.txt\necho new > new.txt\ngit commit -am "second"\ngit ls-files',
        ['tracked.txt only', '`-a` committed the change to `tracked.txt`, which was already tracked. `new.txt` was never added, so Git ignores it.'],
        [
          ['tracked.txt and new.txt', '`commit -a` does not add new files. `new.txt` stays untracked until you run `git add new.txt`.'],
          ['new.txt only', 'The file `tracked.txt` was added in the first commit, so it is tracked.'],
          ['Nothing: the second commit failed', 'The commit worked, because `tracked.txt` had a change to commit.'],
        ],
        { py: GITPY + 'w("tracked.txt", "one")\ng("add", "tracked.txt")\ncommit("first")\nw("tracked.txt", "two")\nw("new.txt", "new")\ng("commit", "-am", "second")\nprint(g("ls-files"))', expect: 'tracked.txt' },
      ),
    ),
    piece(
      'Why small commits help',
      [
        P('A commit is the unit you can **revert**, **review** and **search**. If one commit does five unrelated things, you cannot undo one of them without the others, and a reviewer cannot follow it.'),
        NOTE('A good rule: one commit, one idea, described in one short line.'),
      ],
      mc(
        'q6',
        'A bug appeared sometime last week. Your history has 40 small commits, each with a clear message. How does that help?',
        ['You can find the commit that introduced the bug, read exactly what it changed, and revert just that one.', 'Small, focused commits make it possible to narrow down and undo a single change without touching the rest.'],
        [
          ['It does not: the number of commits does not matter.', 'It matters a lot. Small commits let you locate and undo one change.'],
          ['Git automatically fixes the bug.', 'Git records history. It does not fix bugs by itself.'],
          ['It makes the code run faster.', 'Commit history does not affect how fast the code runs.'],
        ],
      ),
    ),
  ],
  summary: [
    'Changes move from the working directory, to the staging area with `git add`, to the repository with `git commit`.',
    '`git status --short` shows staged state in the first letter and working-directory state in the second.',
    '`git commit -m "message"` saves a snapshot. `-a` skips staging for tracked files only, never new ones.',
    'Small commits with clear messages make history searchable and individual changes easy to undo.',
  ],
  goDeeper: [PROGIT, { label: 'Pro Git (full book)', url: 'https://git-scm.com/book/en/v2' }],
})
