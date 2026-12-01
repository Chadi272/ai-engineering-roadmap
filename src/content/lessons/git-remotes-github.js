import { FLOW, NOTE, P, TABLE, GITPY, lesson, mc, piece, predict, snippet } from '../kit.js'

const PROGIT = { label: 'Pro Git: working with remotes', url: 'https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes' }

export default lesson({
  id: 'git-remotes-github',
  title: 'Remotes, push, pull and GitHub',
  module: 'foundation',
  topic: 'git',
  minutes: 6,
  pieces: [
    piece(
      'Local and remote',
      [
        P('Git is **distributed**: every clone is a full repository with the whole history. A **remote** is simply another copy of the repository, usually on a server such as GitHub. You give each remote a short name, and the one you cloned from is called `origin` by default.'),
        P('GitHub is a hosting service built on Git. It adds the website, collaboration tools and pull requests around the remote copy.'),
        FLOW(['Your laptop', 'local repository'], ['push / fetch / pull'], ['GitHub', 'remote: origin']),
      ],
      mc(
        'q1',
        'You run `git clone https://github.com/team/app.git`. What is `origin`?',
        ['The default name Git gives to the remote copy you cloned from.', 'It is a nickname for the remote URL, so you can write `origin` instead of the full address.'],
        [
          ['The first commit in the project.', 'The first commit is just called the root commit. `origin` names a remote.'],
          ['The main branch.', 'The branch is usually called `main`. `origin` is a remote, not a branch.'],
          ['Your username on GitHub.', '`origin` is a name for the remote, not for a person.'],
        ],
      ),
      { goDeeper: [PROGIT] },
    ),
    piece(
      'What clone sets up',
      [
        P('`git clone` downloads the full repository, checks out the default branch, and records the source as the remote named `origin`. You can list remotes at any time with `git remote`.'),
      ],
      predict(
        'q2',
        'You clone a repository into a folder called `project`, then run `git remote` inside it. What does it print?',
        'git clone <url> project\ncd project\ngit remote',
        ['origin', '`clone` registers the address you cloned from under the name `origin`, and `git remote` lists the names of your remotes.'],
        [
          ['project', '`project` is the name of the local folder. Remotes are named separately.'],
          ['main', '`main` is a branch name. `git remote` lists remotes.'],
          ['Nothing', 'A cloned repository always has `origin` set up.'],
        ],
        { py: 'import subprocess, tempfile, os\nd = tempfile.mkdtemp()\nenv = {**os.environ, "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_SYSTEM": os.devnull}\nsubprocess.run(["git", "init", "--bare", "-b", "main", "remote.git"], cwd=d, env=env, capture_output=True)\nsubprocess.run(["git", "clone", "remote.git", "project"], cwd=d, env=env, capture_output=True)\nprint(subprocess.run(["git", "remote"], cwd=os.path.join(d, "project"), env=env, capture_output=True, text=True).stdout.strip())' },
      ),
    ),
    piece(
      'Pushing your work',
      [
        P('Commits stay on your machine until you **push** them. `git push origin main` uploads your `main` branch to the remote named `origin`. The first time you push a new branch, add `-u` so Git remembers where it goes, and later a plain `git push` works.'),
      ],
      snippet(
        'q3',
        'Write the command that uploads your local branch `main` to the remote named `origin`.',
        {
          placeholder: 'git push ...',
          accept: ['git push origin main', 'git push -u origin main'],
          hint: 'The pattern is `git push`, then the remote name, then the branch name.',
          near: [[/^gitpullorigin/, '`pull` downloads from the remote. To upload your commits, use `push`.']],
          correct: 'Yes. With `-u`, Git also remembers the pairing, so later you can type just `git push`.',
          wrong: 'Not quite. Use `git push`, then the name of the remote, then the name of the branch.',
        },
      ),
    ),
    piece(
      'Fetch and pull',
      [
        P('Two commands bring remote changes down. They differ in what they do next.'),
        TABLE(
          ['Command', 'What it does'],
          ['`git fetch`', 'Downloads new commits, but does not change your files or branches'],
          ['`git pull`', '`fetch`, then merges (or rebases) the new commits into your current branch'],
        ),
        NOTE('Fetching first is a safe way to look at what changed before you decide to merge it.'),
      ],
      mc(
        'q4',
        'What is the difference between `git fetch` and `git pull`?',
        ['`fetch` only downloads the new commits. `pull` downloads them and also merges them into your current branch.', 'Fetch is read-only for your branch. Pull is fetch plus an integration step.'],
        [
          ['They are identical.', '`pull` does an extra step: it integrates the downloaded commits into your branch.'],
          ['`fetch` uploads your commits, and `pull` downloads them.', 'Uploading is `push`. Both `fetch` and `pull` download.'],
          ['`fetch` deletes the remote branch.', 'Fetch never deletes anything on the remote. It only reads from it.'],
        ],
      ),
    ),
    piece(
      'When a push is rejected',
      [
        P('If someone else pushed while you were working, the remote has commits you do not have. Git refuses your push, so that you do not overwrite their work. The fix is to bring their changes in first, then push again.'),
        NOTE('Do not use `git push --force` to get around this on a shared branch. It overwrites other people\'s commits.'),
      ],
      mc(
        'q5',
        '`git push` is rejected with "updates were rejected because the remote contains work that you do not have locally". What should you do?',
        ['Pull the remote changes, resolve any conflicts, then push again.', 'That brings their commits into your branch, so your push builds on top of them instead of overwriting them.'],
        [
          ['Force push with `--force`.', 'This overwrites the remote history and can destroy your teammates\' commits.'],
          ['Delete the remote repository.', 'That would destroy everyone\'s shared work.'],
          ['Wait and push again without changing anything.', 'Nothing changes by waiting. The remote still has commits you lack.'],
        ],
      ),
    ),
    piece(
      'Why this matters on a team',
      [
        P('A healthy habit: **pull before you start**, commit small, and **push often**. Work that exists only on your laptop is lost if the laptop is, and nobody else can build on it or review it.'),
      ],
      mc(
        'q6',
        'You have finished a day of work on a feature, committed it locally, and not pushed. What is the biggest risk?',
        ['If your laptop fails, that work is lost, and nobody else can see or review it.', 'Commits are only safe once they exist somewhere other than a single machine.'],
        [
          ['Nothing: local commits are fully backed up.', 'A local commit exists only on your machine until you push it.'],
          ['Git will delete old commits automatically.', 'Git does not delete commits on its own.'],
          ['The commits will be published automatically at midnight.', 'Git never publishes anything without a push.'],
        ],
      ),
    ),
  ],
  summary: [
    'A remote is another copy of the repository. `origin` is the default name for the one you cloned from.',
    '`git push origin main` uploads your commits. `git fetch` downloads without merging. `git pull` fetches and merges.',
    'A rejected push means the remote has commits you lack: pull first, then push. Do not force-push shared branches.',
    'Push often, so your work is backed up and others can review it.',
  ],
  goDeeper: [PROGIT, { label: 'GitHub Docs: about remote repositories', url: 'https://docs.github.com/en/get-started/git-basics/about-remote-repositories' }],
})
