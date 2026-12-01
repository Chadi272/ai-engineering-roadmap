import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const BICEP = { label: 'Azure Bicep documentation', url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/' }
const AZD = { label: 'Azure Developer CLI (azd) documentation', url: 'https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }

export default lesson({
  id: 'dm-iac',
  title: 'Infrastructure as code',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 7,
  pieces: [
    piece(
      'Click once, and you can never do it again',
      [
        P('Creating resources in a portal works exactly once. **Infrastructure as code** means declaring what should exist in files that live in version control, and letting a tool make reality match. For AI systems the argument is stronger than usual, because the configuration that matters is spread across many resources and includes the settings that decide behaviour and safety.'),
        TABLE(
          ['Portal clicks', 'Infrastructure as code'],
          ['Not reproducible', 'The same definition builds every environment'],
          ['Not reviewable', 'Changes go through pull request review'],
          ['No history', 'Version control shows who changed what and why'],
          ['Drift is invisible', 'Drift can be detected and corrected'],
          ['Disaster recovery is a memory exercise', 'Rebuild from the definition'],
        ),
        NOTE('The governance lesson made the related point: infrastructure as code is also your audit evidence for "what is deployed and who approved it", at no extra effort.'),
      ],
      mc(
        'q1',
        'Why is infrastructure as code particularly valuable for AI systems?',
        ['The configuration that decides behaviour and safety is spread across many resources, and it must be identical and reviewable across environments', 'Spread-out, behaviour-affecting settings need a single reviewable definition.'],
        [
          ['AI resources cannot be created in a portal', 'They can, which is the temptation.'],
          ['It makes models more accurate', 'Model quality is unaffected.'],
          ['It removes the need for environments', 'It is how you build them consistently.'],
        ],
      ),
      { goDeeper: [BICEP] },
    ),
    piece(
      'What belongs in the definition',
      [
        P('Everything that must exist and every setting that affects behaviour or access. The test is simple: if rebuilding the environment from scratch without it would produce something different, it belongs in the definition.'),
        TABLE(
          ['In the definition', 'Why'],
          ['Resources: AI platform, search, storage, key store, compute', 'They must exist'],
          ['Model deployments, with model, version and capacity', 'They decide behaviour and quota'],
          ['Role assignments', 'The access model should be reviewable'],
          ['Networking: private endpoints, rules, public access disabled', 'Security posture'],
          ['Diagnostic settings', 'Where logs and metrics go'],
          ['Content filter configuration, where expressible', 'A safety setting'],
          ['Tags: owner, environment, cost centre', 'Governance and cost attribution'],
          ['Secret references, never secret values', 'Secrets live in the store'],
        ),
        CODE('// conceptual Bicep-style sketch\nresource chat \'deployments@...\' = {\n  name: \'chat-main\'\n  properties: { model: { name: modelName, version: modelVersion } }\n  sku: { name: \'Standard\', capacity: chatCapacity }   // tokens per minute\n}'),
      ],
      mc(
        'q2',
        'Why include model deployments in the infrastructure definition rather than creating them by hand?',
        ['The model, version and capacity decide behaviour and quota, so they must be reviewable and identical across environments', 'A deployment is a behaviour-affecting configuration.'],
        [
          ['Deployments cannot be created in a portal', 'They can.'],
          ['It makes the model respond faster', 'Latency is unaffected.'],
          ['Code-created deployments are cheaper', 'Cost follows usage.'],
        ],
      ),
    ),
    piece(
      'Parameters, not copies',
      [
        P('One definition, **parameterised per environment**. The common failure is three near-identical copies that drift apart, so that production has a setting test does not, and nobody knows which is intended.'),
        CODE('# one template, three parameter files\nmain.bicep\nparams/dev.bicepparam     capacity=10   publicAccess=enabled\nparams/test.bicepparam    capacity=20   publicAccess=disabled\nparams/prod.bicepparam    capacity=120  publicAccess=disabled'),
        TABLE(
          ['Parameterise', 'Keep identical'],
          ['Capacity and scale', 'Resource types and their relationships'],
          ['Network exposure', 'Role assignment structure'],
          ['Model version, during an upgrade', 'Diagnostic settings'],
          ['Names and tags', 'Safety configuration shape'],
        ),
      ],
      fixbug(
        'q3',
        'An environment\'s definition has drifted. Find the faulty line, then pick the fix.',
        [
          [0, '// prod-template.bicep  (a copy of dev-template.bicep, edited by hand)'],
          [0, 'param capacity int = 120'],
          [0, 'param publicNetworkAccess string = \'Enabled\'   // left over from the dev copy'],
          [0, 'resource search \'searchServices@...\' = { ... }'],
        ],
        3,
        'Use one template with parameter files per environment, and set publicNetworkAccess to \'Disabled\' for production',
        [
          ['param publicNetworkAccess string = \'Enabled\' // documented as intentional', 'Documenting an exposure does not make it correct for production.'],
          ['Delete the parameter and hard-code \'Enabled\'', 'That makes the wrong value permanent.'],
          ['param capacity int = 20', 'Reducing capacity does not address the network exposure.'],
        ],
        {
          lineWhy: { 1: 'The comment reveals how the drift happened, and the exposure is the defect.', 2: 'Production capacity of 120 is plausible.', 4: 'The resource itself is fine.' },
          correct: 'A hand-edited copy carried a development default into production, leaving the service publicly reachable. One template with per-environment parameters makes such a difference impossible to introduce silently and visible in review.',
        },
      ),
    ),
    piece(
      'Detecting drift',
      [
        P('Reality diverges from the definition: someone changes a setting in the portal during an incident, a platform default shifts, a resource is created manually. **Drift detection** compares the two and tells you. Run it on a schedule, treat a difference as a finding, and either correct reality or update the definition deliberately.'),
        FLOW(['Definition in version control'], ['Deployment applies it'], ['Someone changes reality'], ['Drift detection reports the difference'], ['Correct, or update the definition']),
      ],
      mc(
        'q4',
        'Drift detection reports that production has a role assignment the definition does not. What should you do?',
        ['Investigate why it exists, then either remove it or add it to the definition with a review, so the definition stays authoritative', 'Either reality or the definition must change, deliberately.'],
        [
          ['Ignore it: someone added it for a reason', 'An unreviewed access grant is exactly what to investigate.'],
          ['Delete the definition and use the portal', 'That abandons reviewability.'],
          ['Disable drift detection to reduce noise', 'That hides unreviewed changes.'],
        ],
      ),
    ),
    piece(
      'Rebuild as a measured capability',
      [
        P('The real test of infrastructure as code is whether you can **rebuild an environment from nothing**. Rehearse it on a non-production environment and record the time. That number is also your answer to "how long would recovery take?", which is otherwise a guess.'),
      ],
      predict(
        'q5',
        'Rebuilding takes 18 minutes for infrastructure and 95 minutes to re-index the corpus. What does this print for the total in minutes and in hours?',
        'infra, reindex = 18, 95\ntotal = infra + reindex\nprint(total, round(total / 60, 2))',
        ['113 1.88', 'Just under two hours, of which the re-indexing dominates. That shows where to invest if recovery time matters: the index, not the infrastructure.'],
        [
          ['113 113.0', 'The second figure is in hours.'],
          ['95 1.58', 'The infrastructure time counts too.'],
          ['18 0.3', 'The re-indexing is the larger part.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keep it simple, and keep it with the code',
      [
        P('Finally, two pieces of practical advice. Tools (Bicep, Terraform, the Azure Developer CLI, and the equivalents on other clouds) matter less than the discipline. And keep the definitions **in the same repository as the application**, so a change requiring both arrives as one reviewable change.'),
        TABLE(
          ['Practice', 'Why'],
          ['Definitions in the application repository', 'One pull request for a change needing code and infrastructure'],
          ['The same template for every environment', 'No drift between copies'],
          ['A deployment command anyone can run', 'Nobody needs portal knowledge'],
          ['Review required for production', 'An access or exposure change gets seen'],
          ['Document the rebuild procedure and its measured time', 'Recovery is a known quantity'],
        ),
        NOTE('If a new engineer cannot create a working development environment with one documented command, the setup is not yet infrastructure as code.'),
      ],
      mc(
        'q6',
        'What is a good test of whether your infrastructure as code is working?',
        ['A new engineer can create a working development environment with one documented command', 'Reproducibility by someone without portal knowledge is the proof.'],
        [
          ['The templates are long and detailed', 'Length is not the measure.'],
          ['Only one person knows how to run the deployment', 'That is the problem it solves.'],
          ['Production was built from the portal and then exported', 'An export is not an authoritative definition.'],
        ],
      ),
      { goDeeper: [AZD, DEMO] },
    ),
  ],
  summary: [
    'Infrastructure as code declares what should exist in version control, which makes environments reproducible, changes reviewable and drift detectable, and provides audit evidence.',
    'Include resources, model deployments with version and capacity, role assignments, networking, diagnostics, safety configuration, tags and secret references, never secret values.',
    'Use one parameterised template rather than per-environment copies, which is how a development default silently reaches production.',
    'Detect drift and resolve it deliberately, rehearse and time a full rebuild, keep definitions in the application repository, and make one documented command enough to build an environment.',
  ],
  goDeeper: [BICEP, AZD, DEMO],
})
