import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const BASIC = { label: 'microsoft-foundry-basic (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/microsoft-foundry-basic' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'fd-model-catalog',
  title: 'The model catalog and deployments',
  module: 'cloud',
  topic: 'foundry',
  minutes: 7,
  pieces: [
    piece(
      'A catalogue, not a single model',
      [
        P('The platform offers a **catalogue** of models from several providers: frontier chat models, smaller and cheaper models, open-weight models, embedding models, and specialised ones for vision, speech or reranking. The catalogue exists so the choice is yours rather than the platform\'s, and so the choice can be revisited without changing integration.'),
        TABLE(
          ['Kind of model', 'Typical use in this course\'s terms'],
          ['Frontier chat models', 'Hard reasoning, awkward judgement, orchestrators'],
          ['Small and mid chat models', 'Routing, classification, extraction, workers'],
          ['Open-weight models', 'Self-managed deployment, cost control, customisation'],
          ['Embedding models', 'RAG indexing and retrieval'],
          ['Reranking models', 'The second stage of retrieval'],
          ['Vision, speech and multimodal', 'Document parsing, images, audio'],
        ),
        NOTE('Which models exist, where, and at what price changes constantly. Build the habit of checking the catalogue and the price list rather than remembering a model name from a course.'),
      ],
      mc(
        'q1',
        'What is the point of a multi-provider catalogue on one platform?',
        ['The model choice is yours and can be revisited without changing your integration', 'One integration, many options, re-evaluated as the field moves.'],
        [
          ['All the models behave the same, so choice does not matter', 'They differ in quality, cost and capability.'],
          ['It removes the need for evaluation', 'Choice makes evaluation more important, not less.'],
          ['Only the newest model is usable', 'Older and smaller models are often the right choice.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Two ways a model can be served',
      [
        P('A catalogue entry is served in one of two ways, and the difference drives cost and operational work. **Serverless (pay per token)** means the platform hosts it and you pay for what you use. **Managed compute** means the model runs on virtual machines you provision in your own resource, charged by the hour, which is typically how open-weight and specialised models are served.'),
        TABLE(
          ['', 'Serverless, per token', 'Managed compute, per hour'],
          ['You provision', 'Nothing', 'Virtual machines, with a size and count'],
          ['Charged for', 'Tokens used', 'Compute time, used or idle'],
          ['Scales', 'Automatically', 'By your configuration'],
          ['Suits', 'Variable traffic, most applications', 'Open-weight models, steady high volume, special requirements'],
          ['Operational work', 'Little', 'Capacity, scaling, upgrades'],
        ),
      ],
      mc(
        'q2',
        'You want to serve an open-weight model with modest, spiky traffic. What is the cost risk of managed compute?',
        ['You pay for the virtual machines by the hour even when traffic is near zero', 'Hourly compute is poor value for spiky, low volume.'],
        [
          ['Tokens are charged twice', 'Managed compute is not charged per token.'],
          ['Open-weight models cost more per token', 'They are not billed per token on managed compute.'],
          ['There is no risk: it scales to zero automatically', 'Scaling behaviour is yours to configure, and idle capacity is billable.'],
        ],
      ),
    ),
    piece(
      'Comparing the two cost models',
      [
        P('As with reserved capacity and provisioned throughput in the earlier topics, the decision reduces to a break-even calculation at your volume. Do it with real numbers before choosing.'),
      ],
      predict(
        'q3',
        'Managed compute costs $4.20 an hour. A serverless call costs $0.0035. What does this print for the daily compute cost, and the daily call volume at which serverless becomes more expensive?',
        'hourly, per_call = 4.20, 0.0035\ndaily = hourly * 24\nprint(round(daily, 2), round(daily / per_call))',
        ['100.8 28800', 'About a hundred a day for the dedicated compute, which beats serverless only above roughly 28,800 calls a day. Below that, pay per token.'],
        [
          ['4.2 1200', 'The daily cost is 24 hours of compute.'],
          ['100.8 288', 'Divide the daily cost by the per-call price.'],
          ['100.8 100.8', 'The break-even is a call count, not a cost.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Deployments, and the name indirection',
      [
        P('Whichever serving mode you choose, your application calls a **deployment** you created and named, exactly as in the Azure OpenAI lesson. The indirection is the same feature and the same trap: you can repoint a deployment at a new model version without changing code, so you must **log the model and version actually used**.'),
        CODE('CHAT_DEPLOYMENT=chat-main        # points at a model + version you chose\nEMBED_DEPLOYMENT=embed-main\n# log model + version from every response'),
        TABLE(
          ['Benefit', 'Risk'],
          ['A model upgrade is a configuration change', 'Behaviour can change with no code change'],
          ['Staged rollout: test deployment first', 'Nobody knows which version answered'],
          ['Different environments can run different versions', 'Drift between environments goes unnoticed'],
        ),
      ],
      mc(
        'q4',
        'Why log the model and version from each response even though your code only names a deployment?',
        ['Because the deployment can be repointed at a different model or version, and without the log you cannot explain a change in behaviour or cost', 'The indirection hides exactly what you need for diagnosis.'],
        [
          ['Because the deployment name is secret', 'It is not a secret.'],
          ['Because the provider requires it', 'It is your own operational discipline.'],
          ['To let the model learn from past calls', 'Logs are for you, not the model.'],
        ],
      ),
    ),
    piece(
      'Choosing a model, properly',
      [
        P('The catalogue makes it tempting to choose by name and recency. Choose by **measurement**, on your own evaluation set, with cost and latency recorded alongside quality. The platform makes this cheap, because comparing models is a deployment and a configuration change rather than a reintegration.'),
        FLOW(['Shortlist from the catalogue'], ['Deploy each candidate'], ['Run your evaluation set against each'], ['Record quality, cost and latency'], ['Choose, and record why']),
        TABLE(
          ['Record for each candidate', 'Why'],
          ['Quality on your own tasks', 'Leaderboards are not your workload'],
          ['Cost per realistic request', 'Quality per pound is the real metric'],
          ['Latency, including time to first token', 'Users feel this'],
          ['Context window and capabilities', 'Tool use, structured output, vision'],
          ['Region availability', 'What you can actually run where you must'],
        ),
        NOTE('Write down the decision and its numbers. In six months a new model will appear, and a recorded comparison makes re-evaluating it an afternoon rather than a project.'),
      ],
      mc(
        'q5',
        'What makes model comparison cheap on a platform like this?',
        ['Deploying a second candidate and pointing a test configuration at it, with no reintegration, so your evaluation set can run against several models', 'A shared integration turns comparison into configuration.'],
        [
          ['The platform evaluates models for you against your tasks', 'It provides tooling; your evaluation set defines the tasks.'],
          ['All models share one price', 'Prices differ.'],
          ['Evaluation is unnecessary when models are listed together', 'It is the only way to choose well.'],
        ],
      ),
      { goDeeper: [BASIC] },
    ),
    piece(
      'Versions, retirement and the upgrade you will be forced into',
      [
        P('Models are **retired**. A version you depend on will eventually be deprecated with a date, and if you do nothing your deployment will be upgraded or stop working. Plan for it as a routine event rather than an incident: subscribe to the deprecation notices, keep an evaluation set ready, and rehearse the upgrade in a test environment.'),
        TABLE(
          ['Practice', 'Why'],
          ['Track deprecation dates for the versions you use', 'They arrive with notice, and the notice is easy to miss'],
          ['Keep an evaluation set that can run on demand', 'An upgrade becomes a measurement, not a hope'],
          ['Test the new version in a test deployment first', 'Behaviour and cost can both shift'],
          ['Avoid automatic version updates in production', 'An unplanned change is an unexplained change'],
          ['Keep prompts in version control with their results', 'So a regression after an upgrade can be diagnosed'],
        ),
      ],
      mc(
        'q6',
        'A model version you use in production is announced for retirement in three months. What is the right response?',
        ['Deploy the successor in a test environment, run your evaluation set, fix any regressions, and schedule the production switch before the date', 'A planned measured upgrade rather than a forced one.'],
        [
          ['Wait: the platform will upgrade it seamlessly', 'An automatic upgrade is an unmeasured behaviour change.'],
          ['Pin the old version indefinitely', 'Retirement means it will stop being available.'],
          ['Switch production immediately without testing', 'That risks an unmeasured regression for users.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
  ],
  summary: [
    'The catalogue offers models from several providers, including small, open-weight, embedding, reranking and multimodal models, so the choice is yours and revisable.',
    'Serving is either serverless per token or managed compute per hour, and the choice is a break-even calculation at your volume.',
    'Your code names a deployment, so a model or version can change without a code change: log the model and version from every response.',
    'Choose by measurement on your own evaluation set with cost and latency recorded, and treat model retirement as a routine planned upgrade.',
  ],
  goDeeper: [FOUNDRY, BASIC, ARCH],
})
