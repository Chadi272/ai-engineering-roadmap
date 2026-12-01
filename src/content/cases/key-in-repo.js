// Cloud boss level (Detective): the key in the repository.
export default {
  id: 'key-in-repo',
  title: 'Case: the key in the repository',
  module: 'cloud',
  minutes: 9,
  brief:
    'A security alert reports an AI model API key found in a public code repository. The key belongs to your organisation. The repository is a personal one, not the company\'s, and the commit is four months old. Nobody has reported a problem, and the monthly bill looks normal. Work out what happened, how bad it is, and what must be done.',
  evidence: [
    {
      id: 'alert',
      title: 'The alert',
      sub: 'From a secret-scanning service',
      kind: 'rows',
      rows: [
        { id: 'a-what', k: 'Found', v: 'A model API key matching your resource' },
        { id: 'a-where', k: 'Where', v: 'A public personal repository, in a file named config_backup.py' },
        { id: 'a-when', k: 'Committed', v: '4 months ago', key: true },
        { id: 'a-now', k: 'Still present', v: 'The file was deleted 3 months ago; the commit remains in the history', key: true },
      ],
    },
    {
      id: 'usage',
      title: 'Usage on that resource',
      sub: 'Last four months',
      kind: 'table',
      columns: ['Month', 'Requests', 'Cost', 'From the application identity'],
      rows: [
        { id: 'u-1', cells: ['Month 1', '412,000', '£1,710', '412,000'] },
        { id: 'u-2', cells: ['Month 2', '448,000', '£1,860', '447,100'], key: true },
        { id: 'u-3', cells: ['Month 3', '455,000', '£1,890', '453,800'] },
        { id: 'u-4', cells: ['Month 4', '470,000', '£1,950', '468,600'], key: true },
      ],
    },
    {
      id: 'config',
      title: 'How the application authenticates',
      sub: 'Current configuration',
      kind: 'code',
      lines: [
        { id: 'c-1', text: '# the service reads a key from configuration' },
        { id: 'c-2', text: 'AZURE_OPENAI_API_KEY=<key 1, the one that leaked>', key: true },
        { id: 'c-3', text: '# key 2 exists on the resource and is unused' },
        { id: 'c-4', text: '# no workload identity configured' },
        { id: 'c-5', text: '# the resource allows public network access from anywhere', key: true },
      ],
    },
    {
      id: 'controls',
      title: 'Controls in place',
      sub: 'At the time of the leak',
      kind: 'rows',
      rows: [
        { id: 'k-scan', k: 'Secret scanning in the company pipeline', v: 'Yes, on company repositories only', key: true },
        { id: 'k-rotate', k: 'Key rotation schedule', v: 'None: the key has never been rotated' },
        { id: 'k-net', k: 'Network restrictions on the resource', v: 'None' },
        { id: 'k-alert', k: 'Alert on usage from unexpected networks', v: 'None', key: true },
        { id: 'k-budget', k: 'Budget alert', v: 'At 150% of the monthly average: never triggered' },
      ],
    },
    {
      id: 'how',
      title: 'How it got there',
      sub: 'From the developer, and the commit',
      kind: 'rows',
      rows: [
        { id: 'h-why', k: 'Explanation', v: 'A developer copied their working configuration into a personal project to reuse the setup' },
        { id: 'h-ignore', k: 'Was there a .gitignore entry for config files?', v: 'In the company repository, yes; in the personal one, no' },
        { id: 'h-intent', k: 'Intent', v: 'No evidence of malice: an ordinary mistake' },
      ],
    },
    {
      id: 'ruled-out',
      title: 'What the evidence does and does not show',
      sub: 'Checks already done',
      kind: 'rows',
      rows: [
        { id: 'x-anom', k: 'Unaccounted requests', v: 'About 900 to 1,400 a month, not from the application identity', key: true },
        { id: 'x-content', k: 'Were those requests logged with content?', v: 'No: only the counts are available' },
        { id: 'x-data', k: 'Could the key read your documents?', v: 'No: the key authorises model calls, not the search index' },
        { id: 'x-other', k: 'Is the same key used anywhere else?', v: 'Yes: in two internal scripts, both would break on rotation' },
      ],
    },
  ],
  keyClues: [
    { id: 'a-now', why: 'Deleting the file did not remove the key: the commit remains in the history and in every clone and fork. The key has been exposed for four months.' },
    { id: 'x-anom', why: 'Around a thousand requests a month are not from the application identity. The key has been used by someone else, at a level small enough to hide inside the bill.' },
    { id: 'c-5', why: 'With public network access and no restrictions, a leaked key is usable from anywhere in the world.' },
    { id: 'k-alert', why: 'Nothing alerted on usage from an unexpected network, which is why four months of unauthorised use went unnoticed.' },
    { id: 'k-scan', why: 'Secret scanning covered company repositories only, so a copy into a personal repository was invisible to it.' },
    { id: 'u-4', why: 'The bill grew gently and stayed within the 150% budget alert, which is why cost monitoring never flagged it.' },
  ],
  hints: [
    'The file was deleted three months ago. Does that mean the key stopped being exposed?',
    'Compare the total requests with the requests from the application identity, month by month.',
    'Ask what the key can actually do, and from where it can be used.',
    'Then ask which control would have caught this, and when.',
  ],
  verdict: {
    cause: {
      prompt: 'What happened, and how serious is it?',
      options: [
        { id: 'a', text: 'A long-lived key was copied into a personal public repository and remains in its history. It has been usable from any network for four months, and roughly a thousand requests a month came from outside the application, hidden inside normal cost growth.' },
        { id: 'b', text: 'Nothing serious: the file was deleted, so the key is no longer exposed.' },
        { id: 'c', text: 'An attacker breached the company network and extracted the credential.' },
        { id: 'd', text: 'The provider leaked the key from their side.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The exposure is four months old and continuing, because deletion does not remove a commit from history, clones or forks. The unaccounted requests show it was used. The cost was small enough to hide, which is exactly why unauthorised use of a model key often goes unnoticed.',
        wrong: {
          b: 'Deleting the file leaves the value in the commit history, and the unaccounted usage shows real use.',
          c: 'There is no evidence of a breach: a developer copied their own configuration.',
          d: 'The key was exposed from your side, in a personal repository.',
        },
      },
    },
    fix: {
      prompt: 'What should be done, in what order?',
      options: [
        { id: 'a', text: 'Rotate immediately using the second key to avoid downtime, then move the application to workload identity, restrict network access, add alerting on unexpected usage and budget anomalies, extend secret scanning, and record the incident with its detection gap.' },
        { id: 'b', text: 'Ask the developer to delete the repository, and consider the matter closed.' },
        { id: 'c', text: 'Rotate the key and change nothing else, since the leak was a one-off mistake.' },
        { id: 'd', text: 'Leave the key in place and monitor it, so the unauthorised user can be identified.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Containment comes first, and the second key exists precisely so rotation does not require downtime. Then remove the class of problem: workload identity means there is no key to leak, network restrictions mean a future credential is unusable from outside, and alerting would catch the next one in hours rather than months.',
        wrong: {
          b: 'Deleting a repository does not retract a key from forks and caches, and the key is still valid.',
          c: 'A rotation leaves the same exposure waiting for the next copy, usable from anywhere, with nothing watching.',
          d: 'Leaving a valid leaked credential active to gather evidence prolongs the exposure, and the usage is already visible in the logs.',
        },
      },
    },
  },
  lesson:
    'A credential in version control is compromised permanently, because deleting the file leaves it in the history, the clones and the forks. Rotate first, using the second key so there is no downtime, and then remove the class of problem: workload identity leaves nothing to leak, network restrictions make a future leak unusable from outside, and alerting on usage from unexpected sources turns four silent months into a few hours. Note also why cost monitoring missed it: unauthorised model use is often small enough to hide inside normal growth, so alert on the source of usage, not only on its total.',
  points: { cause: 35, fix: 35 },
  goDeeper: [
    { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' },
    { label: 'Your lessons: API keys versus managed identity, identity and private networking', local: '06_Cloud_and_Enterprise' },
  ],
}
