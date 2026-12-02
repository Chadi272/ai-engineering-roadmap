import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 5 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/05_Formatting_Output_and_Speaking_for_Claude.ipynb' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }
const ANTHROPIC_DOCS = { label: 'Anthropic documentation: control output format', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview' }

export default lesson({
  id: 'pe-format-prefill',
  title: 'Formatting output and prefilling the answer',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Your code needs a predictable shape',
      [
        P('A human can cope with "Sure! Here is the summary:". Your code cannot. When a model\'s output is used by a program, you need a **predictable format**: a single label, a JSON object, a list in a fixed layout. Say exactly what the output must look like, and show the shape if you can.'),
        CODE('Return only a JSON object with these keys:\n{"sentiment": "positive" | "negative" | "neutral", "confidence": a number from 0 to 1}\nDo not include any other text.'),
      ],
      mc(
        'q1',
        'Why is "Return only a JSON object, with no other text" useful in a back-end prompt?',
        ['Your code can parse the reply directly, without having to strip introductions or explanations', 'Predictable output removes a whole class of parsing failures.'],
        [
          ['It makes the model smarter', 'It changes the format, not the model\'s ability.'],
          ['It reduces the number of tokens in the system prompt', 'It adds a line to the prompt.'],
          ['It guarantees that the JSON is always valid', 'It improves the odds, but you must still validate.'],
        ],
      ),
      { goDeeper: [TUTORIAL, ANTHROPIC_DOCS] },
    ),
    piece(
      'Common messy outputs',
      [
        P('Even with clear instructions, models sometimes wrap JSON in a markdown code fence, add a friendly sentence before or after, or leave a trailing comma. Defensive code handles this: strip fences, find the first `{` and last `}`, parse with `json.loads`, and **catch the error** and retry or fall back when parsing fails.'),
        TABLE(
          ['Model wrote', 'Problem'],
          ['A fenced block: three backticks, the word json, the object, three backticks', 'Code fence around the JSON'],
          ['Here is the result: {...}', 'Text before the JSON'],
          ['{"a": 1,}', 'Trailing comma (invalid JSON)'],
        ),
      ],
      predict(
        'q2',
        'This code extracts the JSON from a reply that has text around it. What does this print?',
        'import json\nreply = \'Here is the result: {"label": "refund", "score": 0.9} Hope that helps!\'\nstart, end = reply.index("{"), reply.rindex("}") + 1\ndata = json.loads(reply[start:end])\nprint(data["label"])',
        ['refund', 'Slicing from the first { to the last } isolates the JSON, which json.loads can then parse.'],
        [
          ['{"label": "refund", "score": 0.9}', 'That is the whole JSON text. The code reads the label field from the parsed result.'],
          ['0.9', 'That is the score. The code prints the label.'],
          ['Hope that helps!', 'That is outside the braces and is not part of the slice.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Prefilling the start of the answer',
      [
        P('Some APIs let you **begin the assistant\'s reply for it**, as the first part of the assistant message. This is called **prefilling**. If you prefill with `{`, the model must continue as JSON, with no chatty introduction. If you prefill with `<answer>`, it continues inside the tag.'),
        CODE('messages = [\n    {"role": "user", "content": "Classify: \'Where is my parcel?\' Return JSON."},\n    {"role": "assistant", "content": "{"},   # prefill\n]'),
        NOTE('Support for prefilling differs between providers and between model versions, and is being removed from some newer models. Check the documentation of the model you use. When it is not available, use clear instructions, structured-output features, or schema libraries (next lessons).'),
      ],
      mc(
        'q3',
        'What is the purpose of prefilling the assistant turn with an opening brace "{"?',
        ['It forces the reply to continue as a JSON object, skipping any introduction', 'The model continues from where the prefill stops.'],
        [
          ['It makes the model run on a faster GPU', 'Prefilling has no effect on hardware.'],
          ['It stores the answer in a database', 'It only shapes the start of the reply.'],
          ['It disables the system prompt', 'The system prompt still applies.'],
        ],
      ),
    ),
    piece(
      'Do not forget the prefill is not in the reply',
      [
        P('When you prefill, the reply you get back contains **only the continuation**. The text you prefilled is not repeated. So if you prefilled `{`, you must put it back before parsing, or the JSON will be invalid.'),
      ],
      fixbug(
        'q4',
        'The assistant turn was prefilled with "{", and the model continued with `"label": "refund"}`. The parse fails. Find the line, then pick the fix.',
        [
          [0, 'prefill = "{"'],
          [0, 'continuation = \'"label": "refund"}\'  # model output'],
          [0, 'data = json.loads(continuation)'],
        ],
        3,
        'data = json.loads(prefill + continuation)',
        [
          ['data = json.loads(continuation.strip("}"))', 'That removes the closing brace, and the JSON remains incomplete.'],
          ['data = json.loads("{" + prefill + continuation)', 'That adds the brace twice, giving "{{".'],
          ['data = continuation', 'That leaves a string instead of a parsed object.'],
        ],
        {
          lineWhy: { 1: 'The prefill is correct.', 2: 'That is exactly what a continuation looks like: the part after the prefill.' },
          correct: 'The prefill is not part of the model\'s reply, so you must put it back in front of the continuation before parsing.',
          verify: [{ py: 'import json\nprefill = "{"\ncontinuation = \'"label": "refund"}\'\nprint(json.loads(prefill + continuation)["label"])', expect: 'refund' }],
        },
      ),
    ),
    piece(
      'Validate, then retry',
      [
        P('Never act on model output without checking it. After parsing, **validate** that the fields exist, that labels are among the allowed ones, and that numbers are in range. When validation fails, **retry** (perhaps including the error message in the prompt), up to a small limit, and then fall back to a safe default or a human. This turns an unreliable component into a reliable system.'),
        TABLE(
          ['Check', 'On failure'],
          ['Is it valid JSON?', 'Retry'],
          ['Are all required keys present?', 'Retry with the error'],
          ['Is the label in the allowed set?', 'Retry or default to "other"'],
          ['Still failing after 2 retries?', 'Escalate to a person'],
        ),
      ],
      predict(
        'q5',
        'The model returned the label "refunds". Your allowed labels are below. What does this print?',
        'allowed = {"refund", "delivery", "other"}\nlabel = "refunds"\nprint(label if label in allowed else "other")',
        ['other', 'The label is not exactly one of the allowed ones, so the code falls back to the safe default.'],
        [
          ['refunds', 'That is not in the allowed set, so it must not be passed on.'],
          ['refund', 'The model wrote "refunds". Code that guessed the closest match would be an extra feature.'],
          ['None', 'The fallback returns the string "other".'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Other format tools',
      [
        P('Besides asking nicely, there are stronger tools. **Stop sequences** end generation when a marker appears, which is handy to cut off extra chatter. **Structured output** features of some APIs constrain the model to a JSON schema. **Schema libraries** such as Pydantic with Instructor validate and retry for you, which is the topic of an upcoming lesson. For free-text answers where only the final answer matters, ask for it in `<answer>` tags and extract it.'),
      ],
      mc(
        'q6',
        'You need a guaranteed machine-readable result from a model. Which approach is the most reliable?',
        ['Use a structured-output feature or a schema library that enforces and validates the format, with a retry on failure', 'Enforcement plus validation is stronger than asking politely.'],
        [
          ['Ask politely and hope', 'It usually works, but occasionally fails, and your code must handle that.'],
          ['Use a higher temperature', 'More randomness makes format errors more likely.'],
          ['Make the prompt longer', 'Length does not guarantee format.'],
        ],
      ),
    ),
  ],
  summary: [
    'Code needs a predictable output shape. Specify the exact format, such as a JSON object with named keys, and nothing else.',
    'Expect messy output (fences, extra text, trailing commas), and parse defensively.',
    'Prefilling the start of the assistant turn (where supported) forces the format. The prefill is not repeated in the reply.',
    'Always validate and retry, and fall back safely. Prefer structured-output features or schema libraries for strong guarantees.',
  ],
  goDeeper: [TUTORIAL, REPORT, ANTHROPIC_DOCS],
})
