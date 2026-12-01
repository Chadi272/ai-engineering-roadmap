import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL_H = { label: 'Anthropic prompt engineering tutorial: avoiding hallucinations (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/08_Avoiding_Hallucinations.ipynb' }
const TUTORIAL_C = { label: 'Anthropic prompt engineering tutorial: chaining prompts (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/10.1_Appendix_Chaining Prompts.ipynb' }
const ANTHROPIC_CHAIN = { label: 'Anthropic documentation: chain complex prompts', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/chain-prompts' }

export default lesson({
  id: 'pe-hallucinations-chaining',
  title: 'Avoiding hallucinations and chaining prompts',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 7,
  pieces: [
    piece(
      'Give the model a way out',
      [
        P('When a model is asked something it cannot answer from the given text, its most likely continuation is a confident guess. The first and simplest defence is to **give it permission to say it does not know**, and to say exactly what to output in that case.'),
        CODE('Answer using only the document below.\nIf the document does not contain the answer, reply exactly: "Not in the document."'),
      ],
      mc(
        'q1',
        'A model is asked for a refund deadline that is not in the supplied policy text, and it invents "30 days". What prompt change reduces this?',
        ['Instruct it to answer only from the policy and to reply with a fixed phrase when the answer is not there', 'Permission to decline removes the pressure to make something up.'],
        [
          ['Ask it to be more confident', 'Confidence is the problem, not the solution.'],
          ['Remove the policy text', 'Without the text, it would guess even more.'],
          ['Increase the temperature', 'More randomness would make invention more likely.'],
        ],
      ),
      { goDeeper: [TUTORIAL_H] },
    ),
    piece(
      'Quote first, then answer',
      [
        P('A powerful technique for long documents: ask the model to **extract the relevant quotes first**, and **then** answer using only those quotes. The quoting step grounds the answer in real text, and your code can check that each quote really appears in the source.'),
        FLOW(['Find the relevant quotes'], ['Answer using only those quotes'], ['Code checks the quotes exist in the document']),
      ],
      predict(
        'q2',
        'Your code checks each quote the model gave against the source. What does this print?',
        'document = "Refunds are available within 14 days of delivery for unopened items."\nquotes = ["within 14 days of delivery", "full refund in 30 days"]\nprint([q in document for q in quotes])',
        ['[True, False]', 'The first quote appears in the document. The second does not, which flags an invented quote.'],
        [
          ['[True, True]', 'The second quote ("full refund in 30 days") is not in the document.'],
          ['[False, False]', 'The first quote is a real part of the document.'],
          ['[False, True]', 'The results are reversed.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'More ways to cut hallucinations',
      [
        TABLE(
          ['Technique', 'How it helps'],
          ['Ground in retrieved text (RAG)', 'The facts are in the prompt, so no recall from memory is needed'],
          ['Ask for citations', 'Each claim points at a source you can check'],
          ['Lower the temperature', 'Less randomness (not truth, but fewer wild guesses)'],
          ['Use tools for facts and maths', 'Calculators and databases do not hallucinate'],
          ['Verify with a second pass', 'A separate check against the source catches unsupported claims'],
          ['Narrow the task', 'Smaller, well-defined questions leave less room to invent'],
        ),
        NOTE('None of these removes the risk completely. Measure the rate on a test set, and for high-stakes answers, keep a human in the loop.'),
      ],
      mc(
        'q3',
        'A model writes a summary that includes a detail that is not in the original document. Which check would catch this best?',
        ['A verification pass that compares each claim in the summary against the source and flags unsupported ones', 'An explicit comparison with the source finds additions.'],
        [
          ['Increasing the length of the summary', 'More text gives more room for unsupported details.'],
          ['Asking the model if it is sure, with no source', 'Without the source, the model cannot verify anything.'],
          ['Using fewer tokens in the prompt', 'The size of the prompt does not detect unsupported claims.'],
        ],
      ),
    ),
    piece(
      'Why chain prompts',
      [
        P('One giant prompt that asks for ten things at once is hard to write, hard to debug, and easy for the model to half-do. **Prompt chaining** splits the work into a **sequence of smaller prompts**, where the output of one step becomes the input of the next. Each step has one clear job, so each is simpler to get right and to test.'),
        FLOW(['Extract the facts'], ['Analyse them'], ['Draft the answer'], ['Check against the facts']),
      ],
      mc(
        'q4',
        'What is the main advantage of splitting a complex task into a chain of prompts?',
        ['Each step has one clear job, so it is easier to write, test and debug, and failures can be located', 'You can see which step went wrong and fix only that one.'],
        [
          ['It always costs less than a single prompt', 'More calls often cost more. The gain is reliability and clarity.'],
          ['It removes the need for any instructions', 'Each step still needs instructions.'],
          ['It makes the model larger', 'The model is unchanged.'],
        ],
      ),
      { goDeeper: [TUTORIAL_C, ANTHROPIC_CHAIN] },
    ),
    piece(
      'A chain in code',
      [
        P('A chain is ordinary code: a few functions that each call the model once, plus checks between them. You can add validation, retries and logging at each handoff, run independent steps **in parallel**, and use a **cheaper model** for easy steps.'),
        CODE('def answer_ticket(ticket):\n    facts = extract_facts(ticket)         # step 1\n    plan = decide_action(facts)           # step 2\n    draft = write_reply(facts, plan)      # step 3\n    return check_reply(draft, facts)      # step 4'),
      ],
      arrange(
        'q5',
        'Put the steps of a "summarise, then translate" chain in order.',
        [
          [0, 'Receive the long English document'],
          [0, 'Prompt 1: summarise it in five sentences'],
          [0, 'Validate that the summary is not empty'],
          [0, 'Prompt 2: translate the summary to Spanish'],
          [0, 'Return the Spanish summary'],
        ],
        {
          solution: 'Receive, summarise, validate, translate, return',
          correct: 'Yes. The second prompt takes the first one\'s output as its input, and the validation between them stops bad data from travelling on.',
          wrong: 'Each step needs the output of the one before it, and the check goes between the two prompts.',
        },
      ),
    ),
    piece(
      'When to chain and when not to',
      [
        P('Chain when a task has **distinct stages**, needs a **check between stages**, or when a single prompt keeps failing on one part. Do not chain just because you can: every extra call adds **latency, cost and a new place to fail**. Start with one good prompt, and split only when testing shows a reason to.'),
        TABLE(
          ['Situation', 'Chain?'],
          ['A simple classification', 'No: one prompt is enough'],
          ['Extract data, then compute, then explain', 'Yes: distinct stages'],
          ['Draft a long report that must follow a strict outline', 'Yes: outline, sections, review'],
        ),
      ],
      mc(
        'q6',
        'Your single prompt works well in 95% of tests. A teammate wants to split it into five prompts. What is a sensible approach?',
        ['Keep the single prompt, and split only the specific part that fails, since every extra call adds cost, delay and failure points', 'Chain where it solves a measured problem.'],
        [
          ['Always split everything, for elegance', 'Splitting without a reason adds complexity.'],
          ['Delete the prompt and start again', 'A 95% prompt is a good baseline.'],
          ['Chain only after the product launches', 'Plan for the failures you can see now.'],
        ],
      ),
    ),
  ],
  summary: [
    'Give the model permission to say it does not know, with an exact phrase to use.',
    'Quote first, then answer from the quotes, and let your code check that the quotes exist in the source.',
    'Ground answers in retrieved text, ask for citations, use tools for facts, and verify with a second pass.',
    'Chain prompts when a task has distinct stages that need checks between them, and avoid chaining without a reason.',
  ],
  goDeeper: [TUTORIAL_H, TUTORIAL_C, ANTHROPIC_CHAIN],
})
