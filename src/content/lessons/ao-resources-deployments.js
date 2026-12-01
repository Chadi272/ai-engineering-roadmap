import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'ao-resources-deployments',
  title: 'Resources, deployments and endpoints',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 7,
  pieces: [
    piece(
      'Why the cloud version is different',
      [
        P('Calling a model through a cloud platform is not quite the same as calling a vendor API directly. On a platform such as Azure you first **create a resource** in your own subscription, then **deploy a model** into it, and then call **your** endpoint. That extra layer is the point: it puts the model inside your subscription, region, network, identity system and billing.'),
        TABLE(
          ['Direct vendor API', 'Cloud platform'],
          ['One global endpoint', 'An endpoint in your subscription and region'],
          ['An API key from the vendor', 'Keys or your organisation\'s identity system'],
          ['The vendor\'s terms and billing', 'Your existing enterprise agreement and billing'],
          ['Little network control', 'Private networking, firewalls, policy'],
          ['Model names are global', 'You name your own deployments'],
        ),
        NOTE('Names in this area change: what was Azure OpenAI Service sits within what is now called **Microsoft Foundry** (previously Azure AI Foundry). The concepts below are stable; check current documentation for the exact portal names and API versions.'),
      ],
      mc(
        'q1',
        'Why does a cloud platform put a resource layer between you and the model?',
        ['So the model sits inside your own subscription, region, network, identity and billing arrangements', 'That control is the reason enterprises use a platform rather than a direct API.'],
        [
          ['To make the model more accurate', 'The model is the same.'],
          ['To hide the model from the vendor', 'The vendor still provides the model.'],
          ['Because direct APIs do not exist', 'They do: the platform adds control.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Resource, deployment, endpoint',
      [
        P('Three words that people mix up constantly, and the whole topic becomes clear once they are separated.'),
        TABLE(
          ['Thing', 'What it is', 'You choose'],
          ['Resource', 'The Azure object that holds your model capability', 'Its name, region, subscription and network settings'],
          ['Deployment', 'A specific model made available inside that resource', 'A deployment name, the model, its version, and the capacity'],
          ['Endpoint', 'The URL your code calls', 'Nothing: it follows from the resource'],
        ),
        FLOW(['Subscription'], ['Resource', 'region, network, identity'], ['Deployment', 'model + version + capacity'], ['Endpoint + deployment name', 'what your code uses']),
        P('The crucial consequence: your code refers to the **deployment name you invented**, not to the model\'s public name. Two teams can deploy the same model under different names, and one team can point the same deployment name at a different model version.'),
      ],
      mc(
        'q2',
        'Your code refers to "chat-main". What is that?',
        ['A deployment name you chose, which points at a specific model and version inside your resource', 'The indirection is what lets you change the underlying model without changing code.'],
        [
          ['The public name of the model', 'That is what the deployment points at, not what your code names.'],
          ['The region of the resource', 'The region is a property of the resource.'],
          ['The API key', 'Keys are credentials, not names.'],
        ],
      ),
    ),
    piece(
      'The indirection is the feature',
      [
        P('Because the deployment name is yours, you can **swap the model behind it**. That makes a model upgrade a configuration change rather than a code change, and it makes a staged rollout possible: point a test deployment at the new version, evaluate it, then move production.'),
        CODE('# code never mentions a model version\nDEPLOYMENT = os.environ["CHAT_DEPLOYMENT"]      # e.g. "chat-main"\n\n# dev points at the new version, prod at the proven one\n# CHAT_DEPLOYMENT=chat-next   (dev)\n# CHAT_DEPLOYMENT=chat-main   (prod)'),
        NOTE('This is also a trap: because the deployment name hides the version, **log the model and version actually used**, or you will not be able to explain a change in behaviour after someone updates a deployment.'),
      ],
      mc(
        'q3',
        'Behaviour changed overnight with no code deployment. What should you check first?',
        ['Whether the deployment was pointed at a new model version, which your logs should record', 'The indirection means the model can change without any code change.'],
        [
          ['Whether the prompt file was deleted', 'That would cause errors, not a behaviour shift.'],
          ['Whether the region changed', 'Regions do not change by themselves.'],
          ['Whether the API key expired', 'An expired key causes failures, not different answers.'],
        ],
      ),
    ),
    piece(
      'Regions, capacity and quota',
      [
        P('Two things about regions that shape real designs. First, **not every model is available in every region**, and capacity differs, so your region choice can constrain your model choice. Second, **quota is granted per region and per model**, so the capacity you have in one region does not help you in another.'),
        TABLE(
          ['Decision', 'Driven by'],
          ['Which region', 'Data residency rules, latency to your users, model availability, capacity'],
          ['How much capacity', 'Your expected tokens per minute, with headroom'],
          ['One resource or several', 'Separation of environments, quota isolation, blast radius'],
        ),
        P('A common enterprise pattern: a **separate resource per environment** (development, test, production), so a load test cannot consume production quota and a misconfiguration cannot reach production data.'),
      ],
      mc(
        'q4',
        'Why do many organisations create a separate resource per environment rather than sharing one?',
        ['Quota, access and network settings are then isolated, so a test cannot consume production capacity or reach production data', 'Separation limits the blast radius of mistakes.'],
        [
          ['It is cheaper to have more resources', 'Cost follows usage, not the number of resources.'],
          ['Models are only available in multiple resources', 'Availability is per region, not per resource count.'],
          ['To get a faster endpoint', 'Latency is not improved by splitting resources.'],
        ],
      ),
    ),
    piece(
      'Planning capacity in tokens per minute',
      [
        P('Capacity is expressed in **tokens per minute** (and a related requests-per-minute limit). To plan it, you need your traffic in tokens, not in requests: average input plus output tokens per call, times calls per minute, plus headroom for peaks.'),
      ],
      predict(
        'q5',
        'Each call uses 1,800 input and 400 output tokens, and you expect 90 calls a minute at peak. What does this print for the tokens per minute needed, and with 30% headroom?',
        'per_call = 1800 + 400\ncalls = 90\ntpm = per_call * calls\nprint(tpm, round(tpm * 1.3))',
        ['198000 257400', 'About 198,000 tokens a minute at peak, and you would request around 257,000 to leave headroom. Planning in requests alone would have hidden this entirely.'],
        [
          ['90 117', 'Those are call counts, not tokens.'],
          ['198000 198000', 'Headroom means asking for more than the expected peak.'],
          ['2200 2860', 'That is one call, not a minute of traffic.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to put in configuration',
      [
        P('Finally, the practical shape of a well-configured application. Everything that can differ between environments belongs in **configuration**, not in code, and the model identity belongs in your **logs**.'),
        CODE('AZURE_OPENAI_ENDPOINT=https://my-resource.<domain>/\nCHAT_DEPLOYMENT=chat-main\nEMBEDDING_DEPLOYMENT=embed-main\nAPI_VERSION=<pinned api version>'),
        TABLE(
          ['In configuration', 'In code'],
          ['Endpoint, deployment names, API version', 'The prompts and the logic'],
          ['Region-specific settings', 'Retry and limit policy'],
          ['Credentials, via identity or a secret store', 'Nothing secret, ever'],
        ),
        NOTE('Pin the **API version**. Platform APIs evolve, and an unpinned version means your request shape can change underneath you.'),
      ],
      mc(
        'q6',
        'Why pin the API version rather than always using the latest?',
        ['Request and response shapes evolve, so pinning means an upgrade is a deliberate, testable change rather than something that happens to you', 'Pinning turns a surprise into a decision.'],
        [
          ['Older versions are faster', 'Speed is not the reason.'],
          ['The latest version costs more', 'Pricing is not set by API version.'],
          ['Pinning is required for keys to work', 'It is not a credential matter.'],
        ],
      ),
      { goDeeper: [DEMO, ARCH] },
    ),
  ],
  summary: [
    'On a cloud platform you create a resource, deploy a model into it, and call your own endpoint, which brings the model inside your subscription, region, network, identity and billing.',
    'Resource, deployment and endpoint are distinct: your code uses a deployment name you invented, which points at a model and version.',
    'That indirection makes model upgrades a configuration change, so log the model and version actually used.',
    'Model availability and quota are per region and per model, planned in tokens per minute with headroom, and separate resources per environment isolate quota and access.',
  ],
  goDeeper: [FOUNDRY, DEMO, ARCH],
})
