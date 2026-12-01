import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const AZD = { label: 'Azure Developer CLI (azd) documentation', url: 'https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/' }
const BASELINE = { label: 'Azure security baseline for Microsoft Foundry', url: 'https://learn.microsoft.com/en-us/security/benchmark/azure/baselines/azure-ai-foundry-security-baseline' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'dm-environments',
  title: 'DEV, TEST and PROD environments',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 7,
  pieces: [
    piece(
      'Why AI systems need this more, not less',
      [
        P('Separate environments are ordinary software practice. AI systems need them **more** than most, for three specific reasons: experiments consume **shared quota**, prompts and models change behaviour **without a code change**, and the data an environment can reach decides what can leak. A single shared setup means a load test throttles production and a prompt experiment reaches customer data.'),
        TABLE(
          ['Risk of one shared environment', 'Consequence'],
          ['Shared quota', 'An experiment throttles the live product'],
          ['Shared data access', 'A test prompt reads real customer records'],
          ['Shared deployments', 'A model version change affects everyone at once'],
          ['Shared index', 'Test documents appear in real answers'],
          ['Shared traces', 'Test noise buried in production evidence'],
        ),
      ],
      mc(
        'q1',
        'Which AI-specific reason makes environment separation more important than for a typical web application?',
        ['Quota is shared and finite, so experiments can throttle production capacity', 'Capacity contention is specific and immediate.'],
        [
          ['AI code is harder to write', 'Difficulty is not the issue.'],
          ['Models cannot be tested', 'They can and must be.'],
          ['Prompts cannot be version controlled', 'They can, and should be.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
    piece(
      'What each environment is for',
      [
        P('Three environments is the usual minimum, each with a distinct purpose. The purposes matter more than the names: what differs is **who uses it, what data it can reach, and what it guarantees**.'),
        TABLE(
          ['Environment', 'Who uses it', 'Data', 'Guarantees'],
          ['DEV', 'Engineers, continuously', 'Synthetic or anonymised', 'None: it may be broken'],
          ['TEST', 'Automated checks, then a human pass', 'Realistic but not live production data', 'Evaluation gates pass before promotion'],
          ['PROD', 'Real users', 'Real data, access-controlled', 'Monitored, alerting, with rollback ready'],
        ),
        NOTE('The data row is the one that most often fails in practice. A test environment pointing at the production index is a test environment with production data exposure.'),
      ],
      mc(
        'q2',
        'A test environment is configured to read the production search index. What is wrong with that?',
        ['Test access and test code now reach real data, so the environment boundary provides no data protection', 'The boundary is only as strong as the data it separates.'],
        [
          ['Nothing: reading is harmless', 'Reading real personal data in a test environment is exposure.'],
          ['It will be too slow', 'Speed is not the issue.'],
          ['The index will be corrupted', 'Reading does not corrupt it: the problem is access.'],
        ],
      ),
    ),
    piece(
      'What must differ between them',
      [
        P('An environment is not just a name on a resource group. These are the things that must genuinely differ, and each one corresponds to a lesson earlier in this module.'),
        TABLE(
          ['Aspect', 'How it differs'],
          ['Resources and quota', 'Separate resources, so capacity is isolated'],
          ['Identities and roles', 'Separate identities, with production access held by few'],
          ['Networking', 'Production private, with public access disabled'],
          ['Data', 'Synthetic in dev, realistic in test, real in production'],
          ['Model deployments', 'Dev may run a new version while production runs the proven one'],
          ['Secrets', 'Separate stores, with no shared values'],
          ['Content filter thresholds', 'May be stricter in production, and must be tested as configured'],
          ['Monitoring and alerting', 'Production alerts a person; dev does not'],
        ),
        CODE('# the same code, different configuration per environment\nAZURE_OPENAI_ENDPOINT=...      # per environment\nCHAT_DEPLOYMENT=chat-main      # dev may point at a newer version\nSEARCH_ENDPOINT=...            # separate index per environment\nLOG_LEVEL=debug|info'),
      ],
      mc(
        'q3',
        'Why might a development environment deliberately run a newer model version than production?',
        ['So the new version can be evaluated and compared before production is switched to it', 'Dev is where an upgrade is rehearsed.'],
        [
          ['Because dev deserves better models', 'It is about testing, not privilege.'],
          ['Because old versions do not work in dev', 'They work in any environment.'],
          ['To save cost', 'Version choice is not primarily a cost lever.'],
        ],
      ),
    ),
    piece(
      'Test data without using real data',
      [
        P('The hardest practical problem: realistic testing without real personal data. Three approaches, usually combined, and each has a limit worth knowing.'),
        TABLE(
          ['Approach', 'Strength', 'Limit'],
          ['Synthetic documents and questions', 'No privacy exposure at all', 'May not match real messiness'],
          ['Anonymised production data', 'Realistic structure and style', 'Anonymisation is hard to do completely'],
          ['A small curated real sample, tightly controlled', 'Genuinely representative', 'Needs a legal basis and strict access'],
        ),
        P('A practical pattern: build the **evaluation set** from a small, carefully handled real sample with a documented basis, and use **synthetic data** for the bulk of the test corpus. You then get representative measurement without a large exposure.'),
      ],
      mc(
        'q4',
        'What is the main weakness of a purely synthetic test corpus?',
        ['It may not reproduce the messiness of real documents and questions, so the system looks better in test than in production', 'Synthetic data tends to be too clean.'],
        [
          ['It cannot be indexed', 'It indexes normally.'],
          ['It is more expensive', 'It is usually cheaper.'],
          ['It cannot be used with embeddings', 'It can.'],
        ],
      ),
    ),
    piece(
      'The cost of the extra environments',
      [
        P('Separation costs something, and it is usually less than people fear because non-production environments are idle most of the time and can be smaller. Measure it rather than arguing about it.'),
      ],
      predict(
        'q5',
        'Production costs $900 a month in model usage. Dev is 8% of that volume and test 15%. What does this print for the dev and test costs, and the total monthly cost?',
        'prod = 900\ndev, test = prod * 0.08, prod * 0.15\nprint(round(dev, 2), round(test, 2), round(prod + dev + test, 2))',
        ['72.0 135.0 1107.0', 'About $207 a month for both non-production environments, a 23% uplift, in exchange for never throttling production or exposing real data in a test.'],
        [
          ['72.0 135.0 207.0', 'The total includes production.'],
          ['8.0 15.0 923.0', 'The percentages apply to the production cost.'],
          ['900.0 900.0 2700.0', 'Non-production environments carry much lower volume.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Promotion, and what must not be promoted',
      [
        P('Code, prompts and infrastructure definitions move **up** the environments through your pipeline. Data and secrets do **not** move: each environment has its own. Confusing the two is how production data arrives in a test environment and how a test secret ends up in production.'),
        FLOW(['DEV', 'build and experiment'], ['TEST', 'automated checks and evaluation gates'], ['PROD', 'monitored release'], ['Rollback available at every step']),
        TABLE(
          ['Promoted', 'Not promoted'],
          ['Application code', 'Data'],
          ['Prompt versions', 'Secrets'],
          ['Infrastructure definitions', 'Identities and role assignments as values'],
          ['Evaluation sets', 'Traces and logs'],
          ['Configuration schema', 'Configuration values'],
        ),
        NOTE('Note that **evaluation sets are promoted**: the same set must run in test and against production candidates, or the gate measures something different from what ships.'),
      ],
      mc(
        'q6',
        'Which of these should move between environments, and which must not?',
        ['Code, prompts, infrastructure definitions and evaluation sets move; data, secrets and configuration values do not', 'Definitions travel; instances and secrets stay.'],
        [
          ['Everything should move, for consistency', 'Moving data and secrets defeats the separation.'],
          ['Nothing should move: each environment is built separately', 'Then test would not be testing what ships.'],
          ['Only secrets should move, to keep them in step', 'Shared secrets remove the boundary entirely.'],
        ],
      ),
      { goDeeper: [AZD, BASELINE] },
    ),
  ],
  summary: [
    'AI systems need environment separation more than most, because quota is shared, behaviour changes without code changes, and data access decides exposure.',
    'DEV is for engineers with synthetic data, TEST is for automated checks and evaluation gates with realistic data, and PROD is monitored with real data and rollback ready.',
    'Resources, identities, networking, data, deployments, secrets, filter settings and alerting must genuinely differ, not just the resource names.',
    'Build evaluation sets from a small, carefully handled real sample and bulk test data synthetically. Promote code, prompts, infrastructure and evaluation sets; never promote data, secrets or configuration values.',
  ],
  goDeeper: [AZD, BASELINE, ARCH],
})
