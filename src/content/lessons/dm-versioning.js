import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ACTIONS = { label: 'GitHub Actions documentation', url: 'https://docs.github.com/en/actions' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const OBS = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }

export default lesson({
  id: 'dm-versioning',
  title: 'Versioning prompts, models and data',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 7,
  pieces: [
    piece(
      'Four things change behaviour',
      [
        P('In an ordinary application, behaviour comes from code. In an AI application it comes from **four** things, and three of them are invisible to a normal deployment history. If you cannot name the version of each, you cannot explain a change in behaviour.'),
        TABLE(
          ['What', 'Changes behaviour by', 'Versioned how'],
          ['Code', 'Logic and control flow', 'Version control, as usual'],
          ['Prompts', 'Instructions, examples, format', 'Files in version control, with an id'],
          ['Model and version', 'Everything the model does', 'Pinned, and recorded per call'],
          ['Data: index and retrieval configuration', 'What the model is told', 'An index version, and a chunking configuration'],
        ),
        NOTE('The classic incident: nobody deployed anything, and the answers changed. One of the invisible three moved.'),
      ],
      mc(
        'q1',
        'Behaviour changed with no code deployment. Which three candidates should you check?',
        ['The prompt version, the model or its version behind the deployment, and the index or retrieval configuration', 'Those are the behaviour-affecting things outside the code history.'],
        [
          ['The programming language, the framework and the operating system', 'None of those changes on its own.'],
          ['The user interface, the logo and the colours', 'Presentation does not change answers.'],
          ['The network, the firewall and the DNS', 'Those cause failures, not different answers.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Prompts as versioned assets',
      [
        P('Treat prompts exactly as you treat code: **files in the repository**, reviewed in pull requests, with an identifier you can log. Not strings embedded in the application, not rows edited in a database by hand, not a cell in a spreadsheet.'),
        CODE('prompts/\n  answer_from_context.v7.md\n  classify_ticket.v3.md\n  rewrite_query.v2.md\n\n# loaded by id, and that id is logged with every call\nPROMPT_ANSWER=answer_from_context.v7'),
        TABLE(
          ['Requirement', 'Why'],
          ['In version control', 'History, review and rollback'],
          ['An explicit id or version in the filename', 'So a trace can name it'],
          ['Loaded by configuration, not hard-coded', 'Different environments can run different versions'],
          ['Logged with every call', 'A behaviour change becomes attributable'],
          ['Covered by a rendering test', 'A missing placeholder fails in CI, not in production'],
        ),
      ],
      mc(
        'q2',
        'Why keep prompts in the repository rather than editable in a database?',
        ['They get history, review and rollback, and a change cannot bypass the pipeline and its evaluation gate', 'An editable prompt is an unreviewed deployment.'],
        [
          ['Databases cannot store long text', 'They can: the problem is governance.'],
          ['Files are faster to read', 'Performance is not the issue.'],
          ['Prompts never change', 'They change constantly, which is why history matters.'],
        ],
      ),
    ),
    piece(
      'Pin the model, and record what answered',
      [
        P('Two separate obligations, and both are needed. **Pin** the model version in your deployment configuration so it does not move without a decision. **Record** the model and version returned with each response, because a deployment can be repointed and the pinned configuration may not reflect what actually served the call.'),
      ],
      fixbug(
        'q3',
        'Behaviour changed and the team cannot explain it. Find the faulty line, then pick the fix.',
        [
          [0, 'reply = client.chat.completions.create(model=DEPLOYMENT, messages=messages)'],
          [0, 'log.info("answered", length=len(reply.choices[0].message.content))'],
          [0, 'return reply.choices[0].message.content'],
        ],
        2,
        'log.info("answered", model=reply.model, prompt_version=PROMPT_ANSWER, usage=reply.usage, release=RELEASE_ID)',
        [
          ['log.info("answered", deployment=DEPLOYMENT)', 'The deployment name does not say which model or version served the call.'],
          ['log.debug("answered")', 'Even less information, at a level that may not be collected.'],
          ['Remove the logging to reduce noise', 'That removes the only chance of an explanation.'],
        ],
        {
          lineWhy: { 1: 'The call is fine.', 3: 'Returning the content is fine.' },
          correct: 'Logging only the length tells you nothing about what produced the answer. Recording the model actually returned, the prompt version, the usage and the release id makes a behaviour change attributable to a specific cause.',
        },
      ),
    ),
    piece(
      'Versioning the data side',
      [
        P('The most overlooked version is the **index**. Its content, its chunking configuration and its embedding model all determine what the model is told, and all can change without a deployment. Give the index a version, and record which one answered.'),
        FLOW(['Documents, with a snapshot time'], ['Chunking configuration version'], ['Embedding model and version'], ['An index named for that combination'], ['Recorded in every trace']),
        TABLE(
          ['Data version element', 'Why it matters'],
          ['Index name including a version', 'docs_v4 rather than docs'],
          ['The chunking configuration that built it', 'Changing it changes retrieval entirely'],
          ['The embedding model and version', 'Changing it means rebuilding'],
          ['The ingestion run and its timestamp', 'Explains a freshness complaint'],
          ['The evaluation set version used to approve it', 'Ties the data to the evidence'],
        ),
        NOTE('Because an index change needs a rebuild anyway, versioned index names cost nothing and enable the blue-green switch from the vector database lesson.'),
      ],
      mc(
        'q4',
        'Why include a version in the index name rather than updating one index in place?',
        ['A new index can be built and evaluated alongside the old one, and switched by configuration with rollback available', 'Versioned names enable a safe switch.'],
        [
          ['Names affect retrieval quality', 'They do not.'],
          ['In-place updates are impossible', 'They are possible, and riskier.'],
          ['It reduces storage cost', 'It temporarily increases it, which is the price of safety.'],
        ],
      ),
    ),
    piece(
      'One release identifier to tie it together',
      [
        P('The practice that makes all of this usable: define a **release** as the combination of all four versions, give it an identifier, and record that identifier in **every trace**. Then any question about behaviour becomes a query against traces rather than an investigation.'),
        CODE('RELEASE=2026-05-14.3\n  code        = git 9f2c1ab\n  prompts     = answer.v7, classify.v3, rewrite.v2\n  model       = <model>:<version>  via deployment chat-main\n  index       = docs_v4 (chunking cfg c3, embed model e2)\n  eval        = set v12, groundedness 0.89, correctness 0.91'),
        TABLE(
          ['Question', 'Answered by'],
          ['When did this behaviour start?', 'The release id in traces'],
          ['What changed?', 'The diff between two release records'],
          ['What was the quality when we shipped?', 'The evaluation results in the record'],
          ['What do we roll back to?', 'The previous release, as a unit'],
        ),
      ],
      mc(
        'q5',
        'What is the practical value of recording a single release identifier in every trace?',
        ['Any question about when behaviour changed and what changed becomes a query over traces plus a diff of two release records', 'It replaces investigation with lookup.'],
        [
          ['It reduces the number of traces', 'It adds a field.'],
          ['It makes the model deterministic', 'Determinism is unrelated.'],
          ['It removes the need for evaluation', 'The release record includes evaluation results.'],
        ],
      ),
      { goDeeper: [OBS] },
    ),
    piece(
      'What this costs you, and saves you',
      [
        P('The whole practice is a handful of fields and a naming convention. The saving appears the first time something changes and nobody can explain it, which in an AI system is a matter of weeks rather than years.'),
      ],
      predict(
        'q6',
        'Without release tracking, an unexplained behaviour change takes about 6 hours to investigate, and it happens roughly twice a month. With it, 20 minutes. What does this print for the hours spent per year, before and after?',
        'before = 6 * 2 * 12\nafter = (20 / 60) * 2 * 12\nprint(before, round(after, 1))',
        ['144 8.0', 'A hundred and forty-four hours a year of archaeology against eight. The practice costs a naming convention and a few log fields.'],
        [
          ['12 2.0', 'That counts the incidents, not the hours.'],
          ['144 144.0', 'With tracking, each investigation takes 20 minutes.'],
          ['72 4.0', 'Two incidents a month over 12 months is 24 incidents.'],
        ],
        { py: true },
      ),
      { goDeeper: [ACTIONS] },
    ),
  ],
  summary: [
    'Behaviour comes from code, prompts, the model version and the data, and three of those are invisible in a normal deployment history.',
    'Keep prompts as versioned files in the repository, loaded by configuration, covered by a rendering test, and logged by id.',
    'Pin the model version and also record the model actually returned, because a deployment can be repointed.',
    'Version the index with its chunking and embedding configuration, and tie everything together with one release identifier recorded in every trace.',
  ],
  goDeeper: [FOUNDRY, OBS, ACTIONS],
})
