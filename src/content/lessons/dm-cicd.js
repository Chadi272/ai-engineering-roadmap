import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const ACTIONS = { label: 'GitHub Actions documentation', url: 'https://docs.github.com/en/actions' }
const AZD = { label: 'Azure Developer CLI (azd) documentation', url: 'https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }

export default lesson({
  id: 'dm-cicd',
  title: 'CI/CD for AI apps',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 7,
  pieces: [
    piece(
      'The pipeline, and what is different',
      [
        P('A pipeline for an AI application looks like any other, with **three additions**: the things that change behaviour are not only code, the quality checks are **statistical rather than binary**, and some checks cost money to run. Everything else (build, test, deploy, roll back) is ordinary practice.'),
        TABLE(
          ['Stage', 'Ordinary', 'AI-specific addition'],
          ['Lint and unit tests', 'Yes', 'Prompt templates render; schemas validate'],
          ['Secret scanning', 'Yes', 'Especially model keys'],
          ['Build', 'Yes', 'Pin the model and API versions used'],
          ['Infrastructure', 'Yes', 'Deployments, quota, filters'],
          ['Integration tests', 'Yes', 'A few real model calls, with a tiny budget'],
          ['Quality gate', 'Rarely', 'An evaluation set with thresholds'],
          ['Deploy and roll back', 'Yes', 'Prompt and model versions must roll back together'],
        ),
        NOTE('The gate is the genuinely new stage, and it is the subject of its own lesson. This one covers the pipeline around it.'),
      ],
      mc(
        'q1',
        'What is genuinely new in a pipeline for an AI application?',
        ['A quality gate based on an evaluation set with thresholds, because the behaviour-affecting changes are not only code and the checks are statistical', 'Statistical quality gating is the addition.'],
        [
          ['Secret scanning', 'Standard practice already.'],
          ['Deploying infrastructure', 'Standard practice already.'],
          ['Running unit tests', 'Standard practice already.'],
        ],
      ),
      { goDeeper: [ACTIONS] },
    ),
    piece(
      'Fast checks first',
      [
        P('Order the pipeline so the **cheap, deterministic** checks fail first. There is no point spending money on model calls to discover that a prompt template has a missing placeholder.'),
        FLOW(['Lint and types', 'seconds'], ['Unit tests', 'seconds'], ['Prompt and schema checks', 'seconds'], ['Secret scan', 'seconds'], ['Integration tests', 'a few model calls'], ['Evaluation gate', 'many model calls']),
        TABLE(
          ['Cheap check', 'Catches'],
          ['Every prompt template renders with test variables', 'A missing or renamed placeholder'],
          ['Every tool schema validates, and names are unique', 'A malformed or duplicated tool'],
          ['Example outputs parse against their schemas', 'A changed output contract'],
          ['Configuration has every required key', 'A deployment that fails at run time'],
          ['Evaluation set files are well formed', 'A gate that silently measures nothing'],
        ),
        P('These are ordinary unit tests over your **prompt and configuration assets**, and they catch a surprising share of real incidents for almost no cost.'),
      ],
      arrange(
        'q2',
        'Put the pipeline stages in a sensible order.',
        [
          [0, 'Lint, types and unit tests'],
          [0, 'Prompt template and schema checks'],
          [0, 'Secret scanning'],
          [0, 'Deploy infrastructure to the target environment'],
          [0, 'Integration tests with a few real model calls'],
          [0, 'The evaluation gate on the full set'],
          [0, 'Deploy the application, with rollback available'],
        ],
        {
          solution: 'Cheap deterministic checks, then secret scanning, infrastructure, integration tests, the evaluation gate, then deploy',
          correct: 'Yes. Cheap and deterministic first, paid model calls later, and the application deployed only after the gate passes.',
          wrong: 'Put the cheapest, most deterministic checks first, and only spend on model calls once they pass.',
        },
      ),
    ),
    piece(
      'Testing code that calls a model',
      [
        P('Most of your tests should **not** call a model. Mock it, and test your own logic: parsing, validation, retries, dispatch, filtering, error handling. Keep a **small** set of real-call integration tests to confirm the wiring, and keep them cheap and tolerant of wording.'),
        CODE('# unit: no model call\ndef test_rejects_invalid_label(fake_model):\n    fake_model.returns(\'{"label": "refunds"}\')     # not in the allowed set\n    assert classify("...") == "other"              # falls back safely\n\n# integration: one real call, assert loosely\ndef test_real_call_returns_valid_label():\n    assert classify_live("Where is my parcel?") in ALLOWED'),
        TABLE(
          ['Test type', 'Asserts', 'Calls a model?'],
          ['Unit', 'Your parsing, validation, fallbacks, retries', 'No'],
          ['Contract', 'Schemas and prompt templates are well formed', 'No'],
          ['Integration', 'The wiring works end to end', 'A few'],
          ['Evaluation', 'Quality against a set, with thresholds', 'Many'],
        ),
        NOTE('Never assert exact model wording in a test. Assert the **shape** (valid JSON, a label from the set, a citation present) or the test will fail on an innocuous change.'),
      ],
      mc(
        'q3',
        'Why should a test never assert the exact text a model produced?',
        ['Wording varies between runs and versions, so the test would fail on harmless changes: assert the shape or the key facts instead', 'Brittle assertions produce noise, not safety.'],
        [
          ['Because text cannot be compared in tests', 'It can: the problem is variability.'],
          ['Because tests must not call models', 'A few integration tests should.'],
          ['Because exact text is always wrong', 'It may be right, and it is unstable.'],
        ],
      ),
    ),
    piece(
      'Pipeline identity, and no keys',
      [
        P('The pipeline itself is an identity that deploys to your cloud. Use **federated credentials** (the pipeline authenticates as a workload identity with no stored secret) rather than a long-lived credential in a repository secret. Give it **deployment** permissions, not application data permissions, and require review for production.'),
        TABLE(
          ['Pipeline should', 'Pipeline should not'],
          ['Create and update infrastructure', 'Read application or customer data'],
          ['Deploy the application', 'Hold a long-lived cloud credential'],
          ['Run evaluations against a test environment', 'Have production data access by default'],
          ['Require approval for production', 'Deploy to production from any branch'],
        ),
      ],
      mc(
        'q4',
        'Why prefer a federated credential over a stored secret for a deployment pipeline?',
        ['There is no long-lived secret to leak or rotate, and the pipeline\'s identity is attributable', 'The same reason managed identity beats keys for applications.'],
        [
          ['It deploys faster', 'Speed is unaffected.'],
          ['It grants broader permissions', 'Permissions should be narrow either way.'],
          ['Stored secrets are not supported', 'They are, and they are worse.'],
        ],
      ),
      { goDeeper: [AZD] },
    ),
    piece(
      'Budget the pipeline',
      [
        P('Because some checks cost money, a pipeline can become a surprising line in your bill, especially if the full evaluation runs on every commit. The usual answer: a **small subset** on every commit, the **full set** on a pull request to the release branch.'),
      ],
      predict(
        'q5',
        'A full evaluation costs $4.80 and a subset $0.35. With 40 commits and 6 release pull requests a week, what does this print for the weekly cost of subset-on-commit plus full-on-release, and of running the full set every time?',
        'full, subset, commits, releases = 4.80, 0.35, 40, 6\nmixed = commits * subset + releases * full\nprint(round(mixed, 2), round((commits + releases) * full, 2))',
        ['42.8 220.8', 'Forty-three a week against two hundred and twenty-one, for the same protection where it matters. The subset catches gross regressions early and the full set gates the release.'],
        [
          ['220.8 42.8', 'The values are reversed: the mixed strategy is cheaper.'],
          ['14.0 192.0', 'Include both parts of the mixed strategy.'],
          ['42.8 192.0', 'The full-set-every-time figure covers all 46 runs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Rolling back the whole behaviour',
      [
        P('The AI-specific rollback trap: behaviour comes from **code, prompts, model version and configuration**, so rolling back code alone can leave you with new prompts on old code, or an old prompt against a new model. Version them **together** and roll back as a unit.'),
        FLOW(['A release is one unit', 'code + prompts + model version + config'], ['Deployed together'], ['Rolled back together'], ['Known-good state restored']),
        TABLE(
          ['Rolled back together', 'Why'],
          ['Application code', 'Obvious'],
          ['Prompt versions', 'A prompt may depend on new code, or vice versa'],
          ['Model deployment version', 'A prompt may be tuned for a specific version'],
          ['Configuration schema and values', 'New keys may not exist in the old code'],
          ['Tool schemas', 'Changed tools break old dispatch code'],
        ),
        NOTE('Record the **release identifier in every trace**. Then "when did this start?" is answered by a query rather than by archaeology.'),
      ],
      mc(
        'q6',
        'Why must prompts and the model version roll back together with code?',
        ['Behaviour comes from all of them, so rolling back one leaves an untested combination', 'A partial rollback is a new, unverified configuration.'],
        [
          ['Prompts cannot be deployed separately', 'They can, which is the risk.'],
          ['Model versions cannot be changed', 'They can.'],
          ['Only code affects behaviour', 'Prompts and model versions do too.'],
        ],
      ),
      { goDeeper: [DEMO] },
    ),
  ],
  summary: [
    'A pipeline for AI adds three things: behaviour-affecting assets beyond code, statistical quality checks, and checks that cost money. Order it so cheap deterministic checks fail first.',
    'Test your own logic with a mocked model, keep a few loose integration tests for wiring, and never assert exact model wording.',
    'Give the pipeline a federated credential with deployment permissions only, and require review for production.',
    'Budget paid checks with a subset on every commit and the full set before release, and version and roll back code, prompts, model version and configuration as one unit, recording the release id in every trace.',
  ],
  goDeeper: [ACTIONS, AZD, DEMO],
})
