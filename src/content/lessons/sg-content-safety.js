import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SHIELDS = { label: 'Prompt Shields in Azure AI Content Safety', url: 'https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/jailbreak-detection' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }

export default lesson({
  id: 'sg-content-safety',
  title: 'Content safety and Prompt Shields',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 7,
  pieces: [
    piece(
      'Content safety as a service, not only a setting',
      [
        P('You met content filtering attached to a model deployment. The same capability exists as a **standalone service** you can call on any text or image, from anywhere in your system. That matters because the places you need to check are not only the model call: content arriving from users, content you are about to index, content a tool returned, and content you are about to publish.'),
        FLOW(['User input'], ['Content you ingest'], ['Tool results'], ['Model output'], ['Anything you publish']),
        TABLE(
          ['Checkpoint', 'Why check here'],
          ['User input', 'Before it reaches the model, and for abuse monitoring'],
          ['Content being indexed', 'So harmful content does not enter your corpus'],
          ['Tool and retrieval results', 'They may carry anything'],
          ['Model output', 'The main safety gate'],
          ['Published content', 'Anything leaving to a customer or the public'],
        ),
      ],
      mc(
        'q1',
        'Why call content safety on content you are about to index, not only on model output?',
        ['Harmful content in your corpus can be retrieved and surfaced later, so filtering at ingestion prevents it entering at all', 'The index is a long-lived store that feeds every future answer.'],
        [
          ['Indexing is the only place filtering works', 'It works at any checkpoint.'],
          ['It makes embeddings more accurate', 'Accuracy is unaffected.'],
          ['Model output never needs checking', 'It is the main gate.'],
        ],
      ),
      { goDeeper: [SECURITY] },
    ),
    piece(
      'What it detects',
      [
        P('The categories group into general **harm** detection and attack-specific detection, with a few extras worth knowing about.'),
        TABLE(
          ['Family', 'Detects', 'Severity?'],
          ['Harm categories', 'Hate, sexual, violence, self-harm', 'Yes, at levels'],
          ['Prompt Shields: user prompt attacks', 'Jailbreak attempts in user input', 'Detection'],
          ['Prompt Shields: document attacks', 'Instructions embedded in retrieved content', 'Detection'],
          ['Protected material', 'Known text or code reproduced verbatim', 'Detection'],
          ['Groundedness detection', 'Claims not supported by the supplied source', 'Detection'],
          ['Custom categories', 'Categories you define and train with examples', 'Varies'],
        ),
        NOTE('Features, names and availability change. Check the current documentation; the useful mental model is harm categories with severities, plus attack and grounding detectors, plus a way to define your own category.'),
      ],
      mc(
        'q2',
        'Which detector is aimed specifically at instructions hidden in content your system retrieved?',
        ['Document attack detection, part of Prompt Shields', 'It targets indirect prompt injection.'],
        [
          ['User prompt attack detection', 'That targets the user\'s own input.'],
          ['Protected material detection', 'That targets verbatim reproduction of known material.'],
          ['Harm category detection', 'That targets harmful content, not embedded instructions.'],
        ],
      ),
      { goDeeper: [SHIELDS] },
    ),
    piece(
      'Custom categories: your rules, learned',
      [
        P('The capability that most changes what is possible: you can define a **custom category** with your own examples and have the service learn to detect it. That lets a platform-level control express something specific to your organisation ("descriptions of our internal security procedures", "content about an unannounced product") rather than only universal harm categories.'),
        TABLE(
          ['Good custom category', 'Why it works'],
          ['Unannounced product references', 'Specific, with examples you can supply'],
          ['Internal security procedure details', 'Recognisable, and genuinely sensitive'],
          ['Competitor comparisons', 'A clear product policy'],
          ['"Anything bad"', 'Too vague to learn or to evaluate'],
        ),
        P('Treat a custom category exactly like any classifier you deploy: build a labelled set, measure precision and recall, and keep measuring, because the content it sees will drift.'),
      ],
      mc(
        'q3',
        'You define a custom category. What must you do before relying on it?',
        ['Build a labelled set and measure its precision and recall, because it is a classifier like any other', 'An unmeasured classifier is an unknown control.'],
        [
          ['Nothing: custom categories are exact rules', 'They are learned detectors, not rules.'],
          ['Set it to the strictest threshold', 'Strictness without measurement produces unknown false positives.'],
          ['Use it only on model output', 'It can apply at any checkpoint.'],
        ],
      ),
    ),
    piece(
      'Abuse monitoring, and the policy question',
      [
        P('Platforms also monitor for **abuse patterns** across requests, which is a different thing from filtering a single request. This is worth understanding because it raises a question your organisation must answer: platform abuse monitoring may involve **human review** of flagged content, and in some sensitive environments that is unacceptable, which is why limited-access or modified-monitoring arrangements exist.'),
        TABLE(
          ['Mechanism', 'Scope', 'Question it raises'],
          ['Per-request filtering', 'One request', 'Thresholds and false positives'],
          ['Abuse pattern monitoring', 'Many requests over time', 'Who may review flagged content, and where'],
          ['Your own abuse detection', 'Your users', 'What you do about a repeat offender'],
        ),
        NOTE('If your data cannot be reviewed by a third party, this is a question to resolve with the provider **before** launch, not after a flag.'),
      ],
      mc(
        'q4',
        'Why might an organisation need to understand platform abuse monitoring before launch?',
        ['Flagged content may be subject to human review, which some data classifications do not permit, so the arrangement must be settled in advance', 'It is a data-handling question, not a technical one.'],
        [
          ['Because it increases latency', 'Latency is not the concern here.'],
          ['Because it blocks all requests by default', 'It does not.'],
          ['Because it replaces per-request filtering', 'They are complementary.'],
        ],
      ),
    ),
    piece(
      'Measure before you enforce',
      [
        P('The discipline from the content filtering lesson, applied to every detector you add: run it in a **reporting mode** first, on real traffic, and look at what it **would** have blocked. Then choose thresholds with evidence. Enforcing an unmeasured detector is how a product acquires a mysterious, unreported failure rate.'),
      ],
      predict(
        'q5',
        'In reporting mode a detector would have blocked 340 of 50,000 requests, and reviewers judge 290 of those to be legitimate. What does this print for the block rate and the false positive share of blocks, as percentages?',
        'blocked, total, legit = 340, 50_000, 290\nprint(round(blocked / total * 100, 2), round(legit / blocked * 100, 1))',
        ['0.68 85.3', 'Less than one percent of traffic would be blocked, and 85% of those blocks would be wrong. Enforcing this detector as configured would break far more than it protects.'],
        [
          ['0.68 14.7', 'The legitimate share of blocks is 290 of 340.'],
          ['68.0 85.3', 'Three hundred and forty of 50,000 is 0.68%.'],
          ['0.68 0.58', 'The second figure is a share of the blocks, not of all traffic.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Safety is layered, and you own a layer',
      [
        P('To close the topic\'s security thread: platform safety services are a genuinely valuable layer, and they cannot know your product. The division of responsibility is the same as it has been throughout, and it is worth being able to state it in a review.'),
        FLOW(['Platform: harm, attacks, grounding, custom categories'], ['Your checks: scope, policy, schema'], ['Your architecture: permissions, gating, egress'], ['Your operations: evaluation, monitoring, review']),
        TABLE(
          ['Layer', 'What it can do', 'What it cannot'],
          ['Platform safety', 'Detect harm, attacks, ungrounded claims, custom categories', 'Know your permissions or business rules'],
          ['Your checks', 'Enforce scope, policy and output shape', 'Catch every harmful phrasing'],
          ['Your architecture', 'Make a successful attack harmless', 'Prevent the attempt'],
          ['Your operations', 'Find and fix what gets through', 'Be skipped'],
        ),
      ],
      mc(
        'q6',
        'A reviewer asks "how do you handle unsafe content?". What is the complete answer?',
        ['Platform detection of harm, attacks and grounding, plus our own scope and output checks, an architecture that bounds the damage, and monitoring with review', 'All four layers, with their limits named.'],
        [
          ['"We enabled the platform content filter"', 'One layer, and it does not know your rules.'],
          ['"The model is well aligned"', 'Not a control.'],
          ['"We instruct the model to be safe in the system prompt"', 'An instruction is not enforcement.'],
        ],
      ),
      { goDeeper: [OWASP] },
    ),
  ],
  summary: [
    'Content safety is available as a service you can call at any checkpoint: user input, content being indexed, tool results, model output and anything you publish.',
    'It detects harm categories with severities, jailbreak and document attacks, protected material and ungrounded claims, and supports custom categories you define with examples.',
    'Abuse monitoring is separate from per-request filtering and may involve human review, which is a data-handling question to settle before launch.',
    'Run every detector in reporting mode first and choose thresholds from measured false positives, and be able to state all four safety layers and their limits.',
  ],
  goDeeper: [SHIELDS, SECURITY, OWASP],
})
