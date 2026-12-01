import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const BASELINE = { label: 'Azure security baseline for Microsoft Foundry', url: 'https://learn.microsoft.com/en-us/security/benchmark/azure/baselines/azure-ai-foundry-security-baseline' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }

export default lesson({
  id: 'sg-identity-network',
  title: 'Identity, secrets and private networking',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 8,
  pieces: [
    piece(
      'Three questions, three controls',
      [
        P('Every component in an AI system raises the same three questions, and each has a standard answer. Getting these right is unglamorous and it is what separates a system that passes a security review from one that does not.'),
        TABLE(
          ['Question', 'Control', 'Standard answer'],
          ['Who is calling?', 'Identity', 'A workload identity, not a shared key'],
          ['What may they do?', 'Authorisation', 'Role assignments at the narrowest scope'],
          ['From where?', 'Network', 'Private endpoints, with public access disabled'],
        ),
        FLOW(['Workload identity'], ['Role assignment, least privilege'], ['Private endpoint'], ['Audit log of what happened']),
      ],
      mc(
        'q1',
        'Which three controls apply to every component?',
        ['Identity (who), authorisation (what they may do) and network (from where)', 'Together they define who can reach what, from which network.'],
        [
          ['Encryption, compression and caching', 'Useful, and not the access-control triple.'],
          ['Prompt, model and temperature', 'Those are application settings.'],
          ['Logging, tracing and metrics', 'Observability, which comes after access control.'],
        ],
      ),
      { goDeeper: [BASELINE] },
    ),
    piece(
      'Workload identity everywhere',
      [
        P('The target state is **no credential in your application at all**. A platform-issued workload identity (on Azure, a managed identity) gives the running service an identity, and the platform issues short-lived tokens. Every service-to-service hop uses it: application to model, application to search, application to storage, pipeline to resources.'),
        CODE('# every hop uses the same identity, with its own role assignment\napp identity -> model deployment      (call only)\napp identity -> search index          (read only)\napp identity -> document storage      (read only)\npipeline identity -> resources        (deploy only)'),
        TABLE(
          ['Hop', 'Role it needs', 'Role it must not have'],
          ['Application to model', 'Call the deployment', 'Create or change deployments'],
          ['Application to search', 'Query the index', 'Write or delete the index'],
          ['Application to storage', 'Read the documents it needs', 'Write or delete'],
          ['Indexing pipeline to storage', 'Read', 'Write'],
          ['Indexing pipeline to search', 'Write the index', 'Call models or read application data'],
        ),
        NOTE('Write this table for your own system. The act of filling it in finds over-privileged identities faster than any scan.'),
      ],
      mc(
        'q2',
        'Your application reads documents from storage and queries a search index. What roles should its identity hold?',
        ['Read on the storage it needs and query on the index, and nothing that can write, delete or reconfigure', 'Least privilege, per hop.'],
        [
          ['Contributor on the resource group, for simplicity', 'That grants far more than reading and querying.'],
          ['The same role as the indexing pipeline', 'The pipeline needs write access that the application must not have.'],
          ['No roles, using a shared key instead', 'That returns to an unattributable shared secret.'],
        ],
      ),
    ),
    piece(
      'Secrets, when you cannot avoid them',
      [
        P('Some credentials remain: a third-party API key, a database password, a webhook signing secret. The rules are the same ones from the identity lesson, and they apply to **every** secret, not only model keys.'),
        TABLE(
          ['Rule', 'Why'],
          ['Keep secrets in a managed secret store', 'Access-controlled, audited, rotatable'],
          ['Reference them, never copy them', 'A copy in a configuration file is a second place to leak'],
          ['Inject at run time', 'Not baked into an image or a repository'],
          ['Rotate on a schedule, and on suspicion', 'Limits the window of a leak'],
          ['Scan repositories and images in CI', 'Catches the mistake before it is permanent'],
          ['Treat any exposure as compromise', 'History and clones keep the value'],
        ),
        CODE('# a reference, resolved at run time by the platform\nTHIRD_PARTY_API_KEY=@SecretRef(vault=kv-prod, name=partner-api-key)'),
      ],
      predict(
        'q3',
        'A secret scanner in CI costs about 8 seconds per build, across 300 builds a week. What does this print for the weekly cost in minutes?',
        'seconds, builds = 8, 300\nprint(round(seconds * builds / 60, 1))',
        ['40.0', 'Forty minutes of build time a week to catch a committed secret before it becomes permanent. Few security controls are that cheap.'],
        [
          ['2400.0', 'That is the total in seconds.'],
          ['0.7', 'That is one build\'s cost in minutes.'],
          ['24.0', 'Three hundred builds at 8 seconds is 2,400 seconds.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Private networking, and what it does not do',
      [
        P('**Private endpoints** give a platform service a private address inside your network, and disabling public access means the service cannot be reached from the internet at all. Combined with network rules, this closes the "a leaked key is usable from anywhere" problem. It does **not** address what an authorised caller may do, which remains an authorisation question.'),
        FLOW(['Your virtual network'], ['Private endpoint for the model, search, storage'], ['Public access disabled'], ['Only approved networks can reach them']),
        TABLE(
          ['Private networking stops', 'It does not stop'],
          ['Reaching the service from the internet', 'An over-privileged identity inside the network'],
          ['A leaked key being used remotely', 'Injection changing what the application does'],
          ['Casual exposure of an endpoint', 'Data leaving by an allowed route'],
        ),
        NOTE('Pair it with **egress control**: restricting where your workload may send data outbound closes the exfiltration route that injection tries to use.'),
      ],
      mc(
        'q4',
        'With private endpoints and public access disabled, which risk remains?',
        ['An over-privileged identity, or an injected instruction causing allowed actions within the network', 'Network controls bound reachability, not authorisation or behaviour.'],
        [
          ['A leaked key being used from the public internet', 'That route is closed.'],
          ['Casual internet exposure of the endpoint', 'That is closed.'],
          ['Nothing: the system is now secure', 'Authorisation and behaviour risks remain.'],
        ],
      ),
    ),
    piece(
      'Multi-tenancy: the hardest case',
      [
        P('If your application serves several customers, **tenant isolation** becomes the central security property, and it must hold in every layer. The common failure is a system that is careful in the application and careless in one supporting store.'),
        TABLE(
          ['Layer', 'How isolation is enforced'],
          ['Application', 'Tenant resolved from the authenticated session, never from input'],
          ['Retrieval', 'A mandatory tenant filter, applied centrally'],
          ['Caching', 'Cache keys include the tenant'],
          ['Traces and logs', 'Tenant-tagged, with access restricted'],
          ['Evaluation datasets', 'Tenant data not mixed without a basis'],
          ['Fine-tuning', 'Never train one model on several tenants\' data'],
        ),
        NOTE('The cache is the classic miss. A cache keyed only on the question text will happily serve tenant A\'s answer to tenant B.'),
      ],
      mc(
        'q5',
        'A response cache is keyed on the question text alone. What is the bug?',
        ['Tenant A\'s cached answer can be served to tenant B, so the key must include the tenant and anything else that affects authorisation', 'Cache keys must carry the full context that determined the answer.'],
        [
          ['The cache will be too small', 'Size is not the issue.'],
          ['Caching is incompatible with multi-tenancy', 'It is compatible, with correct keys.'],
          ['Nothing: identical questions have identical answers', 'Not when the answer depends on who asked.'],
        ],
      ),
      { goDeeper: [GOV] },
    ),
    piece(
      'Audit: who did what',
      [
        P('Finally, the control that makes everything else verifiable. Enable **audit logging** on every component, route it to a store that the audited parties cannot alter, and keep it long enough to investigate. For AI systems add the specific events that general infrastructure logs will not capture.'),
        TABLE(
          ['Log', 'Why it matters'],
          ['Who called which model deployment', 'Attribution and cost'],
          ['Which documents were retrieved for whom', 'Proving access control worked'],
          ['Which tools ran, with what arguments', 'Investigating an agent incident'],
          ['Configuration changes: deployments, roles, networking', 'Explaining a behaviour change'],
          ['Access to stored prompts and traces', 'Prompts are personal data'],
          ['Filter and guardrail interventions', 'Explaining a block to a user'],
        ),
      ],
      mc(
        'q6',
        'Which log is most specific to AI systems and most often missing?',
        ['Which documents were retrieved for which user, which is how you prove access filtering worked', 'General infrastructure logging does not capture retrieval decisions.'],
        [
          ['Virtual machine CPU usage', 'Standard infrastructure metric.'],
          ['HTTP status codes', 'Standard web logging.'],
          ['Disk space', 'Standard infrastructure metric.'],
        ],
      ),
      { goDeeper: [SECURITY] },
    ),
  ],
  summary: [
    'Every component raises three questions: who is calling (workload identity), what may they do (least-privilege roles) and from where (private networking).',
    'Aim for no credential in the application, with a separate role assignment per hop, and keep remaining secrets in a managed store, referenced, rotated and scanned for in CI.',
    'Private endpoints with public access disabled close remote reachability, and must be paired with egress control; they do not address authorisation or injection.',
    'For multi-tenancy, enforce isolation in the application, retrieval, caches, logs, evaluation and training, and audit who called which model and which documents were retrieved for whom.',
  ],
  goDeeper: [BASELINE, SECURITY, GOV],
})
