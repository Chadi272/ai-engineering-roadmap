import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const GATEWAY = { label: 'AI gateway capabilities in Azure API Management', url: 'https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'dm-cost-gateway',
  title: 'Cost control and AI gateways',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 8,
  pieces: [
    piece(
      'The problem at organisation scale',
      [
        P('Cost control inside one application is the arithmetic you have already done. The problem changes shape when an organisation has **many** applications and teams: each one holds its own credentials, consumes shared quota, reports cost differently or not at all, and implements its own retries and limits. Nobody can answer "what are we spending on AI, and on what?".'),
        TABLE(
          ['Symptom', 'Cause'],
          ['Unexplained monthly bill', 'No per-feature attribution'],
          ['One team throttles another', 'Shared quota with no allocation'],
          ['Credentials scattered across teams', 'Each application manages its own'],
          ['Inconsistent retry behaviour', 'Each team implemented its own'],
          ['No central record of usage', 'Logging is per application, if at all'],
        ),
      ],
      mc(
        'q1',
        'What changes about cost control when many teams use AI in one organisation?',
        ['Attribution, quota allocation, credential management and limit consistency become organisation-level problems, not per-application ones', 'The failure mode is organisational, not arithmetic.'],
        [
          ['Token prices rise with scale', 'Volume usually reduces unit cost.'],
          ['Models become less accurate', 'Accuracy is unaffected.'],
          ['Each team must use a different model', 'They need not.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'What an AI gateway is',
      [
        P('An **AI gateway** is a reverse proxy placed between your applications and the model endpoints, usually built on an API management product. Every call goes through it, which gives one place to enforce policy, measure usage and change routing without touching any application.'),
        FLOW(['Applications', 'many teams'], ['AI gateway', 'one policy point'], ['Model endpoints', 'several, in several regions']),
        TABLE(
          ['Capability', 'What it gives you'],
          ['Central credentials', 'Applications hold a gateway credential, not model keys'],
          ['Token-aware rate limiting', 'Quota allocated per team or per application'],
          ['Usage metering per caller', 'Attribution, chargeback and reporting'],
          ['Load balancing across endpoints', 'Spreading traffic over several deployments or regions'],
          ['Failover', 'A second endpoint when one throttles or fails'],
          ['Caching', 'Repeated prompts answered without a model call'],
          ['Consistent retry and timeout policy', 'One implementation, not twelve'],
          ['Central logging', 'One place that sees every call'],
        ),
      ],
      mc(
        'q2',
        'What is the single biggest governance benefit of routing model calls through a gateway?',
        ['Every call passes one policy and measurement point, so attribution, limits and credentials stop being per-team concerns', 'Centralisation is the point.'],
        [
          ['It makes the models faster', 'It adds a small hop.'],
          ['It improves answer quality', 'Quality is unaffected.'],
          ['It removes the need for application-level limits', 'Per-run limits still belong in the application.'],
        ],
      ),
      { goDeeper: [GATEWAY] },
    ),
    piece(
      'Token-aware limits, not request limits',
      [
        P('An ordinary API gateway limits **requests**. For models that is the wrong unit, because one request can be a thousand tokens or a hundred thousand. A gateway built for AI traffic limits **tokens per minute** per caller, which is the unit that matches both the cost and the upstream quota.'),
      ],
      predict(
        'q3',
        'A request limit of 60 a minute is applied. Team A averages 1,500 tokens a request and team B 40,000. What does this print for the tokens per minute each could consume?',
        'limit = 60\nprint(limit * 1_500, limit * 40_000)',
        ['90000 2400000', 'The same request limit allows team B to consume more than twenty-six times the tokens. A request limit does not bound cost or quota in any useful way.'],
        [
          ['90000 90000', 'The token sizes differ greatly between the teams.'],
          ['60 60', 'Those are the request limits.'],
          ['1500 40000', 'Those are the per-request sizes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Load balancing and failover',
      [
        P('With several deployments (across regions, or several resources), a gateway can **spread** traffic and **fail over** when one returns a 429 or an error. That turns capacity into a pool rather than a per-resource ceiling, and it is one of the main practical reasons to adopt a gateway.'),
        FLOW(['A request arrives'], ['Pick an endpoint, by weight or priority'], ['429 or error?'], ['Retry on the next endpoint'], ['Report which endpoint served it']),
        TABLE(
          ['Pattern', 'Use'],
          ['Weighted round robin', 'Spread steady load across equivalent deployments'],
          ['Priority with failover', 'Prefer a reserved-capacity deployment, overflow to pay-as-you-go'],
          ['Region failover', 'Resilience to a regional incident, within residency rules'],
          ['Model failover', 'Fall back to another model when one is unavailable'],
        ),
        NOTE('Model failover needs care: a fallback model may behave differently, so evaluate the fallback path as well, and record which model answered.'),
      ],
      mc(
        'q4',
        'Why must a model failover path be evaluated, not just configured?',
        ['The fallback model may behave differently, so quality under failover must be measured and the model that answered must be recorded', 'An untested fallback is an unmeasured product.'],
        [
          ['Failover changes the token price only', 'Behaviour can change too.'],
          ['Fallback models are always worse', 'They may be different rather than worse.'],
          ['Evaluation is unnecessary if the primary is evaluated', 'The fallback serves real users.'],
        ],
      ),
    ),
    piece(
      'Caching, where traffic is skewed',
      [
        P('A gateway can cache responses, and whether that pays depends entirely on how **repetitive** your traffic is. Support and FAQ products are usually heavily skewed, with a small number of questions accounting for a large share of volume. Two cautions: the cache key must include everything that affects the answer (**tenant, user permissions, retrieved context version**), and cached answers must expire when the underlying documents change.'),
        CODE('# a cache key must carry everything that determined the answer\nkey = hash(question_normalised, tenant_id, permission_groups, index_version, prompt_version)'),
      ],
      predict(
        'q5',
        'Of 120,000 daily requests, 28% are repeats the cache can serve, at $0.014 each. What does this print for the daily and annual saving?',
        'requests, rate, cost = 120_000, 0.28, 0.014\ndaily = requests * rate * cost\nprint(round(daily, 2), round(daily * 365, 2))',
        ['470.4 171696.0', 'Over four hundred a day and more than $170,000 a year, from a cache. It is usually the cheapest large saving available, and the one most often skipped.'],
        [
          ['1680.0 613200.0', 'That is all requests, not the 28% that repeat.'],
          ['470.4 14112.0', 'The annual figure multiplies by 365, not 30.'],
          ['33.6 12264.0', 'Twenty-eight percent of 120,000 is 33,600 requests.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What a gateway does not solve',
      [
        P('Be clear about the boundary, because a gateway is sometimes sold as a complete answer. It sits at the **transport** layer: it sees calls, not meaning. It cannot know whether an answer was good, whether a retrieval filter was applied, or whether a run is looping pointlessly within its token allowance.'),
        TABLE(
          ['A gateway handles', 'The application still handles'],
          ['Per-caller token limits and quotas', 'Per-run step, cost and time limits'],
          ['Credentials and routing', 'Prompt and model version choices'],
          ['Usage metering and central logs', 'Traces of retrieval and tool decisions'],
          ['Caching by key', 'Deciding what is safe to cache'],
          ['Failover between endpoints', 'Evaluating the fallback path'],
          ['Request-level policy', 'Whether the answer was correct or grounded'],
        ),
        NOTE('A gateway bounds the **spend**. It does not bound the **harm**, which is still the architecture work from the agents and security lessons.'),
      ],
      mc(
        'q6',
        'An agent loops thirty times within its token allowance and produces nothing. Would a gateway stop it?',
        ['No: each call is within the allowance, so per-run step and no-progress limits must be enforced in the application', 'A gateway sees calls, not runs.'],
        [
          ['Yes: gateways detect loops automatically', 'It has no concept of your run.'],
          ['Yes, if caching is enabled', 'Caching does not detect pointless progress.'],
          ['Yes, because it limits requests per minute', 'The run would simply take longer.'],
        ],
      ),
    ),
    piece(
      'When it is worth it',
      [
        P('A gateway adds a hop, a component to operate and a potential single point of failure. Adopt it when the **organisational** problems it solves are real, not before.'),
        TABLE(
          ['Situation', 'Gateway?'],
          ['One application, one team, one deployment', 'No: application-level controls suffice'],
          ['Several teams sharing quota, with no attribution', 'Yes: attribution and allocation'],
          ['Several deployments or regions to pool', 'Yes: load balancing and failover'],
          ['Credentials spreading across teams', 'Yes: centralise them'],
          ['Repetitive traffic with cache potential', 'Often yes'],
          ['A strict latency budget with no scale problem', 'Weigh the extra hop carefully'],
        ),
      ],
      mc(
        'q7',
        'A single team runs one application against one deployment. Should they add a gateway?',
        ['Probably not: the organisational problems a gateway solves do not exist yet, and application-level controls are sufficient', 'Adopt it for a problem you actually have.'],
        [
          ['Yes, because it is best practice', 'Best practice depends on the problem.'],
          ['Yes, for the caching alone', 'Caching can be done in the application if it helps.'],
          ['No, gateways are never useful', 'They are very useful at organisational scale.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
  ],
  summary: [
    'At organisation scale, cost control becomes attribution, quota allocation, credential management and limit consistency across many teams.',
    'An AI gateway puts one policy and measurement point in front of the model endpoints, giving central credentials, token-aware limits, metering, load balancing, failover, caching and consistent retries.',
    'Limit tokens rather than requests, evaluate any failover path, and make cache keys include tenant, permissions and index and prompt versions.',
    'A gateway bounds spend, not harm: per-run limits, retrieval filtering and quality remain the application\'s job. Adopt one when the organisational problems are real.',
  ],
  goDeeper: [GATEWAY, FOUNDRY, ARCH],
})
