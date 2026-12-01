// Foundation boss level (Detective): the vanished commit.
export default {
  id: 'vanished-commit',
  title: 'Case: the vanished commit',
  module: 'foundation',
  minutes: 8,
  brief:
    'Two developers, Ada and Bo, work on the same project. This morning Ada pushed a new search page to `main`. By lunch it was gone from GitHub, and Ada\'s teammates cannot find her commit. Nobody deleted the repository. Work out what happened, and how to put things right.',
  evidence: [
    {
      id: 'chat',
      title: 'Team chat',
      sub: 'Morning messages',
      kind: 'rows',
      rows: [
        { id: 'c-ada', k: 'Ada, 10:02', v: 'Pushed "Add search page" to main.' },
        { id: 'c-bo', k: 'Bo, 11:40', v: 'My push was rejected, so I forced it. Should be fine now.', key: true },
        { id: 'c-ada2', k: 'Ada, 13:15', v: 'My search page is not on main any more!' },
      ],
    },
    {
      id: 'history',
      title: 'Bo\'s shell history',
      sub: 'Commands Bo ran',
      kind: 'code',
      lines: [
        { id: 'h1', text: 'git commit -m "Add export button"' },
        { id: 'h2', text: 'git push origin main' },
        { id: 'h3', text: '! [rejected] main -> main (fetch first)' },
        { id: 'h4', text: 'git push --force origin main', key: true },
        { id: 'h5', text: '+ b81c2d4...e92a0f1 main -> main (forced update)' },
      ],
    },
    {
      id: 'remote',
      title: 'History on GitHub now',
      sub: 'git log --oneline origin/main',
      kind: 'code',
      lines: [
        { id: 'r1', text: 'e92a0f1 Add export button' },
        { id: 'r2', text: 'a3f4c11 Fix typo in README' },
        { id: 'r3', text: '77d0b9e Initial commit' },
      ],
    },
    {
      id: 'reflog',
      title: 'Ada\'s reflog',
      sub: 'On her laptop',
      kind: 'table',
      columns: ['Ref', 'Action'],
      rows: [
        { id: 'f-0', cells: ['HEAD@{0}', 'commit: Add search page (b81c2d4)'], key: true },
        { id: 'f-1', cells: ['HEAD@{1}', 'checkout: moving to main'] },
        { id: 'f-2', cells: ['HEAD@{2}', 'pull: fast-forward to a3f4c11'] },
      ],
    },
    {
      id: 'settings',
      title: 'Repository settings',
      sub: 'Branch rules for main',
      kind: 'rows',
      rows: [
        { id: 'b-prot', k: 'Branch protection', v: 'Off', key: true },
        { id: 'b-force', k: 'Force pushes', v: 'Allowed' },
        { id: 'b-reviews', k: 'Required reviews', v: 'None' },
      ],
    },
  ],
  keyClues: [
    { id: 'h4', why: 'Bo used `--force` after the push was rejected. A forced push makes the remote branch match Bo\'s history exactly, and discards commits Bo did not have.' },
    { id: 'c-bo', why: 'Bo\'s own message confirms it: the push was rejected, and Bo forced it instead of pulling first.' },
    { id: 'f-0', why: 'Ada\'s reflog still lists her commit `b81c2d4`, so the work still exists on her laptop and can be recovered.' },
    { id: 'b-prot', why: 'With no branch protection, nothing stopped a forced push to `main`.' },
  ],
  hints: [
    'Why do you think Bo\'s first push was rejected? What did the remote have that Bo did not?',
    'Look at the exact command Bo used to get around the rejection.',
    'Compare the history on GitHub now with Ada\'s reflog. Is her commit really gone for good?',
  ],
  verdict: {
    cause: {
      prompt: 'What made Ada\'s commit disappear from GitHub?',
      options: [
        { id: 'a', text: 'Bo force-pushed a history that did not include Ada\'s commit, which overwrote the remote `main`.' },
        { id: 'b', text: 'Git deleted the commit because of a merge conflict.' },
        { id: 'c', text: 'Ada\'s push never reached GitHub.' },
        { id: 'd', text: 'GitHub automatically removes commits after a few hours.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Bo\'s push was rejected because `main` on GitHub had Ada\'s newer commit. Instead of pulling and merging, Bo forced the push, which replaced the remote history with Bo\'s own, leaving Ada\'s commit out.',
        wrong: {
          b: 'A merge conflict stops a merge and asks for a decision. It never deletes a commit.',
          c: 'Ada\'s push worked: her message at 10:02 says so, and Bo\'s push was rejected precisely because her commit was there.',
          d: 'GitHub does not remove commits on a timer. Something rewrote the history.',
        },
      },
    },
    fix: {
      prompt: 'What is the right way to put things right?',
      options: [
        { id: 'a', text: 'Ada recovers her commit from her own repository, pulls the current `main`, merges or rebases, and pushes normally. Then turn on branch protection to block force pushes.' },
        { id: 'b', text: 'Ada force-pushes her own history to `main`.' },
        { id: 'c', text: 'Delete the repository and start from the latest files.' },
        { id: 'd', text: 'Revert Bo\'s commit and accept that the search page is lost.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Ada\'s commit still exists locally, so it can be restored. Combining it with Bo\'s work in a normal merge keeps both people\'s changes, and protection rules mean a forced push cannot silently erase work again.',
        wrong: {
          b: 'That would overwrite Bo\'s export button the same way Bo overwrote hers. Forcing is the problem, not the cure.',
          c: 'Deleting the repository would destroy all history for everyone and recover nothing.',
          d: 'Reverting Bo\'s work loses a different person\'s commit, and still leaves the search page missing.',
        },
      },
    },
  },
  lesson:
    'A rejected push is Git protecting you: the remote has work you do not have. The answer is to pull, resolve any conflicts and push normally. `git push --force` replaces the remote history with yours, so it can erase teammates\' commits. Committed work usually survives in someone\'s reflog, and branch protection is the safeguard against forced pushes to shared branches.',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'Pro Git: working with remotes', url: 'https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes' },
    { label: 'GitHub Docs: about protected branches', url: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches' },
  ],
}
