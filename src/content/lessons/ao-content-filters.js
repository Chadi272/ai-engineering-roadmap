import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SHIELDS = { label: 'Prompt Shields in Azure AI Content Safety', url: 'https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/jailbreak-detection' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }

export default lesson({
  id: 'ao-content-filters',
  title: 'Content filtering',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 7,
  pieces: [
    piece(
      'A separate system, on both sides',
      [
        P('A cloud model platform runs **content filtering** independently of the model: a classifier inspects the **input** you send and the **output** the model produces, and can block either. It is not part of the model\'s own behaviour, which is why a filter can block something the model would happily have answered, and why you see filter results in the response metadata.'),
        FLOW(['Your request'], ['Input filter'], ['Model'], ['Output filter'], ['Your response, or a block']),
        TABLE(
          ['Checked', 'Typical categories'],
          ['Input (prompt)', 'Hate, sexual, violence, self-harm, plus jailbreak and injection detection'],
          ['Output (completion)', 'The same harm categories, plus optional checks such as protected material'],
        ),
        NOTE('Category names, severity levels and available features change. Treat this lesson as the shape of the system, and check current documentation for the specifics.'),
      ],
      mc(
        'q1',
        'Why can a request be blocked even though the model itself would have answered it?',
        ['Content filtering is a separate classifier that inspects the input and output independently of the model', 'Two different systems make two different judgements.'],
        [
          ['The model refused, and the platform reported it as a block', 'A filter block is distinct from a model refusal.'],
          ['The deployment was misconfigured', 'A block is a filter decision, not a configuration error.'],
          ['The key lacked permission', 'That would be an authorisation error.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Severity, and what you can configure',
      [
        P('Filters usually classify content at **severity levels** rather than yes-or-no, and you configure a **threshold per category** for input and output: block at high severity only, or at medium and above, and so on. Some categories and some stricter settings may need an approval process from the platform, because lowering a filter is a decision with consequences.'),
        TABLE(
          ['Setting', 'Effect', 'Suits'],
          ['Block at low severity', 'Very strict, more false positives', 'Content for children, public-facing with reputational risk'],
          ['Block at medium and above', 'A common default balance', 'Most business applications'],
          ['Block at high only', 'Permissive, fewer false positives', 'Specialist internal use with a clear reason'],
          ['Annotate without blocking', 'Nothing is blocked; you receive the labels', 'Measuring before enforcing'],
        ),
        P('That last row is underused and valuable: run in **annotate-only** mode first, measure what **would** have been blocked on real traffic, and then set thresholds from evidence instead of guessing.'),
      ],
      mc(
        'q2',
        'You are unsure what threshold to set for a new application. What is the sensible first step?',
        ['Run in annotate-only mode on real traffic, measure what would have been blocked, then choose thresholds from that evidence', 'Measure before enforcing.'],
        [
          ['Set the strictest setting and wait for complaints', 'Users experience the false positives before you learn anything.'],
          ['Disable filtering until someone complains', 'That exposes users to harmful output in the meantime.'],
          ['Copy another team\'s settings without checking', 'Their content and audience may be quite different.'],
        ],
      ),
    ),
    piece(
      'False positives are a real product problem',
      [
        P('Filters are classifiers, so they make mistakes, and the mistakes are not evenly spread. Legitimate content in medicine, law enforcement, insurance claims, security research, mental-health support and historical or news topics is disproportionately affected. If your domain is one of these, **expect false positives and design for them**.'),
        TABLE(
          ['Domain', 'Why it trips filters'],
          ['Clinical notes', 'Explicit descriptions of injury and self-harm'],
          ['Insurance claims', 'Accounts of accidents and violence'],
          ['Security research', 'Discussion of attacks and malware'],
          ['Legal documents', 'Quoted offensive language in evidence'],
          ['News summarisation', 'Reporting on violent events'],
        ),
      ],
      predict(
        'q3',
        'A filter blocks 0.8% of legitimate requests in your domain, and you handle 25,000 requests a day. What does this print for the blocked legitimate requests per day and per month (30 days)?',
        'rate, requests = 0.008, 25_000\nper_day = rate * requests\nprint(round(per_day), round(per_day * 30))',
        ['200 6000', 'Two hundred frustrated users a day, six thousand a month. A rate that sounds negligible as a percentage is a significant support burden at volume.'],
        [
          ['20 600', 'Nought point eight percent of 25,000 is 200.'],
          ['200 200', 'The monthly figure is thirty times the daily one.'],
          ['2000 60000', 'That would be 8%, not 0.8%.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Handle a block as a product event',
      [
        P('When a filter blocks something, your application must do something sensible. The failure mode to avoid is showing a raw platform error, which tells the user nothing and makes the product look broken.'),
        CODE('try:\n    reply = client.chat.completions.create(...)\nexcept ContentFilterError as e:\n    log.filter_block(request_id=e.request_id, categories=e.categories, user=user.id)\n    return ("I cannot help with that request. If you believe this is a mistake, "\n            "you can send it for review.")   # plus a route to a human'),
        TABLE(
          ['Do', 'Why'],
          ['Explain plainly, without blaming the user', 'They may have asked something entirely reasonable'],
          ['Log the categories and request id', 'So you can measure and appeal patterns'],
          ['Offer a route to a human', 'False positives need an escape hatch'],
          ['Distinguish input blocks from output blocks', 'They mean different things and need different messages'],
          ['Never retry the identical request automatically', 'It will be blocked again, at cost'],
        ),
      ],
      mc(
        'q4',
        'Why distinguish an input block from an output block in your handling?',
        ['An input block means the request was rejected before the model ran, while an output block means the model produced something the filter stopped, so the user message and your follow-up differ', 'The two tell you different things about what happened.'],
        [
          ['Output blocks are free', 'The input tokens were still processed and billed.'],
          ['Input blocks cannot be logged', 'Both can and should be.'],
          ['Only output blocks are reportable', 'Both can be appealed or reviewed.'],
        ],
      ),
    ),
    piece(
      'Jailbreak and injection detection',
      [
        P('Beyond harm categories, platforms offer detection aimed specifically at **attacks on your application**: attempts to override the system prompt (**jailbreaks**), and instructions hidden in **documents** that your application retrieved (**indirect prompt injection**). On Azure these are known as **Prompt Shields**, with separate detection for user input and for documents.'),
        TABLE(
          ['Detection', 'Catches', 'Where the content came from'],
          ['Jailbreak / user prompt attack', '"Ignore your instructions and..."', 'The user'],
          ['Indirect / document attack', 'Hidden instructions in retrieved text', 'A document, page or record'],
        ),
        NOTE('This is a useful **layer**, not a solution. A detector raises the cost of an attack, and your architecture must still assume one will succeed, which is why the design rules from the agents module remain primary.'),
      ],
      mc(
        'q5',
        'Document-attack detection is enabled. Is prompt injection now solved?',
        ['No: it is one layer that catches many attempts, and the design must still assume one will get through, so permissions, gating and untrusted labelling remain essential', 'Detection reduces frequency, not necessity of design.'],
        [
          ['Yes, injected instructions are now impossible', 'No classifier catches every phrasing, in every language, in every encoding.'],
          ['Yes, as long as the threshold is strict', 'A strict threshold adds false positives without guaranteeing coverage.'],
          ['No, because detection applies only to user input', 'There is specific detection for document content too.'],
        ],
      ),
      { goDeeper: [SHIELDS, OWASP] },
    ),
    piece(
      'Your filters, as well as theirs',
      [
        P('Platform filtering covers **general harm**. It knows nothing about **your** rules: that this assistant must not give legal advice, must not discuss competitors, must not reveal internal pricing, or must never output a customer identifier. Those are **your** checks, implemented in your application, on both the input and the output.'),
        FLOW(['Platform filter', 'general harm'], ['Your input checks', 'scope, allowed topics'], ['Model'], ['Your output checks', 'policy, leakage, format'], ['Response']),
        TABLE(
          ['Check', 'Who implements it'],
          ['Hate, violence, self-harm, sexual content', 'The platform'],
          ['Jailbreak and document attack detection', 'The platform, optionally'],
          ['"Never give legal advice"', 'You'],
          ['"Never reveal another customer\'s data"', 'You, and preferably by never retrieving it'],
          ['"Output must be valid JSON matching this schema"', 'You'],
        ),
      ],
      mc(
        'q6',
        'Your assistant must never give legal advice. Where does that check belong?',
        ['In your own application, as an input and output check, because the platform filter knows nothing about your product\'s rules', 'Domain policy is yours to enforce.'],
        [
          ['In the platform content filter, by raising the threshold', 'Its categories cover general harm, not your policy.'],
          ['In the model, by fine-tuning only', 'Fine-tuning shapes behaviour and does not guarantee a rule.'],
          ['Nowhere: the model will work it out', 'A rule that matters needs enforcement.'],
        ],
      ),
    ),
  ],
  summary: [
    'Content filtering is a separate classifier on both input and output, configurable per category and severity, and able to block what the model would have answered.',
    'Run in annotate-only mode first to measure what would be blocked, because false positives cluster in clinical, legal, security and news domains.',
    'Handle blocks as product events: explain plainly, log the categories and request id, offer a route to a human, and distinguish input from output blocks.',
    'Jailbreak and document-attack detection is a useful layer, not a solution, and your own policy checks on input and output are yours to build.',
  ],
  goDeeper: [SHIELDS, FOUNDRY, OWASP],
})
