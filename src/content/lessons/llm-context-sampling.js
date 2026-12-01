import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const HF_GEN = { label: 'Hugging Face: text generation strategies', url: 'https://huggingface.co/docs/transformers/generation_strategies' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }
const ANTHROPIC_PROMPT = { label: 'Your folder: Anthropic prompt engineering tutorial', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial' }

export default lesson({
  id: 'llm-context-sampling',
  title: 'Context windows, temperature and sampling',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 7,
  pieces: [
    piece(
      'The context window',
      [
        P('The **context window** is the amount of text the model can consider at one time, measured in tokens. It must hold **everything**: the system prompt, the conversation so far, any documents you paste in, and the answer being generated. Modern models offer windows from a few thousand tokens to hundreds of thousands or more.'),
        TABLE(
          ['Part of the window', 'Examples'],
          ['Instructions', 'System prompt, rules, output format'],
          ['Knowledge', 'Retrieved documents, pasted files'],
          ['History', 'Earlier messages in the chat'],
          ['Output budget', 'Room for the answer itself'],
        ),
        NOTE('If the input already fills the window, there is no room to answer. Limits on output length are set separately, and are usually much smaller than the input window.'),
      ],
      predict(
        'q1',
        'A model has an 8,000-token window. The system prompt is 500 tokens, the retrieved documents are 5,000, and the chat history is 1,800. How many tokens are left for the answer? What does this print?',
        'window = 8000\nused = 500 + 5000 + 1800\nprint(window - used)',
        ['700', '500 + 5,000 + 1,800 = 7,300 tokens are used, which leaves 700 for the answer.'],
        [
          ['7300', 'That is the amount already used, not what remains.'],
          ['2200', 'That ignores the system prompt and the history.'],
          ['0', 'There is room left. The inputs total 7,300.'],
        ],
        { py: true },
      ),
      { goDeeper: [HF_GEN, CS336] },
    ),
    piece(
      'Not everything in the window is equal',
      [
        P('Having a long window does not guarantee the model uses it perfectly. Research and experience show models often use information at the **beginning and end** of a long prompt better than facts buried in the **middle**, and more text means more distraction and higher cost. Practical rules: put the most important instructions and facts where they are easy to find, trim irrelevant material, and test with your own long inputs.'),
      ],
      mc(
        'q2',
        'You paste a 100-page document into a model with a huge window, and it misses a key fact in the middle. What is the most useful response?',
        ['Retrieve or highlight only the relevant passages, and put them near the question, instead of relying on the model to find a needle in the whole document', 'Shorter, more focused context usually gives more reliable answers and costs less.'],
        [
          ['Paste the document three more times', 'More text can dilute attention and increase cost.'],
          ['Assume the model has a bug and stop using it', 'This is a known limitation of long contexts, not a bug.'],
          ['Make the question longer', 'A longer question does not help the model locate the fact.'],
        ],
      ),
    ),
    piece(
      'Temperature',
      [
        P('At each step, the model produces **logits**, raw scores, one per token. **Temperature** `T` divides the logits before softmax. A **low** temperature (below 1) sharpens the distribution, so the top choices dominate, and the output is focused and repeatable. A **high** temperature (above 1) flattens it, so less likely tokens get a real chance, and the output is more varied, and more error-prone.'),
        CODE('probs = softmax(logits / T)'),
        TABLE(
          ['Temperature', 'Behaviour', 'Good for'],
          ['0 (or very low)', 'Nearly always the top token', 'Extraction, classification, code, factual answers'],
          ['About 0.7', 'Balanced', 'General chat and writing'],
          ['1 or more', 'Varied, surprising', 'Brainstorming, creative text'],
        ),
      ],
      predict(
        'q3',
        'The logits are [2, 1, 0]. What does this print for the probabilities at T = 1 and at T = 0.5?',
        'import math\nlogits = [2, 1, 0]\nfor T in (1, 0.5):\n    exps = [math.exp(z / T) for z in logits]\n    print([round(e / sum(exps), 3) for e in exps])',
        ['[0.665, 0.245, 0.09] then [0.867, 0.117, 0.016]', 'At T = 1, the top token gets 66.5%. Halving the temperature sharpens the distribution, so the top token now gets 86.7%.'],
        [
          ['[0.333, 0.333, 0.333] then [0.333, 0.333, 0.333]', 'The probabilities are not equal, and the temperature changes them.'],
          ['[0.867, 0.117, 0.016] then [0.665, 0.245, 0.09]', 'The settings are swapped. A lower temperature makes the distribution sharper.'],
          ['[0.5, 0.3, 0.2] then [0.5, 0.3, 0.2]', 'Temperature changes the probabilities. They are not the same for both settings.'],
        ],
        { py: true, expect: '[0.665, 0.245, 0.09]\n[0.867, 0.117, 0.016]' },
      ),
    ),
    piece(
      'Top-k and top-p',
      [
        P('Temperature reshapes the whole distribution. Two other controls **cut off the unlikely tail** before sampling:'),
        TABLE(
          ['Method', 'Rule'],
          ['Top-k', 'Keep only the k most probable tokens, then sample from them'],
          ['Top-p (nucleus)', 'Keep the smallest set of top tokens whose probabilities add up to p (for example 0.9)'],
        ),
        P('Top-p adapts to the situation: when the model is sure, the set is tiny, and when it is unsure, the set is wide. In practice you adjust **either temperature or top-p**, and rarely both at once.'),
      ],
      predict(
        'q4',
        'The probabilities, sorted from highest, are [0.5, 0.3, 0.15, 0.05]. With top-p = 0.9, how many tokens stay in the set? What does this print?',
        'probs = [0.5, 0.3, 0.15, 0.05]\ntotal, kept = 0, 0\nfor p in probs:\n    total += p\n    kept += 1\n    if total >= 0.9:\n        break\nprint(kept)',
        ['3', 'The running totals are 0.5, 0.8 and 0.95. The set reaches at least 0.9 after the third token, so 3 tokens are kept and the unlikely fourth is cut.'],
        [
          ['2', 'Two tokens only reach 0.8, which is below 0.9.'],
          ['4', 'The set stops as soon as the total reaches 0.9, which happens at the third token.'],
          ['1', 'The top token alone covers only 0.5.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Randomness, repeatability and stop conditions',
      [
        P('Even at temperature 0, outputs are not always perfectly identical across runs, because of floating-point and batching details on the server. If you need strict repeatability, some APIs offer a **seed**, but treat it as best effort. Generation ends on a **stop sequence** you define, on the model\'s own end token, or when `max_tokens` is reached. If the answer is cut off in the middle of a sentence, you probably hit the limit.'),
        CODE('response = client.generate(\n    prompt=prompt,\n    temperature=0.2,\n    max_tokens=300,\n    stop=["\\n\\nUser:"],\n)'),
      ],
      mc(
        'q5',
        'An answer from your API ends in the middle of a sentence. What is the first thing to check?',
        ['Whether `max_tokens` (the output limit) was reached', 'A hard output limit stops the generation wherever it falls, even mid-sentence.'],
        [
          ['Whether the temperature is exactly 1', 'Temperature does not truncate output.'],
          ['Whether the tokenizer is installed', 'The text was generated, so tokenization worked.'],
          ['Whether the model is thinking about something else', 'Models do not stop on their own thoughts. Limits and stop sequences end the output.'],
        ],
      ),
    ),
    piece(
      'Choosing settings for the job',
      [
        P('Match the randomness to the task. For anything where there is a **right answer** (data extraction, classification, SQL, tool calls), use a **low temperature**, so that the model is consistent. For tasks that benefit from **variety** (names, marketing copy, story ideas), raise it. A good habit: generate several candidates at a higher temperature, and then pick the best one with a check or a judge.'),
      ],
      mc(
        'q6',
        'Your app extracts invoice totals from text and must be consistent. Which setting is most sensible?',
        ['A low temperature (near 0), because there is one correct answer and variety only adds errors', 'Extraction needs reliability, not creativity.'],
        [
          ['A high temperature, so the model explores more', 'More exploration means more chances to produce a wrong number.'],
          ['Temperature does not matter for extraction', 'It does: randomness can make the same invoice produce different results.'],
          ['The maximum possible temperature', 'That would produce erratic outputs.'],
        ],
      ),
    ),
  ],
  summary: [
    'The context window holds the system prompt, documents, history and the answer, all counted in tokens. Models use long contexts unevenly.',
    'Temperature divides the logits before softmax: low is focused and repeatable, high is varied and riskier.',
    'Top-k keeps the k best tokens, and top-p keeps the smallest set that covers probability p. Adjust one of temperature or top-p.',
    'Outputs end at stop sequences, an end token or max_tokens. Use a low temperature for factual and structured tasks.',
  ],
  goDeeper: [HF_GEN, CS336, ANTHROPIC_PROMPT],
})
