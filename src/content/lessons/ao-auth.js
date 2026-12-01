import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }

export default lesson({
  id: 'ao-auth',
  title: 'API keys versus managed identity',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 7,
  pieces: [
    piece(
      'Two ways to prove who is calling',
      [
        P('A cloud model endpoint will accept two kinds of credential, and the difference matters more than it first appears. An **API key** is a long-lived shared secret: anyone holding it is you. **Managed identity** means the platform gives your running application an identity of its own and issues **short-lived tokens** for it, with **no secret for you to store**.'),
        TABLE(
          ['', 'API key', 'Managed identity'],
          ['What it is', 'A long-lived shared secret', 'A platform-issued identity with short-lived tokens'],
          ['Stored where', 'Somewhere you must protect', 'Nowhere: there is nothing to store'],
          ['If leaked', 'Full access until someone rotates it', 'Nothing to leak'],
          ['Who called?', 'Unknown: everyone shares the key', 'The specific application identity'],
          ['Permissions', 'All or nothing', 'Role-based, and can be narrowed'],
          ['Rotation', 'A manual, risky chore', 'Automatic'],
        ),
        NOTE('The short version: a key is a password that your code has to keep. An identity is a badge the platform holds for you.'),
      ],
      mc(
        'q1',
        'What is the central advantage of managed identity over an API key?',
        ['There is no secret to store, leak or rotate, and calls are attributable to a specific application identity with role-based permissions', 'Removing the secret removes a whole class of incident.'],
        [
          ['It makes calls faster', 'Token acquisition adds a small amount of work, not less.'],
          ['It removes the need for permissions', 'Permissions become more precise, not unnecessary.'],
          ['It works without a network', 'A network is still required.'],
        ],
      ),
      { goDeeper: [SECURITY] },
    ),
    piece(
      'How the code differs',
      [
        P('Less than people expect. You exchange a key for a **token provider**, which the SDK calls whenever it needs a fresh token. A credential helper tries several sources in order, so the same code works on a developer laptop (using their signed-in account) and in production (using the managed identity).'),
        CODE('from azure.identity import DefaultAzureCredential, get_bearer_token_provider\n\ntoken_provider = get_bearer_token_provider(\n    DefaultAzureCredential(), "<the resource scope>")\n\nclient = AzureOpenAI(\n    azure_endpoint=ENDPOINT,\n    api_version=API_VERSION,\n    azure_ad_token_provider=token_provider,   # instead of api_key\n)'),
        P('That "works the same locally and in production" property is the reason to adopt it early: there is no separate code path, and no temptation to use a key "just for local development".'),
      ],
      mc(
        'q2',
        'Why is a credential helper that tries several sources useful?',
        ['The same code authenticates with a developer\'s signed-in account locally and with the managed identity in production, so there is no separate code path or local-only key', 'One path means fewer ways to leak a secret.'],
        [
          ['It tries several keys until one works', 'It resolves identities, not keys.'],
          ['It caches the password in a file', 'It stores no password.'],
          ['It bypasses permissions during development', 'The developer\'s own permissions apply.'],
        ],
      ),
    ),
    piece(
      'Roles: who may do what',
      [
        P('With identity comes **role-based access control**, which is the real prize. Rather than one key granting everything, you grant specific **roles** to specific identities: this application may call the model, that person may also change deployments, the data team may read logs and nothing else.'),
        TABLE(
          ['Identity', 'Should be able to', 'Should not'],
          ['The production application', 'Call its own deployments', 'Create or change deployments'],
          ['A developer', 'Call development deployments', 'Touch production'],
          ['A deployment pipeline', 'Create and update deployments', 'Read application data'],
          ['An auditor', 'Read configuration and logs', 'Call the model or change anything'],
        ),
        P('The principle is the one from the agent lessons, applied to infrastructure: **grant the least privilege that does the job**, and grant it to an identity rather than to a secret.'),
      ],
      mc(
        'q3',
        'Your production application needs to call a model deployment. What roles should its identity hold?',
        ['Only the role that permits calling the deployment, and nothing that permits changing resources or deployments', 'Least privilege: it does not need to manage what it uses.'],
        [
          ['Owner on the subscription, for reliability', 'That grants everything, including deleting the resource.'],
          ['Contributor, so it can fix itself if broken', 'Self-repair is a pipeline concern, not an application privilege.'],
          ['No roles: keys instead', 'Then you are back to a shared secret with no attribution.'],
        ],
      ),
    ),
    piece(
      'When a key is still used',
      [
        P('Keys have not disappeared. They are the pragmatic choice for a quick prototype, for a script on a machine with no managed identity, or for a third-party tool that cannot do token-based authentication. If you must use one, treat it like any other production secret.'),
        TABLE(
          ['If you use a key', 'Then'],
          ['Store it in a secret store', 'Never in source, configuration files in the repository, or a container image'],
          ['Inject it at run time', 'From the secret store or the platform\'s configuration'],
          ['Rotate it on a schedule', 'And immediately on any suspicion'],
          ['Use two keys where offered', 'So rotation does not require downtime'],
          ['Restrict the network', 'So a leaked key is only usable from your network'],
          ['Monitor usage', 'So unexpected use is visible'],
        ),
        NOTE('That last two matter most: a key restricted to a private network, with alerting on unusual use, is much less dangerous than one that works from anywhere.'),
      ],
      mc(
        'q4',
        'Why do platforms offer two keys per resource?',
        ['So you can rotate without downtime: switch traffic to the second key, regenerate the first, then switch back', 'Two keys turn rotation into a safe, routine operation.'],
        [
          ['So two teams can each have their own', 'Both keys grant identical access, so that gives no separation.'],
          ['So one can be used for reading and one for writing', 'They are not scoped differently.'],
          ['To double the rate limit', 'Quota is per resource, not per key.'],
        ],
      ),
    ),
    piece(
      'The cost of a leaked key',
      [
        P('It is worth seeing the number. A leaked key is not merely a security embarrassment: it is an open tap on a metered service, and the bill arrives before anyone notices.'),
      ],
      predict(
        'q5',
        'A leaked key is used to run 300,000 calls a day at 2,000 tokens each, at $3 per million tokens, for 5 days before detection. What does this print for the total cost?',
        'calls, tokens, price, days = 300_000, 2_000, 3, 5\nprint(round(calls * tokens / 1_000_000 * price * days, 2))',
        ['9000.0', 'Nine thousand dollars in five days, from one key in a repository. The direct cost usually outweighs the incident response, and both are avoided by having no key at all.'],
        [
          ['1800.0', 'That is one day.'],
          ['90000.0', 'That is ten times too much.'],
          ['1.8', 'The volumes multiply: 300,000 calls at 2,000 tokens is 600 million tokens a day.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to do in practice',
      [
        P('A clear policy, which costs nothing to adopt at the start of a project and is painful to retrofit later:'),
        FLOW(['Managed identity in every deployed environment'], ['Developer identity locally'], ['Keys only where identity is impossible'], ['Keys in a secret store, rotated, network-restricted'], ['Scan the repository for secrets in CI']),
        TABLE(
          ['Practice', 'Why'],
          ['Managed identity by default', 'No secret to leak, and real attribution'],
          ['A secret scanner in the pipeline', 'Catches the mistake before it is permanent'],
          ['Alert on calls from unexpected networks', 'Detects a leak that has already happened'],
          ['Treat any exposed key as compromised', 'Removing the commit does not remove the history'],
        ),
      ],
      mc(
        'q6',
        'A key was committed to a private repository and the commit was reverted within minutes. What should happen?',
        ['Treat the key as compromised and rotate it, because it remains in the history and in any clone or fork', 'Reverting does not unpublish a secret.'],
        [
          ['Nothing: the revert removed it', 'The value persists in the history.'],
          ['Make the repository private', 'It already was, and the key is still in the history.'],
          ['Rename the key in the code', 'The value, not the variable name, is what leaked.'],
        ],
      ),
      { goDeeper: [FOUNDRY, GOV] },
    ),
  ],
  summary: [
    'An API key is a long-lived shared secret; managed identity gives your application a platform-issued identity with short-lived tokens and nothing to store.',
    'The code change is small: a token provider instead of a key, with a credential helper so local and production use the same path.',
    'Identity brings role-based access, so grant the least privilege to specific identities rather than everything to a secret.',
    'If you must use a key, keep it in a secret store, rotate it using the second key, restrict the network and monitor usage. A committed key is permanently compromised.',
  ],
  goDeeper: [SECURITY, FOUNDRY, GOV],
})
