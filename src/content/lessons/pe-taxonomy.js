import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report, a systematic survey (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }
const GUIDE = { label: 'Prompt Engineering Guide (techniques)', url: 'https://www.promptingguide.ai/techniques' }
const TUTORIAL = { label: 'Anthropic prompt engineering tutorial (folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial' }

export default lesson({
  id: 'pe-taxonomy',
  title: 'A map of prompting techniques',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Why a map helps',
      [
        P('There are dozens of named prompting techniques, and new ones appear every month. You do not need to memorise names, but a **map** helps you recognise a technique when you meet it, and choose the right tool for a problem. The Prompt Report, a large survey, grouped them into families. This lesson uses a simplified version of that idea.'),
        TABLE(
          ['Family', 'Idea', 'Examples'],
          ['In-context learning', 'Teach by examples in the prompt', 'Zero-shot, few-shot, example selection'],
          ['Thought generation', 'Make the model write reasoning', 'Chain of thought, step-back'],
          ['Decomposition', 'Break a problem into parts', 'Least-to-most, plan and solve, prompt chaining'],
          ['Ensembling', 'Combine several answers', 'Self-consistency, voting'],
          ['Self-criticism', 'The model checks or improves its own work', 'Self-refine, verification'],
          ['Tools and retrieval', 'Bring in outside knowledge or actions', 'RAG, ReAct, tool use'],
        ),
      ],
      mc(
        'q1',
        'You remember reading about "self-consistency". Which family from the map does it belong to?',
        ['Ensembling: it samples several answers and takes the majority', 'It combines several reasoning paths into one result.'],
        [
          ['In-context learning', 'That family is about examples in the prompt.'],
          ['Tools and retrieval', 'Self-consistency does not call tools.'],
          ['Decomposition', 'That family splits a problem into smaller parts.'],
        ],
      ),
      { goDeeper: [REPORT, GUIDE] },
    ),
    piece(
      'Match the problem to the technique',
      [
        P('Start from the **failure** you see, not from a technique name:'),
        TABLE(
          ['Symptom', 'Try'],
          ['Wrong format or tone', 'Clearer instructions, few-shot examples'],
          ['Wrong answers on multi-step problems', 'Chain of thought, decomposition'],
          ['Inconsistent answers between runs', 'Lower temperature, self-consistency'],
          ['Invented facts', 'Retrieval, citations, "say I do not know"'],
          ['Task too big for one prompt', 'Prompt chaining'],
          ['Needs live or exact data', 'Tool use'],
          ['Output breaks your parser', 'Structured outputs, validation and retries'],
        ),
      ],
      mc(
        'q2',
        'A model answers multi-step logistics questions inconsistently, and often skips a step. Which technique is the best first attempt?',
        ['Ask it to reason step by step and decompose the problem into stages', 'Reasoning and decomposition address skipped steps directly.'],
        [
          ['Lower the maximum number of tokens', 'That would cut off reasoning instead of improving it.'],
          ['Add a long list of unrelated facts to the prompt', 'Irrelevant text distracts the model.'],
          ['Switch to uppercase letters', 'Capitalisation has no effect on logic.'],
        ],
      ),
    ),
    piece(
      'Cost of techniques',
      [
        P('Every technique has a **price**: tokens, latency, or complexity. Rough ordering from cheapest to most expensive:'),
        FLOW(['Clearer instructions', 'free'], ['Few-shot examples', 'a few hundred tokens'], ['Chain of thought', 'many output tokens'], ['Self-consistency', 'several full runs'], ['Chains and agents', 'many calls']),
        NOTE('Always try the cheap options first, and measure each one. A technique that adds 5 points of accuracy for 5 times the cost may not be worth it.'),
      ],
      predict(
        'q3',
        'A single call costs $0.002. Self-consistency makes 5 calls per question, and you handle 10,000 questions a day. What does this print for the daily cost in dollars?',
        'cost_per_call = 0.002\ncalls_per_question = 5\nquestions = 10_000\nprint(round(cost_per_call * calls_per_question * questions, 2))',
        ['100.0', '0.002 × 5 × 10,000 = $100 per day, which is five times the cost of a single call per question ($20).'],
        [
          ['20.0', 'That is the cost with one call per question.'],
          ['10.0', 'That multiplies by the wrong numbers.'],
          ['500.0', 'That is five times too much.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Evaluate, do not guess',
      [
        P('"This technique is state of the art" tells you little about **your** task. The only reliable way to choose is to **measure**: build a small test set of realistic inputs with expected outputs, run each prompt variant on it, and compare accuracy, cost and latency. Keep the results, and re-run them whenever you change the model, because a technique that helped one model may not help the next.'),
        CODE('for name, prompt in variants.items():\n    score = evaluate(prompt, test_set)   # accuracy on saved examples\n    print(name, score)'),
      ],
      mc(
        'q4',
        'A blog post claims a technique improves accuracy by 20%. What should you do before adopting it?',
        ['Test it on your own task with a saved test set, and compare it with your current prompt, including cost', 'Results on someone else\'s task and model may not transfer.'],
        [
          ['Adopt it immediately because it is published', 'Published gains may not apply to your data or model.'],
          ['Ignore all published techniques', 'They are useful ideas to test. Measure them.'],
          ['Ask the model whether it works', 'The model\'s opinion is not a measurement.'],
        ],
      ),
    ),
    piece(
      'Prompts, retrieval, fine-tuning',
      [
        P('Prompting is the cheapest tool, but not the only one. When a prompt cannot supply the missing knowledge, use **retrieval (RAG)**. When it cannot reach the behaviour or style you need, even with examples, consider **fine-tuning**. The next topics in this module cover both. A useful order of attack is: **better prompt, then retrieval, then fine-tuning**, moving on only when the earlier step has been measured and found lacking.'),
        TABLE(
          ['Problem', 'Reach for'],
          ['The model lacks your private or recent facts', 'Retrieval (RAG)'],
          ['The model must follow a very specific style or format at scale', 'Examples, then fine-tuning'],
          ['The model is correct but too slow or expensive', 'A smaller model, caching, fine-tuning a small model'],
        ),
      ],
      mc(
        'q5',
        'A model keeps getting your company\'s product prices wrong. Which tool addresses the root cause?',
        ['Retrieval: fetch the current price list and put it in the prompt, so the model reads facts instead of guessing', 'The problem is missing knowledge, which retrieval supplies.'],
        [
          ['A more polite system prompt', 'Tone does not supply the prices.'],
          ['Chain of thought', 'Reasoning cannot recover facts the model never had.'],
          ['A higher temperature', 'More randomness makes wrong numbers more likely.'],
        ],
      ),
    ),
    piece(
      'Habits that last',
      [
        P('Techniques will change, but the habits that make prompts good stay the same: **be clear and specific**, **separate data from instructions**, **show examples where words fail**, **let the model reason before answering**, **ask for a checkable format**, **give a way to say "I do not know"**, **split big tasks**, and **measure on a test set**. If you remember only one, remember the last.'),
      ],
      mc(
        'q6',
        'If you could keep only one prompting habit, which one gives you the ability to improve all the others reliably?',
        ['Measuring prompts on a saved test set', 'You cannot tell whether any change helped unless you measure it.'],
        [
          ['Using more exclamation marks', 'Emphasis does not make prompts better.'],
          ['Writing the longest prompt possible', 'Length is not quality.'],
          ['Changing the prompt every time you see a failure, without checking others', 'Fixing one case can break others, which is why measuring matters.'],
        ],
      ),
    ),
  ],
  summary: [
    'Prompting techniques fall into families: in-context learning, thought generation, decomposition, ensembling, self-criticism, and tools or retrieval.',
    'Pick techniques from the failure you observe, and try the cheap ones first. Each technique costs tokens, time or complexity.',
    'Measure on a saved test set, because published gains may not transfer to your task or model.',
    'Order of attack: better prompt, then retrieval for missing facts, then fine-tuning for behaviour that prompts cannot reach.',
  ],
  goDeeper: [REPORT, GUIDE, TUTORIAL],
})
