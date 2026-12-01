import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const GATEWAY = { label: 'AI gateway capabilities in Azure API Management', url: 'https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'ao-cost-models',
  title: 'Cost and model choice',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 8,
  pieces: [
    piece(
      'What you are billed for',
      [
        P('Model billing is **per token**, with **input and output priced differently** (output is typically several times more expensive). Everything else follows from that: the length of your prompt, the size of your retrieved context, the number of steps in an agent loop and the verbosity of the answer are all cost decisions.'),
        TABLE(
          ['Driver', 'Effect on the bill'],
          ['Input tokens', 'Prompt, system message, retrieved context, conversation history'],
          ['Output tokens', 'The answer, priced higher per token'],
          ['Calls per task', 'Chains and agent loops multiply everything'],
          ['Resent history', 'In a loop, earlier tokens are paid for repeatedly'],
          ['Model choice', 'Prices differ by an order of magnitude or more'],
        ),
        NOTE('Prices change often and vary by model and region. Never hard-code a price in a document or a lesson: compute from the current price list, and re-check before committing to a design.'),
      ],
      mc(
        'q1',
        'Why does output length matter more for cost than input length, token for token?',
        ['Output tokens are usually priced several times higher than input tokens', 'The asymmetry means verbosity is expensive.'],
        [
          ['Output tokens are larger', 'A token is a token.'],
          ['Input is never billed', 'Input is billed, usually at a lower rate.'],
          ['Output tokens are counted twice', 'They are counted once, at a higher price.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Work out the cost per request',
      [
        P('The only reliable way to reason about this is to compute the cost of a **single realistic request**, then multiply by volume. Doing it once changes most design conversations, because the numbers are rarely what people assume.'),
      ],
      predict(
        'q2',
        'A request uses 3,000 input tokens at $3 per million and 500 output tokens at $15 per million. What does this print for the input cost, the output cost and the total?',
        'in_tok, out_tok, in_price, out_price = 3000, 500, 3, 15\nin_cost = in_tok * in_price / 1_000_000\nout_cost = out_tok * out_price / 1_000_000\nprint(round(in_cost, 5), round(out_cost, 5), round(in_cost + out_cost, 5))',
        ['0.009 0.0075 0.0165', 'Under two cents a request. Note that 500 output tokens cost almost as much as 3,000 input tokens, which is the pricing asymmetry in one line.'],
        [
          ['0.009 0.0015 0.0105', 'Output is priced at $15 per million here, not $3.'],
          ['0.003 0.0075 0.0105', 'Three thousand input tokens at $3 per million is $0.009.'],
          ['0.0165 0.0165 0.033', 'The two components differ.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Then multiply by volume',
      [
        P('Per-request costs feel trivial and monthly costs do not. This is the calculation that decides whether a feature ships, and it should be done **before** building, not after the first invoice.'),
      ],
      predict(
        'q3',
        'At $0.0165 a request, with 40,000 requests a day, what does this print for the daily, monthly (30 days) and annual cost?',
        'per, per_day = 0.0165, 40_000\ndaily = per * per_day\nprint(round(daily, 2), round(daily * 30, 2), round(daily * 365, 2))',
        ['660.0 19800.0 240900.0', 'Six hundred and sixty a day, almost twenty thousand a month, nearly a quarter of a million a year, from a request that costs less than two pence.'],
        [
          ['660.0 660.0 660.0', 'The monthly and annual figures multiply the daily one.'],
          ['66.0 1980.0 24090.0', 'Forty thousand requests at $0.0165 is $660.'],
          ['0.0165 0.495 6.02', 'Those are per-request figures.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Choose the model per task, not per project',
      [
        P('The largest single saving available in most systems is **not using the biggest model for everything**. Price differences between a small and a frontier model are often tenfold or more, and many steps in a real pipeline do not need judgement at all: routing, classification, extraction, reformatting, simple summarising.'),
        TABLE(
          ['Step', 'Model'],
          ['Route to a specialist', 'Small'],
          ['Classify or extract fields', 'Small'],
          ['Summarise a short document', 'Small or mid'],
          ['Draft a customer reply', 'Mid'],
          ['Multi-step reasoning, awkward judgement calls', 'Large'],
          ['Verify a critical answer', 'Large, on a sample'],
        ),
        P('Implement this as a **routing decision**: a cheap first call decides the difficulty, and only the hard cases escalate to the expensive model. Measure quality on each path, because the saving is only real if the small model is good enough for its path.'),
      ],
      predict(
        'q4',
        'Of 10,000 daily requests, 80% are handled by a small model at $0.002 and 20% escalate to a large one at $0.02. What does this print for the daily cost, and the cost of using the large model for everything?',
        'n, small_share, small, large = 10_000, 0.8, 0.002, 0.02\nmixed = n * small_share * small + n * (1 - small_share) * large\nprint(round(mixed, 2), round(n * large, 2))',
        ['56.0 200.0', 'Fifty-six dollars a day instead of two hundred: a 72% saving, with the large model still handling every case that needs it.'],
        [
          ['200.0 56.0', 'The values are reversed: the mixed approach is the cheaper one.'],
          ['20.0 200.0', 'The 2,000 escalated requests cost $40 on their own.'],
          ['56.0 56.0', 'Using the large model for all 10,000 costs $200.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The other levers, in order of value',
      [
        P('Once the model choice is right, the remaining levers are mostly about **tokens**. In rough order of how much they usually save:'),
        TABLE(
          ['Lever', 'Why it works'],
          ['Smaller retrieved context', 'Fewer chunks, compressed, is often the largest input saving'],
          ['Shorter outputs', 'Output is the expensive side: ask for the length you need'],
          ['Caching repeated questions', 'Traffic that never reaches the model at all'],
          ['Prompt caching, where offered', 'A long fixed prefix charged at a reduced rate'],
          ['Trimming conversation history', 'Stops old turns being paid for forever'],
          ['Fewer calls per task', 'Remove chain steps that do not earn their place'],
          ['Batch processing, where offered', 'A discounted rate for work that can wait'],
        ),
        NOTE('Caching deserves attention in support and FAQ products, where the traffic is heavily skewed: a small number of questions often account for a large share of volume.'),
      ],
      predict(
        'q5',
        'A quarter of requests are repeats that a cache can serve, out of 40,000 a day at $0.0165. What does this print for the daily saving and the annual saving?',
        'n, rate, per = 40_000, 0.25, 0.0165\nsaving = n * rate * per\nprint(round(saving, 2), round(saving * 365, 2))',
        ['165.0 60225.0', 'A hundred and sixty-five a day, over sixty thousand a year, from a cache. It is usually the cheapest optimisation available and the most often skipped.'],
        [
          ['660.0 240900.0', 'That is the cost of all requests, not the quarter that are repeats.'],
          ['165.0 4950.0', 'The annual figure multiplies by 365, not 30.'],
          ['0.0165 6.02', 'Those are per-request figures.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Govern the spend',
      [
        P('Finally, make cost **visible and bounded** rather than discovered monthly. Attribute spend to features and tenants by logging tokens per request with tags, set budgets with alerts, and consider an **AI gateway** in front of your deployments to centralise quotas, keys, routing and usage reporting across teams.'),
        FLOW(['Log tokens and cost per request, tagged'], ['Attribute by feature and tenant'], ['Budgets and alerts'], ['Gateway for central quotas and routing'], ['Optimise the biggest line']),
        TABLE(
          ['Control', 'What it gives you'],
          ['Per-request token logging with tags', 'Knowing which feature costs what'],
          ['Budgets and alerts', 'Finding out in hours, not at month end'],
          ['Per-tenant quotas', 'One customer cannot consume everything'],
          ['An AI gateway', 'Central keys, quotas, routing, fallback and reporting'],
          ['Hard caps per run', 'A bug cannot produce an unbounded bill'],
        ),
      ],
      mc(
        'q6',
        'The monthly bill tripled and nobody knows which feature caused it. What was missing?',
        ['Per-request token and cost logging tagged by feature and tenant, so spend can be attributed', 'Without attribution, a bill is a single unexplained number.'],
        [
          ['A larger budget', 'That hides the problem rather than explaining it.'],
          ['A faster model', 'Speed does not attribute cost.'],
          ['More retries', 'Retries would increase the bill.'],
        ],
      ),
      { goDeeper: [GATEWAY, ARCH] },
    ),
  ],
  summary: [
    'Billing is per token with output priced higher than input, so prompt size, retrieved context, history, call count and answer length are all cost decisions.',
    'Compute the cost of one realistic request and multiply by volume before building: pennies per request become hundreds of thousands a year.',
    'The biggest saving is usually choosing the model per task, escalating only the hard cases to a large model, with quality measured on each path.',
    'Then reduce context, shorten outputs, cache repeats, trim history and remove needless calls, and govern spend with tagged per-request logging, budgets, per-tenant quotas and a gateway.',
  ],
  goDeeper: [FOUNDRY, GATEWAY, ARCH],
})
