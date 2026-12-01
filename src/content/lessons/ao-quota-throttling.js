import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const GATEWAY = { label: 'AI gateway capabilities in Azure API Management', url: 'https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'ao-quota-throttling',
  title: 'Quotas, throttling and retries',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 7,
  pieces: [
    piece(
      'Capacity is finite and shared',
      [
        P('A hosted model is a shared, metered service, so your access to it is **bounded by quota**. Quota is granted per **region, model and resource**, and it is expressed in **tokens per minute** with an associated requests-per-minute limit. Exceed it and you are **throttled**: requests are rejected with a 429 "too many requests" response.'),
        TABLE(
          ['Term', 'Meaning'],
          ['Quota', 'The capacity your resource is allowed, per model and region'],
          ['TPM', 'Tokens per minute, the main unit of capacity'],
          ['RPM', 'Requests per minute, a related limit'],
          ['Throttling (429)', 'The service rejecting a request because you are over the limit'],
          ['Retry-After', 'A header telling you how long to wait'],
        ),
        NOTE('Throttling is **normal operation**, not a failure. Any production integration must handle 429 responses gracefully, because at some point you will hit the limit.'),
      ],
      mc(
        'q1',
        'What does a 429 response from a model endpoint mean?',
        ['You have exceeded your allowed rate, so the request was rejected and should be retried after waiting', 'It is a capacity signal, not an error in your request.'],
        [
          ['Your request was malformed', 'That would be a 400.'],
          ['Your credential is invalid', 'That would be a 401 or 403.'],
          ['The model does not exist', 'That would be a 404.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Both limits bite, and the smaller one wins',
      [
        P('People plan for tokens and forget requests. Your effective throughput is whichever limit you hit **first**, so a workload of many tiny calls can be limited by requests while using a fraction of its token allowance.'),
      ],
      predict(
        'q2',
        'You have 240,000 tokens per minute and 1,440 requests per minute. Your calls average 2,500 tokens. What does this print for the calls per minute each limit allows, and the effective limit?',
        'tpm, rpm, per_call = 240_000, 1_440, 2_500\nby_tokens = tpm // per_call\nprint(by_tokens, rpm, min(by_tokens, rpm))',
        ['96 1440 96', 'Tokens allow only 96 calls a minute, far below the 1,440 request limit, so tokens are the binding constraint here. With 200-token calls it would be the other way round.'],
        [
          ['1440 96 96', 'The token limit divided by 2,500 gives 96.'],
          ['96 1440 1440', 'The effective limit is the smaller of the two.'],
          ['240000 1440 1440', 'The first figure should be calls, not tokens.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Retry properly, or make it worse',
      [
        P('The wrong response to a 429 is an immediate retry: every client does the same thing at the same moment, and the service is hit by a synchronised wave. The right response is to **respect Retry-After** when present, otherwise back off **exponentially with jitter**, and cap the attempts.'),
      ],
      fixbug(
        'q3',
        'Under load this code makes throttling dramatically worse. Find the faulty line, then pick the fix.',
        [
          [0, 'for attempt in range(10):'],
          [1, 'try:'],
          [2, 'return client.chat.completions.create(**kwargs)'],
          [1, 'except RateLimitError:'],
          [2, 'continue        # try again straight away'],
        ],
        5,
        'time.sleep(float(e.response.headers.get("retry-after", base * 2 ** attempt)) + random.uniform(0, 0.2))',
        [
          ['time.sleep(0.1)', 'A fixed short delay still synchronises every client and barely waits.'],
          ['for attempt in range(100):', 'More immediate attempts multiply the load.'],
          ['raise', 'Failing immediately on a transient, expected condition loses work that a short wait would have completed.'],
        ],
        {
          lineWhy: { 1: 'A bounded attempt loop is reasonable, though ten immediate attempts is many.', 3: 'Making the call is the point.', 4: 'Catching the rate limit error is correct.' },
          correct: 'Immediate retries from every client produce a synchronised wave that keeps the service over its limit. Honour Retry-After when the service provides it, otherwise back off exponentially, and add jitter so clients do not retry in unison.',
        },
      ),
    ),
    piece(
      'Shape the load before it arrives',
      [
        P('Retries are a reaction. The better engineering is to **shape the load** so throttling is rare in the first place.'),
        TABLE(
          ['Technique', 'Effect'],
          ['A queue in front of the work', 'A burst becomes a backlog, processed at a sustainable rate'],
          ['Bounded concurrency', 'Your own ceiling, below the service\'s'],
          ['Batching where supported', 'Fewer requests for the same work'],
          ['Caching repeated questions', 'Traffic that never reaches the model'],
          ['Smaller prompts and results', 'The same calls consume less of the token budget'],
          ['Priority separation', 'Interactive traffic is not blocked by a bulk job'],
        ),
        P('That last row is often the highest-value change: give **batch work its own resource or its own quota share**, so a nightly reprocessing job cannot throttle the live product.'),
      ],
      mc(
        'q4',
        'A nightly bulk job throttles the interactive product every night. What is the cleanest fix?',
        ['Separate the batch workload onto its own resource or quota share, so interactive traffic is unaffected', 'Isolating priorities protects the user-facing path.'],
        [
          ['Add more retries to the interactive path', 'It would still be competing for the same capacity.'],
          ['Run the bulk job twice as fast', 'That increases the contention.'],
          ['Ask users to retry manually', 'That pushes the problem onto people.'],
        ],
      ),
    ),
    piece(
      'Reserved capacity, and the trade',
      [
        P('For predictable high-volume workloads, platforms offer **reserved throughput** (on Azure, provisioned throughput units) as an alternative to pay-as-you-go: you pay for dedicated capacity by the hour rather than per token. It gives **predictable latency and no competition for shared capacity**, and it is wasteful if your traffic is spiky or small.'),
        TABLE(
          ['', 'Pay per token (standard)', 'Reserved capacity'],
          ['Cost model', 'Per token used', 'Per hour, whether used or not'],
          ['Suits', 'Variable or modest traffic', 'Steady, high, predictable traffic'],
          ['Latency', 'Shared, so more variable', 'More predictable'],
          ['Risk', 'Throttling at peaks', 'Paying for idle capacity'],
        ),
        NOTE('A common production pattern is both: reserved capacity for the steady baseline, with pay-as-you-go as overflow for peaks.'),
      ],
      mc(
        'q5',
        'Your traffic is steady all day at a high volume, and latency consistency matters. Which model fits?',
        ['Reserved capacity, with pay-as-you-go as overflow for peaks', 'Steady high volume is what reserved capacity is priced for.'],
        [
          ['Pay per token only, with aggressive retries', 'It leaves you competing for shared capacity at every peak.'],
          ['Reserved capacity sized to the absolute peak', 'You would pay for idle capacity most of the day.'],
          ['Neither: disable throttling', 'Throttling cannot be disabled: it is the service protecting itself.'],
        ],
      ),
    ),
    piece(
      'Watch the right numbers',
      [
        P('Finally, monitor capacity as a first-class signal, because throttling creeps up as traffic grows and then appears suddenly at a peak.'),
        FLOW(['Token consumption against quota'], ['429 rate'], ['Retry rate and added latency'], ['Queue depth'], ['Act before users notice']),
        TABLE(
          ['Metric', 'What it tells you'],
          ['Tokens used per minute versus quota', 'How much headroom is left'],
          ['429 rate', 'Whether you are already over at peaks'],
          ['Retry rate', 'Hidden latency being added for users'],
          ['Queue depth and age', 'Whether the backlog is clearing'],
          ['Tokens per request trend', 'A prompt change quietly consuming more capacity'],
        ),
        P('That last one catches a specific and common surprise: nobody changed the traffic, someone made the prompt longer, and the same number of users now exceeds the quota.'),
      ],
      mc(
        'q6',
        'Request volume is unchanged but you began hitting throttling this week. What is a likely cause?',
        ['Tokens per request grew, perhaps from a longer prompt or larger retrieved context, so the same traffic now uses more quota', 'Quota is consumed in tokens, not requests.'],
        [
          ['The quota was reduced automatically', 'Quota does not shrink on its own.'],
          ['The model became slower', 'Latency does not consume quota.'],
          ['Users are retrying less', 'Fewer retries would reduce load.'],
        ],
      ),
      { goDeeper: [GATEWAY, ARCH] },
    ),
  ],
  summary: [
    'Capacity is quota per region, model and resource, measured in tokens per minute with a request limit, and exceeding it returns 429 throttling, which is normal operation.',
    'Your effective limit is whichever of tokens or requests you hit first, so plan both.',
    'Honour Retry-After, otherwise back off exponentially with jitter and cap attempts. Immediate retries make throttling worse.',
    'Shape load with queues, bounded concurrency, batching, caching and separate capacity for batch work, consider reserved throughput for steady high volume, and monitor tokens against quota, 429 rate and tokens per request.',
  ],
  goDeeper: [FOUNDRY, GATEWAY, ARCH],
})
