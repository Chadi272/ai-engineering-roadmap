import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const BEDROCK = { label: 'Amazon Bedrock documentation', url: 'https://docs.aws.amazon.com/bedrock/' }
const SAMPLES = { label: 'amazon-bedrock-samples (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/amazon-bedrock-samples' }

export default lesson({
  id: 'br-models',
  title: 'Foundation models on Bedrock',
  module: 'cloud',
  topic: 'bedrock',
  minutes: 7,
  pieces: [
    piece(
      'One service, many model providers',
      [
        P('**Amazon Bedrock** is AWS\'s managed service for foundation models. Its distinguishing feature is that it offers models from **several providers** through one API, inside your AWS account, with AWS identity, networking, logging and billing. You are not choosing a provider and then an API: you are choosing a service and then a model.'),
        TABLE(
          ['What Bedrock gives you', 'Why it matters'],
          ['Models from several providers behind one API', 'You can change model without changing integration'],
          ['Serverless access', 'No infrastructure to run or scale'],
          ['AWS identity (IAM) and networking', 'It fits the account and controls you already have'],
          ['Managed features: knowledge bases, agents, guardrails', 'Common patterns without building them'],
          ['Usage in your AWS bill', 'One billing and governance path'],
        ),
        NOTE('Model names, versions and regional availability change constantly. This topic teaches the **shape** of the service; check the current documentation for which models exist where.'),
      ],
      mc(
        'q1',
        'What most distinguishes Bedrock from calling a single vendor\'s API?',
        ['It offers models from several providers behind one API, inside your AWS account with AWS identity, networking and billing', 'One integration, many model choices, under your existing controls.'],
        [
          ['It trains models for you from scratch', 'It serves and can customise existing foundation models.'],
          ['It is the only way to use foundation models on AWS', 'There are other routes, including self-hosting.'],
          ['It guarantees the lowest price', 'Price depends on the model and the usage pattern.'],
        ],
      ),
      { goDeeper: [BEDROCK] },
    ),
    piece(
      'Access is granted, not assumed',
      [
        P('A detail that surprises people on their first attempt: **having a Bedrock-enabled account does not mean you can call every model**. Access to specific models must be **enabled** for your account and region, and some require accepting provider terms. A call to a model you have not enabled fails with an access error that looks like a permissions bug.'),
        FLOW(['Account in a supported region'], ['Enable access to the specific models'], ['IAM permissions for your identity'], ['Then you can invoke']),
        TABLE(
          ['Error cause', 'What it looks like'],
          ['Model access not enabled', 'An access denied error naming the model'],
          ['IAM policy missing the action', 'An access denied error naming the action'],
          ['Model not available in the region', 'A validation or not-found error'],
          ['Wrong model identifier', 'A validation error'],
        ),
      ],
      mc(
        'q2',
        'Your first Bedrock call fails with an access error, though your IAM user is an administrator. What is the likely cause?',
        ['Access to that specific model has not been enabled for the account and region', 'Model access is a separate step from IAM permissions.'],
        [
          ['Bedrock requires a key rather than IAM', 'It uses IAM, not API keys.'],
          ['The model must be deployed first, as on other platforms', 'Bedrock models are serverless: there is no deployment step for on-demand use.'],
          ['Administrators are blocked from invoking models', 'They are not.'],
        ],
      ),
    ),
    piece(
      'Regions and cross-region inference',
      [
        P('As with any cloud service, **region matters**: for data residency, latency, which models are available, and capacity. Bedrock also offers **cross-region inference** through an inference profile, which routes a request to another region when the home region is busy. It improves throughput and resilience, and it means a request may be **processed in another region**, which is a data-residency decision, not merely a performance one.'),
        TABLE(
          ['Decision', 'Consider'],
          ['Home region', 'Residency rules, latency to users, model availability'],
          ['Cross-region inference', 'Better throughput and resilience, and processing elsewhere'],
          ['Multi-region design', 'Resilience to a regional incident, at the cost of complexity'],
        ),
        NOTE('If your organisation has a strict data-residency requirement, read carefully which regions an inference profile may route to, and get the decision approved rather than enabling it by default.'),
      ],
      mc(
        'q3',
        'Why is enabling cross-region inference not purely a performance decision?',
        ['Requests may be processed in another region, which is a data-residency question requiring approval in regulated environments', 'Where data is processed is a compliance matter.'],
        [
          ['It changes the model\'s behaviour', 'The model is the same.'],
          ['It requires a different API', 'The API is the same.'],
          ['It disables logging', 'Logging is unaffected.'],
        ],
      ),
    ),
    piece(
      'Choosing a model: the same questions as anywhere',
      [
        P('The choice criteria are the ones from the earlier modules, now with a second axis: several providers with different strengths, prices and licence terms available side by side.'),
        TABLE(
          ['Criterion', 'Question'],
          ['Quality on your task', 'Measured on your own evaluation set, not on a leaderboard'],
          ['Cost per request', 'Input and output prices, at your token sizes'],
          ['Latency', 'Including time to first token if you stream'],
          ['Context window', 'Enough for your prompts and retrieved context'],
          ['Capabilities', 'Tool use, structured output, vision, long context'],
          ['Region availability', 'Where you are allowed and able to run'],
          ['Terms and provenance', 'Licence conditions, and what may be done with your data'],
        ),
        P('Because the API is shared, running the **same evaluation set against several models** is unusually cheap here. That is the feature to exploit: choose by measurement rather than by reputation.'),
      ],
      mc(
        'q4',
        'What advantage does a multi-provider service give you when choosing a model?',
        ['You can run the same evaluation set against several models through one integration and choose by measurement', 'A shared API makes comparison cheap.'],
        [
          ['The models all behave identically', 'They differ, which is why you compare.'],
          ['You never need an evaluation set', 'You need one more than ever, to exploit the choice.'],
          ['Prices are identical across providers', 'They vary considerably.'],
        ],
      ),
      { goDeeper: [SAMPLES] },
    ),
    piece(
      'Comparing cost across models',
      [
        P('Model prices differ per provider and per size, and the difference compounds with volume. The arithmetic is the same as in the previous topic: compute a realistic request, then multiply.'),
      ],
      predict(
        'q5',
        'Model A costs $3 per million input and $15 per million output; model B costs $0.80 and $4. A request uses 4,000 input and 600 output tokens. What does this print for the two per-request costs?',
        'in_tok, out_tok = 4000, 600\na = in_tok * 3 / 1e6 + out_tok * 15 / 1e6\nb = in_tok * 0.8 / 1e6 + out_tok * 4 / 1e6\nprint(round(a, 5), round(b, 5))',
        ['0.021 0.0056', 'Model B costs about a quarter as much per request. If it is good enough on your evaluation set for most traffic, that is a 73% saving on those requests.'],
        [
          ['0.0056 0.021', 'The values are reversed: model A has the higher prices.'],
          ['0.012 0.0032', 'Remember to include the output tokens at the higher rate.'],
          ['0.021 0.021', 'The two price lists differ.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'On-demand or provisioned',
      [
        P('As with other platforms, there are two capacity models. **On-demand** charges per token with shared capacity, and **provisioned throughput** reserves dedicated capacity for a committed period. The trade is the familiar one: predictability and consistent latency against paying for idle capacity. Provisioned capacity is also required for some customised models.'),
        TABLE(
          ['', 'On-demand', 'Provisioned throughput'],
          ['Charged', 'Per token', 'Per unit of capacity, for a commitment period'],
          ['Suits', 'Variable or modest traffic, and experimentation', 'Steady high volume, and some custom models'],
          ['Latency', 'Shared, more variable', 'More predictable'],
          ['Risk', 'Throttling at peaks', 'Paying for unused capacity'],
        ),
      ],
      mc(
        'q6',
        'You are prototyping and your traffic is a few thousand requests a day, very spiky. Which capacity model?',
        ['On-demand, paying per token, because a commitment would mostly sit idle', 'Spiky, modest traffic is what on-demand is for.'],
        [
          ['Provisioned throughput, for predictable latency', 'You would pay for dedicated capacity you rarely use.'],
          ['Both at once, for safety', 'Unnecessary cost during a prototype.'],
          ['Neither: self-host the model', 'Far more operational work than a prototype needs.'],
        ],
      ),
    ),
  ],
  summary: [
    'Bedrock serves foundation models from several providers through one API inside your AWS account, with IAM, networking, logging and billing.',
    'Access to each model must be enabled for the account and region, which is a separate step from IAM permissions and a common first-call failure.',
    'Region choice affects residency, latency, availability and capacity, and cross-region inference means processing may happen elsewhere.',
    'Choose models by measurement on your own evaluation set, compare real per-request costs, and pick on-demand for variable traffic or provisioned throughput for steady high volume.',
  ],
  goDeeper: [BEDROCK, SAMPLES],
})
