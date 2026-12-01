import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 7 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/07_Using_Examples_Few-Shot_Prompting.ipynb' }
const BROWN = { label: 'Brown et al. 2020: Language Models are Few-Shot Learners (GPT-3)', url: 'https://arxiv.org/abs/2005.14165' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }

export default lesson({
  id: 'pe-few-shot',
  title: 'Few-shot examples',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Show, do not only tell',
      [
        P('Sometimes the clearest way to explain a task is to **show examples**. Giving the model a few input-and-output pairs before the real input is called **few-shot prompting**. With no examples, it is **zero-shot**, and with one it is **one-shot**. Examples are especially good at conveying **format**, **tone** and **subtle rules** that are hard to put into words.'),
        CODE('Classify the message as refund, delivery or other.\n\nMessage: "My parcel never arrived." -> delivery\nMessage: "I want my money back." -> refund\nMessage: "Do you have a store in Paris?" -> other\n\nMessage: "Where is my order?" ->'),
      ],
      mc(
        'q1',
        'What is the main benefit of adding examples to a prompt?',
        ['They show the exact format, tone and decision rules you want, which are often hard to describe in words', 'The model imitates the pattern in the examples.'],
        [
          ['They add new knowledge to the model\'s weights', 'Examples in a prompt only affect that one request. Weights do not change.'],
          ['They are required for the model to respond at all', 'Many tasks work with no examples (zero-shot).'],
          ['They make the prompt run faster', 'More text costs more time and tokens.'],
        ],
      ),
      { goDeeper: [TUTORIAL, BROWN] },
    ),
    piece(
      'Building a few-shot prompt in code',
      [
        P('In code, you keep examples as **data** and build the prompt with a loop. That makes them easy to edit, test and swap.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'examples = [("My parcel never arrived.", "delivery"), ("I want my money back.", "refund")]\nlines = [f"Message: {m} -> {label}" for m, label in examples]\nprint("\\n".join(lines))',
        ['Message: My parcel never arrived. -> delivery\nMessage: I want my money back. -> refund', 'Each example becomes one line, and the lines are joined with newline characters.'],
        [
          ['Message: My parcel never arrived. -> delivery Message: I want my money back. -> refund', 'The lines are joined with newlines, not spaces.'],
          ['delivery\nrefund', 'The line shows the message too, not just the label.'],
          ['[("My parcel never arrived.", "delivery"), ("I want my money back.", "refund")]', 'That is the data, before it is formatted.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Choosing good examples',
      [
        P('The examples are a strong signal, so choose them with care:'),
        TABLE(
          ['Guideline', 'Why'],
          ['Cover all the labels or cases', 'Missing a class makes the model neglect it'],
          ['Include hard and borderline cases', 'They define where the line is'],
          ['Keep the format identical across examples', 'The model copies the pattern exactly'],
          ['Vary the wording and length', 'Otherwise the model may learn a surface pattern'],
          ['Keep them correct', 'A wrong example teaches a wrong rule'],
          ['Balance the labels', 'Five "refund" examples and one "other" will bias the output'],
        ),
      ],
      mc(
        'q3',
        'All 5 of your few-shot examples have the label "refund", and the real inputs are mixed. What is likely to happen?',
        ['The model becomes biased towards answering "refund", even for inputs that are clearly something else', 'Skewed examples skew the output.'],
        [
          ['It becomes more accurate, because repetition helps', 'Imbalance pushes the model to the repeated label.'],
          ['Nothing changes', 'Examples strongly influence the output.'],
          ['It stops answering', 'It still answers, but is biased.'],
        ],
      ),
    ),
    piece(
      'Order and position matter',
      [
        P('The **order** of examples can change results: models tend to be influenced by the **last** examples and by the label that appeared most recently. Shuffle or vary the order in tests, put the most representative examples near the end, and do not let a run of identical labels sit at the end.'),
      ],
      mc(
        'q4',
        'Your last three examples are all "other", and the model starts answering "other" too often. What is the likely cause, and the first fix?',
        ['Recency bias: the final examples have undue influence, so reorder them so the labels are mixed', 'Mixing the order removes the pattern of a repeated final label.'],
        [
          ['The model hates the word "other"', 'Models have no preferences like that. It is an order effect.'],
          ['The temperature is too low', 'Temperature does not explain a pattern tied to example order.'],
          ['The examples are too short', 'Length is not the main cause here.'],
        ],
      ),
    ),
    piece(
      'Examples as conversation turns',
      [
        P('With chat APIs, you can also present examples as **earlier turns**: a user message with the input, then an assistant message with the ideal output, repeated, and then the real user message. The model then continues the established pattern. This also trains the format of the assistant\'s reply very effectively.'),
        CODE('messages = [\n    {"role": "user", "content": "My parcel never arrived."},\n    {"role": "assistant", "content": "delivery"},\n    {"role": "user", "content": "I want my money back."},\n    {"role": "assistant", "content": "refund"},\n    {"role": "user", "content": "Where is my order?"},\n]'),
      ],
      arrange(
        'q5',
        'Put these messages in order for a few-shot conversation, ending with the real input.',
        [
          [0, 'user: "My parcel never arrived."'],
          [0, 'assistant: "delivery"'],
          [0, 'user: "I want my money back."'],
          [0, 'assistant: "refund"'],
          [0, 'user: "Where is my order?"  (the real input)'],
        ],
        {
          solution: 'Example input, example output, example input, example output, real input',
          correct: 'Yes. Examples alternate between user and assistant, and the real input comes last, so the next assistant message continues the pattern.',
          wrong: 'Each example input is followed by its ideal output, and the real input goes at the end, so the model answers it next.',
        },
      ),
    ),
    piece(
      'How many, and when examples are not enough',
      [
        P('Often **3 to 5** well-chosen examples is a good start. More can help for tricky formats, but costs tokens on every call. When the right examples depend on the input, choose them **dynamically**: embed the new input, retrieve the most similar stored examples, and put those into the prompt. If you need hundreds of examples to get the behaviour, consider **fine-tuning** instead, which you will meet later.'),
        NOTE('Always test with and without examples. For simple tasks with strong models, zero-shot with clear instructions can match few-shot.'),
      ],
      mc(
        'q6',
        'You have 2,000 labelled support messages, and the best examples to show depend on what the new message is about. What is a good approach?',
        ['Retrieve the most similar labelled messages for each new input, and use them as the few-shot examples', 'Dynamic example selection gives relevant examples without a huge prompt.'],
        [
          ['Put all 2,000 messages into every prompt', 'That would be very expensive and could exceed the context window.'],
          ['Use the same 2 examples for every input forever', 'Fixed examples may not match what the new input needs.'],
          ['Use no instructions, only examples', 'Instructions and examples work best together.'],
        ],
      ),
    ),
  ],
  summary: [
    'Few-shot prompting shows input and output pairs, which conveys format, tone and subtle rules better than description alone.',
    'Choose examples that cover every case, include borderline ones, share one format and are correct and balanced.',
    'Order matters (recency bias). In chat APIs, examples can be earlier user and assistant turns.',
    'Start with 3 to 5 examples, and select examples dynamically by similarity when needed. If you need hundreds, consider fine-tuning.',
  ],
  goDeeper: [TUTORIAL, BROWN, REPORT],
})
