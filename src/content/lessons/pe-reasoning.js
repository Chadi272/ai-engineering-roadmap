import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 6 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/06_Precognition_Thinking_Step_by_Step.ipynb' }
const WEI = { label: 'Wei et al. 2022: Chain-of-Thought Prompting', url: 'https://arxiv.org/abs/2201.11903' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }

export default lesson({
  id: 'pe-reasoning',
  title: 'Thinking step by step',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Models think by writing',
      [
        P('A model produces one token at a time, and has no hidden scratch paper: its only "thinking" is the tokens it writes. If you force it to answer a hard question in one token, it has to leap straight to the result. If you let it **write out its reasoning first**, each step becomes context for the next, and the final answer is far more reliable. This is **chain-of-thought (CoT)** prompting.'),
        CODE('Question: A shop sells pens at 3 for $2. How much do 12 pens cost?\n\nThink step by step, then give the answer.'),
      ],
      mc(
        'q1',
        'Why does asking a model to reason step by step often improve its answers on multi-step problems?',
        ['The intermediate steps are written as tokens, so each step can build on the earlier ones instead of jumping straight to a final answer', 'Writing out the reasoning gives the model working space.'],
        [
          ['It makes the model run longer on the GPU, which makes it smarter', 'Time alone does not help. The useful part is the written steps.'],
          ['It unlocks hidden internet access', 'There is no such effect.'],
          ['It guarantees the answer is correct', 'Reasoning improves accuracy, but does not guarantee it.'],
        ],
      ),
      { goDeeper: [TUTORIAL, WEI] },
    ),
    piece(
      'Reasoning before the answer, not after',
      [
        P('Order matters. If the model writes its answer first and then its explanation, the "reasoning" is only a justification of a guess. Ask for the **thinking first, the answer last**. The usual pattern is to place the reasoning in one tag and the answer in another.'),
        CODE('Think through the problem inside <thinking> tags.\nThen give only the final result inside <answer> tags.'),
      ],
      mc(
        'q2',
        'You ask for "the answer, then an explanation". Why is this weaker than "reasoning, then the answer"?',
        ['The answer is produced before any reasoning has been written, so the explanation merely defends it', 'The reasoning can only help the answer if it comes first.'],
        [
          ['Explanations always lower accuracy', 'Explanations are useful. The problem is their position.'],
          ['The model cannot write after the answer', 'It can, but it cannot change an answer it already wrote.'],
          ['There is no difference', 'Order changes what the model has available when answering.'],
        ],
      ),
    ),
    piece(
      'Extracting the answer',
      [
        P('Your code usually wants the final answer, not the reasoning. Ask for the answer in its own tag and **extract it**. Keep the reasoning for logging and debugging, since it tells you why a wrong answer happened.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'import re\nreply = "<thinking>3 pens cost 2, so 12 pens is 4 groups of 3: 4 x 2 = 8.</thinking><answer>8</answer>"\nprint(re.search(r"<answer>(.*?)</answer>", reply, re.S).group(1))',
        ['8', 'The pattern captures only what sits inside the answer tag. The reasoning stays in its own tag.'],
        [
          ['4', 'That is an intermediate number (the number of groups) inside the thinking tag.'],
          ['<answer>8</answer>', 'The group captures the text between the tags, without the tags.'],
          ['3 pens cost 2, so 12 pens is 4 groups of 3: 4 x 2 = 8.', 'That is the content of the thinking tag.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When it helps, and when it does not',
      [
        P('Step-by-step reasoning shines on **maths, logic puzzles, multi-constraint planning, code analysis** and anything with several dependent steps. It adds little to **simple lookups, classification with obvious cues, or style tasks**, and it costs extra tokens (money and time). Match the effort to the task.'),
        TABLE(
          ['Task', 'Reasoning helps?'],
          ['A word problem with several steps', 'Yes'],
          ['Choosing the right fix from a stack trace', 'Yes'],
          ['"Is this email spam?" with obvious spam', 'Rarely'],
          ['Rewriting a sentence politely', 'No'],
        ),
      ],
      mc(
        'q4',
        'You classify short, clear support messages into three labels, thousands per hour. Should you ask for long step-by-step reasoning on every message?',
        ['Probably not: the task is simple, and long reasoning would add cost and latency for little gain, so test whether it helps', 'Use reasoning where it pays for itself.'],
        [
          ['Yes, always, because more thinking is always better', 'It costs tokens and time, and may not improve simple tasks.'],
          ['Yes, but only on the weekend', 'Time of week has nothing to do with it.'],
          ['No, because models cannot reason', 'They can reason in writing. It is just unnecessary here.'],
        ],
      ),
    ),
    piece(
      'Reasoning models and other ways to think longer',
      [
        P('Some models are trained to produce a long internal chain of reasoning **before** answering. With these **reasoning models**, you often need less hand-written "think step by step" prompting, and they may expose a setting for how much to think. Other techniques include **self-consistency** (sample several reasoning paths at a higher temperature and take the **majority answer**) and **verification** (ask the model to check its own answer, or check with code).'),
        NOTE('More thinking costs more tokens and time, and sometimes the visible reasoning is a summary of what the model did, so treat it as a debugging aid, not as proof.'),
      ],
      predict(
        'q5',
        'Self-consistency: five reasoning paths gave these answers. What does this print for the majority answer?',
        'from collections import Counter\nanswers = ["42", "41", "42", "42", "40"]\nprint(Counter(answers).most_common(1)[0][0])',
        ['42', 'The answer "42" appears three times, more often than any other, so it wins the vote.'],
        [
          ['41', 'That appears only once.'],
          ['40', 'That appears only once.'],
          ['3', 'That is the number of votes. The result is the answer itself.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Checking the work',
      [
        P('Reasoning can still go wrong, and a fluent chain of thought can make a mistake look convincing. For answers that matter, add an independent check: recompute with code, compare several samples, or ask a second pass to **verify against the source**. For arithmetic in particular, let a tool do the calculation.'),
      ],
      mc(
        'q6',
        'A model shows a long, confident chain of reasoning ending in a wrong sum. What is the best lesson?',
        ['Do not treat fluent reasoning as proof, and verify important results with code or a second check', 'A neat explanation does not guarantee a correct answer.'],
        [
          ['Longer reasoning is always correct', 'Length is not correctness.'],
          ['Reasoning is useless and should never be used', 'It helps often. It just needs verification for important results.'],
          ['The model was shy', 'Models do not feel shy. They generate plausible text.'],
        ],
      ),
    ),
  ],
  summary: [
    'A model "thinks" only through the tokens it writes, so letting it reason before answering helps on multi-step problems.',
    'Put the reasoning first and the answer last, in separate tags, and extract the answer in code.',
    'Reasoning helps maths, logic and planning, but costs tokens and rarely helps simple tasks.',
    'Self-consistency (majority vote) and independent checks make reasoning more reliable. Fluent reasoning is not proof.',
  ],
  goDeeper: [TUTORIAL, WEI, REPORT],
})
