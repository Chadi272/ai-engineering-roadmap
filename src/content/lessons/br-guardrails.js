import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const BEDROCK = { label: 'Amazon Bedrock documentation', url: 'https://docs.aws.amazon.com/bedrock/' }
const SAMPLES = { label: 'amazon-bedrock-samples (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/amazon-bedrock-samples' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }

export default lesson({
  id: 'br-guardrails',
  title: 'Guardrails',
  module: 'cloud',
  topic: 'bedrock',
  minutes: 7,
  pieces: [
    piece(
      'A policy object you attach',
      [
        P('A Bedrock **guardrail** is a named, versioned policy that you create once and **attach** to model calls, agents or knowledge-base queries. It inspects the **input** and the **output** independently of the model, and can block or mask content. Because it is a separate object, the same policy can be reused across every application in the account, and changing it does not mean changing code.'),
        FLOW(['Request'], ['Guardrail: input checks'], ['Model'], ['Guardrail: output checks'], ['Response, masked or blocked']),
        TABLE(
          ['Policy type', 'What it does'],
          ['Content filters', 'Harm categories, with configurable strength'],
          ['Denied topics', 'Topics you define in natural language and forbid'],
          ['Word filters', 'Specific words and phrases, plus profanity'],
          ['Sensitive information', 'Detect and block or mask personal data and custom patterns'],
          ['Contextual grounding', 'Check the answer is grounded in the provided source and relevant to the question'],
        ),
        NOTE('Available policy types and their settings change. What is durable is the idea: a reusable, versioned policy evaluated on both sides of the model.'),
      ],
      mc(
        'q1',
        'What is the practical advantage of a guardrail being a separate versioned object?',
        ['One policy can be reused across applications and changed without code changes, with versions to roll back to', 'Policy becomes configuration rather than code.'],
        [
          ['It runs inside the model, so it cannot be bypassed', 'It is a separate evaluation, not part of the model.'],
          ['It removes the need for application-level checks', 'Your own domain rules still need enforcing.'],
          ['It is free of charge', 'Guardrail evaluation is a billed feature.'],
        ],
      ),
      { goDeeper: [BEDROCK] },
    ),
    piece(
      'Denied topics: your rules, in the platform',
      [
        P('This is the capability that goes beyond general harm filtering. A **denied topic** is defined in your own words ("investment advice", "competitor comparisons", "employment terms") and the guardrail blocks requests and answers that fall within it. It is the first platform feature in this module that can express a **product policy** rather than a universal harm category.'),
        CODE('# conceptual configuration\ndeniedTopics = [\n  {"name": "InvestmentAdvice",\n   "definition": "Recommendations to buy, sell or hold specific financial products.",\n   "examples": ["Should I put my savings into this fund?"]},\n]'),
        P('It is still a classifier, so it is **imperfect in both directions**: expect some false positives on adjacent legitimate questions, and do not assume it catches every phrasing. It is a strong layer, not a guarantee.'),
      ],
      mc(
        'q2',
        'Your assistant must never give investment advice. How do denied topics help, and what do they not do?',
        ['They block most requests and answers in that topic at the platform level, and they are a classifier, so you still need your own checks and a plan for false positives', 'A useful layer, not a guarantee.'],
        [
          ['They make it impossible for the model to discuss the topic', 'No classifier catches every phrasing.'],
          ['They replace the need for any product policy', 'The policy is what you encoded: it still needs oversight.'],
          ['They only apply to the output', 'They apply to input and output.'],
        ],
      ),
    ),
    piece(
      'Sensitive information: block or mask',
      [
        P('Guardrails can detect **personal data** (and custom patterns you define with a regular expression) and then either **block** the request or **mask** the values. The distinction matters in design: blocking protects you from processing data you should not hold, while masking lets the interaction continue without the sensitive value reaching the model or the response.'),
        TABLE(
          ['Action', 'Effect', 'Use when'],
          ['Block', 'The request or response is rejected', 'You must not process this data at all'],
          ['Mask', 'The value is replaced with a placeholder', 'The conversation should continue without the value'],
          ['Custom pattern', 'Your own regular expression, for example an internal id format', 'Organisation-specific identifiers'],
        ),
        CODE('# a custom pattern for an internal reference\n{"name": "EmployeeId", "pattern": "EMP-[0-9]{6}", "action": "ANONYMIZE"}'),
      ],
      predict(
        'q3',
        'A guardrail masks a pattern. What does this print for the masked text?',
        'import re\ntext = "Please check EMP-004271 and EMP-118800 urgently."\nprint(re.sub(r"EMP-[0-9]{6}", "{EMPLOYEE_ID}", text))',
        ['Please check {EMPLOYEE_ID} and {EMPLOYEE_ID} urgently.', 'Both identifiers are replaced with a placeholder, so the request can be processed without the real values reaching the model.'],
        [
          ['Please check EMP-004271 and EMP-118800 urgently.', 'Masking replaces the matching values.'],
          ['Please check {EMPLOYEE_ID} urgently.', 'Both matches are replaced, and the rest of the sentence is kept.'],
          ['{EMPLOYEE_ID}', 'Only the matching patterns are replaced, not the whole text.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Contextual grounding: faithfulness as a platform check',
      [
        P('This is the most interesting policy type for anyone who has studied RAG evaluation. A **contextual grounding** check compares the answer against the **source material you supplied** and against the **question**, and can block an answer that is insufficiently grounded or insufficiently relevant. It is the faithfulness and answer-relevance pair from the RAG triad, available as an enforcement point rather than only as a metric.'),
        TABLE(
          ['Check', 'Corresponds to', 'Blocks'],
          ['Grounding', 'Faithfulness', 'Answers the supplied source does not support'],
          ['Relevance', 'Answer relevance', 'Answers that do not address the question'],
        ),
        NOTE('Set the thresholds from measurement, exactly as with content filters: run in a permissive mode first, see what would have been blocked on real traffic, then enforce.'),
      ],
      mc(
        'q4',
        'Which RAG evaluation concept does a contextual grounding check enforce?',
        ['Faithfulness: whether the answer is supported by the supplied source material', 'It turns a metric into a runtime check.'],
        [
          ['Recall@k', 'That measures retrieval, before generation.'],
          ['Perplexity', 'That is a language-modelling measure.'],
          ['Chunk size', 'That is an indexing decision.'],
        ],
      ),
    ),
    piece(
      'What it costs, and when it runs',
      [
        P('Guardrail evaluation is itself a **billed, latency-adding step**, charged by the amount of text evaluated. On a chatty application with long contexts this is not negligible, and it is worth measuring rather than assuming. The engineering question is **what to evaluate**: the user\'s input and the final answer, certainly, but evaluating every intermediate step of an agent loop multiplies the cost.'),
      ],
      predict(
        'q5',
        'A guardrail evaluates 2,500 characters per request at $0.15 per 1,000 units of 1,000 characters. With 60,000 requests a day, what does this print for the daily cost?',
        'chars, requests = 2_500, 60_000\nunits = chars / 1_000 * requests          # thousand-character units\nprint(round(units / 1_000 * 0.15, 2))',
        ['22.5', 'About $22 a day for guardrail evaluation on this traffic. Modest, worth knowing, and worth checking before you apply it to every intermediate agent step as well.'],
        [
          ['225.0', 'That is ten times too much: check the division by 1,000 twice.'],
          ['2.25', 'That is ten times too little.'],
          ['150.0', 'The price is per thousand units of a thousand characters.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Layer it, and still own your policy',
      [
        P('Guardrails are a strong platform layer, and the conclusion from the content filtering lesson is unchanged. Enforce **general harm** and **broad topic policy** at the platform, and keep enforcing what only you can: data minimisation at retrieval, access control at the data layer, approval for irreversible actions, and validation of structured output.'),
        FLOW(['Guardrail: harm, topics, sensitive data, grounding'], ['Your checks: scope, permissions, schema'], ['Your gates: approval for actions'], ['Response']),
        TABLE(
          ['Layer', 'Owns'],
          ['Guardrail', 'Harm categories, denied topics, personal data, grounding thresholds'],
          ['Retrieval filter', 'Which documents this user may see'],
          ['Tool design', 'What the worst plausible call can do'],
          ['Application validation', 'Schema, ranges, business rules'],
          ['Human approval', 'Irreversible, outward-facing actions'],
        ),
      ],
      mc(
        'q6',
        'A guardrail with denied topics and grounding checks is attached. Which of these does it NOT handle?',
        ['Ensuring a user cannot retrieve a document they lack permission for', 'That is enforced by filtering at retrieval, in the data layer.'],
        [
          ['Blocking an answer unsupported by the supplied source', 'The grounding check covers that.'],
          ['Blocking requests about a forbidden topic', 'Denied topics cover that.'],
          ['Masking personal identifiers in the input', 'Sensitive information policies cover that.'],
        ],
      ),
      { goDeeper: [SAMPLES, OWASP] },
    ),
  ],
  summary: [
    'A guardrail is a reusable, versioned policy attached to calls, agents or knowledge bases, evaluating input and output independently of the model.',
    'Denied topics express product policy in your own words, and sensitive-information policies block or mask personal data and custom patterns.',
    'Contextual grounding enforces faithfulness and answer relevance at run time, with thresholds that should be set from measurement.',
    'Guardrail evaluation costs money and latency, and it does not replace retrieval-level access control, tool design, schema validation or human approval.',
  ],
  goDeeper: [BEDROCK, SAMPLES, OWASP],
})
