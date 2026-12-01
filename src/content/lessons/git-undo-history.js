import { CODE, NOTE, P, TABLE, GITPY, lesson, mc, piece, predict, snippet } from '../kit.js'

const PROGIT = { label: 'Pro Git: undoing things', url: 'https://git-scm.com/book/en/v2/Git-Basics-Undoing-Things' }

export default lesson({
  id: 'git-undo-history',
  title: 'Undoing things: restore, reset, revert and rebase',
  module: 'foundation',
  topic: 'git',
  minutes: 7,
  pieces: [
    piece(
      'Discarding changes you do not want',
      [
        P('Before you commit, you may want to throw away edits. `git restore <file>` puts a file back to how it was at the last commit, in your working directory. **The discarded edits cannot be recovered**, because Git never saved them.'),
      ],
      mc(
        'q1',
        'You edited `config.py` badly and have not committed or staged anything. Which command discards those edits and returns the file to the last commit?',
        ['`git restore config.py`', 'It overwrites the working copy with the version from the last commit. The edits are gone for good.'],
        [
          ['`git commit config.py`', 'This would save your bad edits instead of discarding them.'],
          ['`git push config.py`', 'Push uploads commits. It does not touch your working files.'],
          ['`git log config.py`', 'Log only shows history. It changes nothing.'],
        ],
      ),
      { goDeeper: [PROGIT] },
    ),
    piece(
      'Unstaging',
      [
        P('If you ran `git add` on a file by mistake, you can take it back out of the staging area without losing your edits. The edits stay in the working directory.'),
        CODE('git restore --staged notes.txt'),
      ],
      snippet(
        'q2',
        'You staged `notes.txt` by mistake. Write the command that removes it from the staging area but keeps your edits.',
        {
          placeholder: 'git restore ...',
          accept: ['git restore --staged notes.txt', 'git reset HEAD notes.txt', 'git reset notes.txt'],
          hint: 'It is `git restore` with a flag that refers to the staging area.',
          near: [[/^gitrestorenotes\.txt$/, 'Without `--staged`, `restore` discards your working edits instead. To only unstage, add `--staged`.']],
          correct: 'Yes. `git reset HEAD notes.txt` does the same and is the older form.',
          wrong: 'Not quite. Use `git restore` with `--staged` and the file name.',
        },
      ),
    ),
    piece(
      'Revert: undo with a new commit',
      [
        P('`git revert <commit>` creates a **new commit** that does the opposite of an earlier one. History is not rewritten, so it is **safe for shared branches**: everyone can pull the revert like any other commit.'),
      ],
      predict(
        'q3',
        'Commit B added a file. What does the last command print, newest first?',
        'git commit -m "A"\ngit commit -m "B"\ngit revert --no-edit HEAD\ngit log --format=%s',
        ['Revert "B", then B, then A', 'The revert adds a **new** commit on top that undoes B. The original commit B is still in history, so there are three commits.'],
        [
          ['A only', 'Revert does not delete B from history. It adds a commit that cancels B\'s changes.'],
          ['B, then A', 'The revert itself is a new commit and appears at the top.'],
          ['Revert "B", then A', 'B is still in the history. Revert does not remove commits.'],
        ],
        { py: GITPY + 'commit("A")\nw("b.txt", "b")\ng("add", "b.txt")\ng("commit", "-m", "B")\ng("revert", "--no-edit", "HEAD")\nprint(log())', expect: 'Revert "B"\nB\nA' },
      ),
    ),
    piece(
      'Reset: move the branch back',
      [
        P('`git reset` moves your branch pointer back to an earlier commit. With `--hard` it also resets your files, **discarding the commits and any uncommitted changes**. That rewrites history, so use it only on commits you have not shared.'),
      ],
      predict(
        'q4',
        'What does the last command print?',
        'git commit -m "A"\ngit commit -m "B"\ngit reset --hard HEAD~1\ngit log --format=%s',
        ['A', '`HEAD~1` means one commit before the current one. `reset --hard` moves the branch back to A, so B is no longer in the branch\'s history.'],
        [
          ['B, then A', 'The reset moved the branch back one commit, so B is gone from the branch.'],
          ['Revert "B", then B, then A', 'That is what `revert` does. `reset` removes the commit instead.'],
          ['Nothing is printed', 'Commit A is still there, so the log shows it.'],
        ],
        { py: GITPY + 'commit("A")\ncommit("B")\ng("reset", "--hard", "HEAD~1")\nprint(log())' },
      ),
    ),
    piece(
      'Which one to use',
      [
        TABLE(
          ['Situation', 'Use'],
          ['Throw away uncommitted edits', '`git restore <file>`'],
          ['Unstage something', '`git restore --staged <file>`'],
          ['Undo a commit that is already pushed or shared', '`git revert <commit>`'],
          ['Undo local commits nobody else has', '`git reset`'],
        ),
        NOTE('Rule of thumb: never rewrite history that other people have already pulled.'),
      ],
      mc(
        'q5',
        'A bad commit was already pushed to the shared `main` branch and your teammates have pulled it. How should you undo it?',
        ['Use `git revert`, which adds a new commit that cancels the bad one.', 'History stays intact for everyone, so nobody\'s copy conflicts with the fix.'],
        [
          ['Use `git reset --hard` and force-push.', 'This rewrites shared history and breaks your teammates\' copies.'],
          ['Delete the repository and re-create it.', 'That destroys all history for the whole team.'],
          ['Ask teammates to ignore the bad commit.', 'The bad code would stay in the project. A revert removes its effect cleanly.'],
        ],
      ),
    ),
    piece(
      'The safety net',
      [
        P('Git remembers more than you think. The **reflog** records every place `HEAD` has been, even after a hard reset. If you reset away a commit by mistake, it is usually still recoverable for a while.'),
        CODE('git reflog        # list where HEAD has been\ngit reset --hard HEAD@{2}   # jump back to an earlier state'),
        NOTE('This works only for committed work. Uncommitted edits that you discard are gone.'),
      ],
      mc(
        'q6',
        'You ran `git reset --hard HEAD~3` and realise you removed a commit you needed. It was committed before the reset. What can you try?',
        ['Run `git reflog` to find the lost commit, then reset back to it.', 'The reflog still lists where `HEAD` was before the reset, so the commit can usually be recovered.'],
        [
          ['Nothing: the commits are erased instantly and permanently.', 'Committed work stays reachable through the reflog for a while after a reset.'],
          ['Reinstall Git.', 'That does not bring back anything, and is not needed.'],
          ['Run `git init` again.', 'This would create a new, empty repository and does not recover history.'],
        ],
      ),
    ),
  ],
  summary: [
    '`git restore <file>` discards uncommitted edits for good. `git restore --staged <file>` unstages.',
    '`git revert` undoes a commit by adding a new one, so it is safe for shared history.',
    '`git reset --hard` rewrites history and discards work: use it only on commits nobody else has.',
    'The reflog can usually recover committed work after a mistaken reset.',
  ],
  goDeeper: [PROGIT, { label: 'Pro Git: reset demystified', url: 'https://git-scm.com/book/en/v2/Git-Tools-Reset-Demystified' }],
})
