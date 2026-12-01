import { CODE, NOTE, P, TABLE, lesson, mc, piece } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 2 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/02_Being_Clear_and_Direct.ipynb' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }
const ANTHROPIC_DOCS = { label: 'Anthropic documentation: be clear and direct', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/be-clear-and-direct' }

export default lesson({
  id: 'pe-clear-direct',
  title: 'Being clear and direct',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'The new-colleague test',
      [
        P('The model knows nothing about your project, your users or what you meant. Imagine handing the prompt to a smart new colleague who has **zero context**. Would they know exactly what to do, for whom, and what a good result looks like? If a human would need to ask clarifying questions, the model is guessing too, and guesses vary from run to run.'),
        TABLE(
          ['Vague prompt', 'Clear prompt'],
          ['Summarise this.', 'Summarise this support ticket in two sentences for an engineer who has not seen it. Mention the product, the error and what the customer already tried.'],
          ['Write about our product.', 'Write a 100-word product description for a rain jacket, aimed at hikers, in a friendly tone, with no price.'],
        ),
      ],
      mc(
        'q1',
        'Which prompt is most likely to give consistent, useful results?',
        ['"Summarise this ticket in two sentences for an engineer: product, error, and what the customer tried."', 'It states the audience, the length and the contents.'],
        [
          ['"Summarise."', 'There is no data, audience or length.'],
          ['"Make it shorter and better."', '"Better" means different things to different readers.'],
          ['"Do your best."', 'Effort does not tell the model what to produce.'],
        ],
      ),
      { goDeeper: [TUTORIAL, ANTHROPIC_DOCS] },
    ),
    piece(
      'Say what you want, not only what you do not',
      [
        P('"Do not use jargon" tells the model what to avoid, but not what to do. A positive instruction is stronger: "Write in plain language a ten-year-old could follow." When you do need a prohibition, pair it with the alternative: "Do not give legal advice. If asked, tell the user to contact a lawyer."'),
      ],
      mc(
        'q2',
        'Which instruction is the most effective way to stop the model from rambling?',
        ['"Answer in at most three sentences, starting with the direct answer."', 'It gives a concrete limit and a structure.'],
        [
          ['"Do not ramble."', 'It names the problem without saying what to do instead.'],
          ['"Be brief, but also complete, but also detailed."', 'The instructions pull in different directions.'],
          ['"Try not to write too much."', '"Too much" is vague, with no number.'],
        ],
      ),
    ),
    piece(
      'Give the purpose and the audience',
      [
        P('Knowing **why** and **for whom** changes the answer. "Explain DNS" produces something different for a child, a nurse, or a network engineer. Telling the model the purpose ("this will be shown in a mobile app, in a space of two lines") lets it make good decisions on length, tone and detail without you listing every rule.'),
        CODE('Task: explain what a DNS cache is.\nAudience: new support agents with no networking background.\nGoal: they should be able to tell a customer why a website may still show old content.\nLength: 4 sentences.'),
      ],
      mc(
        'q3',
        'You tell the model that its answer will be read aloud by a voice assistant. What good change in the answer can you expect?',
        ['Shorter sentences, no tables or markdown symbols, and easier wording', 'Knowing the medium lets the model adapt the format.'],
        [
          ['Longer answers with many bullet lists', 'Lists and markdown do not read well aloud.'],
          ['No change at all', 'The purpose and medium influence style choices.'],
          ['More technical jargon', 'Voice answers need to be simple and clear.'],
        ],
      ),
    ),
    piece(
      'Be specific about format and length',
      [
        P('Numbers beat adjectives. "Short" can mean 10 words or 200. Say "one sentence", "under 50 words", "exactly three bullet points", or "a table with columns A and B". If you need a particular order, label the steps. If a field may be missing, say what to output then.'),
        TABLE(
          ['Soft wording', 'Precise wording'],
          ['A short summary', 'A summary of at most 40 words'],
          ['Some examples', 'Exactly three examples'],
          ['A list of the key points', 'A bulleted list of 3 to 5 key points, each under 15 words'],
        ),
      ],
      mc(
        'q4',
        'You want predictable output lengths from a model. Which wording is best?',
        ['"Write a summary of at most 40 words."', 'A number gives a testable limit, and you can measure it.'],
        [
          ['"Write a fairly short summary."', '"Fairly short" is not a measurable limit.'],
          ['"Write something small."', 'Too vague.'],
          ['"Summarise it however you feel."', 'This invites variety.'],
        ],
      ),
    ),
    piece(
      'Handle the edge cases in the prompt',
      [
        P('Real inputs are messy: empty, off-topic, in another language, or ambiguous. If you do not say what to do, the model will invent something. Add explicit rules for the cases you can predict: "If the message is not about an order, reply with `other`." "If the text is empty, reply with `NO_INPUT`." Then test the prompt on weird inputs, not only on the happy path.'),
        NOTE('A good habit is to keep a file of the inputs that broke earlier versions, and to run every new version against them.'),
      ],
      mc(
        'q5',
        'Your classifier prompt lists three labels. A user sends "asdfgh". What happens if the prompt gives no rule for unclear input?',
        ['The model improvises: it may invent a fourth label, explain itself, or force a wrong label', 'Undefined cases lead to unpredictable behaviour, which breaks downstream code.'],
        [
          ['It always returns an error code', 'It has no built-in error code. It generates text.'],
          ['It always answers "other" correctly', 'Without the rule, it does not know that "other" exists.'],
          ['It refuses to answer, every time', 'Behaviour varies, and refusals are only one possible reaction.'],
        ],
      ),
    ),
    piece(
      'Iterate: write, test, tighten',
      [
        P('Rarely is the first prompt the final one. Write it, run it on a handful of varied inputs, **read the failures**, and fix the specific cause: a missing rule, an ambiguous word, an absent example. Change one thing at a time so you know what helped. Stop when the prompt performs well on your test set, not when it merely looks nice.'),
      ],
      mc(
        'q6',
        'Your prompt works on 8 of 10 test inputs. What is the most effective next step?',
        ['Study the 2 failures, find what is missing or ambiguous in the prompt, fix that, and rerun all 10', 'Targeted fixes plus a full rerun improve results without breaking what worked.'],
        [
          ['Rewrite the whole prompt from scratch', 'You lose what already works, and learn nothing about the failures.'],
          ['Ignore the failures: 80% is fine', 'The right bar depends on the use. At least understand why they fail.'],
          ['Raise the temperature to 2', 'More randomness will not fix a prompt that lacks information.'],
        ],
      ),
    ),
  ],
  summary: [
    'Test a prompt with the "new colleague" question: would a smart person with no context know exactly what to do?',
    'State what you want (positive instructions), the purpose and audience, and measurable limits for format and length.',
    'Write rules for the edge cases you can predict, and test on messy inputs.',
    'Iterate on failures one change at a time, and rerun the whole test set.',
  ],
  goDeeper: [TUTORIAL, REPORT, ANTHROPIC_DOCS],
})
