import { CODE, NOTE, P, GITPY, arrange, lesson, mc, piece, predict, snippet } from '../kit.js'

const PROGIT = { label: 'Pro Git: basic merge conflicts', url: 'https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging' }

export default lesson({
  id: 'git-conflicts',
  title: 'Resolving merge conflicts',
  module: 'foundation',
  topic: 'git',
  minutes: 6,
  pieces: [
    piece(
      'What causes a conflict',
      [
        P('Git can combine two branches automatically when they changed **different** parts of the files. A **merge conflict** happens when both branches changed the **same lines** (or one deleted what the other edited), and Git cannot tell which version you want.'),
        P('A conflict is not an error. It is Git asking a human to decide.'),
      ],
      mc(
        'q1',
        'When will Git report a merge conflict?',
        ['When both branches changed the same lines of the same file in different ways.', 'Git cannot choose between two different edits of the same lines, so it asks you.'],
        [
          ['Whenever two branches exist.', 'Branches by themselves never conflict. Only overlapping changes do.'],
          ['Whenever you edit a file.', 'Editing is normal. A conflict appears only when a merge finds overlapping edits.'],
          ['Only when the repository is corrupted.', 'Conflicts are a normal part of teamwork and have nothing to do with corruption.'],
        ],
      ),
      { goDeeper: [PROGIT] },
    ),
    piece(
      'Reading the markers',
      [
        P('Git writes both versions into the file between **conflict markers**. Everything between `<<<<<<<` and `=======` is the version from the branch you are on. Everything between `=======` and `>>>>>>>` is the version from the branch being merged in.'),
        CODE('<<<<<<< HEAD\nmodel = "small"\n=======\nmodel = "large"\n>>>>>>> feature'),
      ],
      mc(
        'q2',
        'You are on `main` and run `git merge feature`. In the file above, which line is the version coming from `feature`?',
        ['`model = "large"`', 'The part after `=======` and before `>>>>>>> feature` is the incoming branch\'s version.'],
        [
          ['`model = "small"`', 'That is the version on your current branch (`HEAD`), in the part before `=======`.'],
          ['Both lines come from `main`.', 'One side is yours and the other is the incoming branch\'s.'],
          ['Neither: markers are a Git bug.', 'Markers are how Git shows the two competing versions so that you can decide.'],
        ],
        { mono: false },
      ),
    ),
    piece(
      'How a conflict shows up',
      [
        P('During an unresolved conflict, `git status --short` marks the file with `UU`, meaning "unmerged, modified on both sides".'),
      ],
      predict(
        'q3',
        'Both branches changed the same line of `notes.txt` differently, and you run the merge. What does `git status --short` then print?',
        'git switch main\ngit merge feature     # CONFLICT\ngit status --short',
        ['UU notes.txt', '`UU` means unmerged in both the staging area and the working directory: the merge stopped and is waiting for you.'],
        [
          ['M  notes.txt', 'A single staged `M` would mean the merge had succeeded and the change was staged.'],
          ['?? notes.txt', '`??` means untracked. The file is tracked, and in conflict.'],
          ['AA notes.txt', '`AA` means both sides added the same new file. Here both sides modified an existing file.'],
        ],
        { py: GITPY + 'w("notes.txt", "base")\ng("add", "notes.txt")\ncommit("base")\ng("switch", "-c", "feature")\nw("notes.txt", "feature")\ng("commit", "-am", "f")\ng("switch", "main")\nw("notes.txt", "main")\ng("commit", "-am", "m")\ng("merge", "feature")\nprint(g("status", "--short"))' },
      ),
    ),
    piece(
      'Resolving it',
      [
        P('To resolve a conflict: open the file, decide what the final text should be, and **delete the markers**. Then tell Git you are done by staging the file, and finish the merge with a commit.'),
      ],
      arrange(
        'q4',
        'Tap the steps in the order you resolve a conflict.',
        [
          [0, 'Edit the file to the final text and remove the markers'],
          [0, 'git add notes.txt'],
          [0, 'git commit'],
        ],
        {
          solution: 'edit  →  git add  →  git commit',
          correct: 'Right. Edit to the version you want, stage the file to mark it resolved, then commit to finish the merge.',
          wrong: 'Not yet. The file must be fixed before it is staged, and you commit last to complete the merge.',
        },
      ),
    ),
    piece(
      'Backing out',
      [
        P('If you start a merge and want no part of it, you do not have to fix anything. You can cancel and return to how things were before the merge.'),
      ],
      snippet(
        'q5',
        'Write the command that cancels a merge that is stuck in conflict and returns to the state before it began.',
        {
          placeholder: 'git merge ...',
          accept: ['git merge --abort'],
          hint: 'It is a `git merge` option meaning "stop".',
          near: [[/^gitresethard/, '`git reset --hard` can also undo it, but it is blunt and throws away other uncommitted work. `git merge --abort` is the targeted way.']],
          correct: 'Yes. Your files go back to how they were before the merge started.',
          wrong: 'Not quite. Use `git merge` with the option that aborts.',
        },
      ),
    ),
    piece(
      'Fewer conflicts',
      [
        P('You cannot avoid every conflict, but you can make them smaller and rarer. Conflicts grow with the time branches stay apart and the amount of code they touch.'),
        NOTE('Good habits: merge or rebase `main` into your branch often, keep branches short-lived, and keep pull requests small and focused.'),
      ],
      mc(
        'q6',
        'Which habit reduces merge conflicts the most?',
        ['Keep branches short-lived, and bring in the latest `main` often.', 'The less time two branches drift apart, the fewer overlapping edits they accumulate.'],
        [
          ['Work on one huge branch for months.', 'The longer a branch lives, the more it drifts from `main`, and the bigger the conflicts.'],
          ['Never pull the latest changes.', 'Working from an old base makes conflicts more likely.'],
          ['Edit the same file in many branches at once.', 'Overlapping edits are exactly what cause conflicts.'],
        ],
      ),
    ),
  ],
  summary: [
    'A conflict happens when two branches change the same lines and Git cannot choose between them.',
    'Between `<<<<<<<` and `=======` is your version, and between `=======` and `>>>>>>>` is the incoming one.',
    'Resolve by editing the file, removing the markers, running `git add`, then `git commit`.',
    '`git merge --abort` cancels the merge. Short-lived branches and small changes reduce conflicts.',
  ],
  goDeeper: [PROGIT],
})
