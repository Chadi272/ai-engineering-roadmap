import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const DPO = { label: 'Rafailov et al. 2023: Direct Preference Optimization (PDF in your folder)', local: '04_Generative_AI/pdfs/Rafailov_2023_DPO.pdf' }
const TRL = { label: 'Hugging Face TRL documentation: DPO trainer', url: 'https://huggingface.co/docs/trl/dpo_trainer' }
const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }

export default lesson({
  id: 'ft-dpo',
  title: 'Preference tuning and DPO',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 7,
  pieces: [
    piece(
      'When there is no single right answer',
      [
        P('Supervised fine-tuning needs **one correct output** per input. That works for classification and extraction. But for "write a reply to this angry customer", there is no single right answer, and there are many wrong-feeling ones. What you can say is: **this reply is better than that one**.'),
        P('**Preference tuning** trains on exactly that. Each example is a prompt with a **chosen** and a **rejected** response, and the model learns to make the chosen kind more likely and the rejected kind less likely.'),
        TABLE(
          ['Data for SFT', 'Data for preference tuning'],
          ['prompt → the ideal answer', 'prompt → (better answer, worse answer)'],
          ['Teaches what to say', 'Teaches what to prefer, including what to avoid'],
        ),
      ],
      mc(
        'q1',
        'Which task is better served by preference data than by a single ideal answer?',
        ['Choosing the tone and judgement of a customer reply, where many answers are acceptable but some are clearly better', 'Comparisons capture quality that is hard to pin to one correct output.'],
        [
          ['Extracting an invoice total from text', 'There is one correct number, so supervised data fits.'],
          ['Classifying a ticket into three labels', 'The right label is a single correct output.'],
          ['Converting a date to ISO format', 'There is exactly one right answer.'],
        ],
      ),
      { goDeeper: [DPO, TRL] },
    ),
    piece(
      'What DPO does differently',
      [
        P('Classic **RLHF** trains a separate **reward model** on the comparisons, then uses reinforcement learning to push the language model towards high reward. That is three models and a delicate training loop. **DPO** proves you can skip the middle: it derives a **single loss function** over the preference pairs that achieves the same objective, trained like ordinary supervised learning.'),
        TABLE(
          ['', 'RLHF', 'DPO'],
          ['Reward model', 'Trained separately', 'Not needed'],
          ['Training loop', 'Reinforcement learning (PPO)', 'Standard gradient descent on a loss'],
          ['Models in memory', 'Policy, reference, reward (and a critic)', 'Policy and reference'],
          ['Stability', 'Sensitive to tuning', 'Much easier to get working'],
        ),
        NOTE('That simplification is why DPO became the default for open models: a small team can run it, where a full RLHF pipeline needs real infrastructure.'),
      ],
      mc(
        'q2',
        'What does DPO remove compared with classic RLHF?',
        ['The separate reward model and the reinforcement learning loop, replacing them with one supervised-style loss on the preference pairs', 'Fewer moving parts, the same goal.'],
        [
          ['The need for preference data', 'DPO is trained on preference pairs.'],
          ['The need for a pretrained base model', 'It starts from an instruction-tuned model.'],
          ['The need for evaluation', 'Evaluation is still essential.'],
        ],
      ),
    ),
    piece(
      'The reference model and beta',
      [
        P('DPO keeps a **frozen copy** of the starting model, called the **reference**. The loss compares how much **more** likely the chosen response became, relative to the reference, against how much more likely the rejected one became. A parameter **beta** controls how far the trained model is allowed to drift from the reference: a **small beta** permits large changes, and a **large beta** keeps it close.'),
        CODE('# conceptually, per pair\nmargin = (logp_chosen - ref_logp_chosen) - (logp_rejected - ref_logp_rejected)\nloss = -log(sigmoid(beta * margin))'),
        P('The reference anchor is what stops the model from wandering off and losing its general ability while chasing the preference signal.'),
      ],
      predict(
        'q3',
        'For one pair, the chosen response became more likely by 0.8 (in log terms, relative to the reference) and the rejected one by 0.3. With beta = 0.1, what does this print for the margin and the loss?',
        'import math\nmargin = 0.8 - 0.3\nbeta = 0.1\nloss = -math.log(1 / (1 + math.exp(-beta * margin)))\nprint(margin, round(loss, 4))',
        ['0.5 0.6685', 'The margin is positive, which is the direction we want, and the loss is below log(2) = 0.693, the value at a margin of zero.'],
        [
          ['1.1 0.6385', 'The margin is the difference, not the sum.'],
          ['0.5 0.693', '0.693 is the loss at a margin of exactly zero. A positive margin gives slightly less.'],
          ['0.5 0.0500', 'The loss passes the scaled margin through a sigmoid and a negative logarithm.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where the pairs come from',
      [
        P('Preference pairs are usually built in one of these ways:'),
        TABLE(
          ['Source', 'How it works'],
          ['Human comparison', 'Generate two responses, a person picks the better one'],
          ['Production feedback', 'Thumbs up and down, edits users made to a draft, or the reply an agent actually sent'],
          ['AI feedback (RLAIF)', 'A stronger model judges which response is better, against written criteria'],
          ['Rule-based', 'For checkable tasks: the response that passes the tests is chosen'],
        ),
        P('A particularly practical source: when a human **edits** the model\'s draft before sending it, the edited version is the chosen response and the original draft is the rejected one. That data appears for free in the course of doing the work.'),
      ],
      mc(
        'q4',
        'Your support agents edit AI-drafted replies before sending them. How can this become preference data?',
        ['The sent (edited) version is the chosen response and the original draft is the rejected one, for the same prompt', 'Real work produces the comparison with no extra labelling effort.'],
        [
          ['Both versions become chosen responses', 'Then the model would learn nothing about what to avoid.'],
          ['Only the draft is useful, since the model wrote it', 'The edit is precisely the signal of what was wrong.'],
          ['Edits cannot be used for training', 'They are among the most valuable training signals available.'],
        ],
      ),
    ),
    piece(
      'The order of training',
      [
        P('Preference tuning is a **polish step, not a starting point**. The model must already produce roughly the right kind of output, or the comparisons have nothing useful to sharpen. The standard pipeline is SFT first, then DPO on top, often with LoRA adapters at both stages.'),
      ],
      arrange(
        'q5',
        'Put the stages of building a custom assistant in order.',
        [
          [0, 'Start from an instruction-tuned base model'],
          [0, 'Supervised fine-tune on (prompt, ideal answer) examples'],
          [0, 'Collect preference pairs: better and worse responses'],
          [0, 'Run DPO using the fine-tuned model as the reference'],
          [0, 'Evaluate against the held-back set'],
        ],
        {
          solution: 'Base model, SFT, collect preferences, DPO, evaluate',
          correct: 'Yes. SFT establishes the behaviour, and DPO refines preferences on top of it. The SFT model becomes the reference for DPO.',
          wrong: 'Preference tuning sharpens behaviour that already exists, so supervised fine-tuning comes first, and evaluation comes last.',
        },
      ),
    ),
    piece(
      'What can go wrong',
      [
        P('Preference tuning has characteristic failure modes, and they are worth recognising before you see them in production:'),
        TABLE(
          ['Failure', 'Cause', 'Guard'],
          ['Reward hacking style', 'Judges preferred longer or more confident answers, so the model inflates everything', 'Control for length and confidence when collecting preferences'],
          ['Loss of general ability', 'Beta too small, so the model drifted far from the reference', 'Raise beta, and evaluate general tasks, not just the target behaviour'],
          ['Sycophancy', 'Judges preferred agreement', 'Include pairs where the better answer politely disagrees'],
          ['Over-refusal', 'Safety-flavoured preferences applied too broadly', 'Include pairs where the better answer helps, within the rules'],
        ),
        NOTE('Always evaluate a preference-tuned model on tasks it was **not** tuned for. A model that got better at tone and worse at everything else is not an improvement.'),
      ],
      mc(
        'q6',
        'After DPO, the model writes much longer answers and users complain about waffle. What is the likely cause?',
        ['The preference data favoured longer responses, so the model learned that length is what makes an answer better', 'Length is a classic hidden preference in comparison data.'],
        [
          ['Beta was too large, keeping it too close to the reference', 'That would produce too little change, not a new habit.'],
          ['DPO always makes answers longer', 'It learns whatever the data rewarded.'],
          ['The reference model was removed', 'A missing reference would cause drift, not specifically verbosity.'],
        ],
      ),
    ),
  ],
  summary: [
    'Preference tuning trains on (prompt, chosen, rejected) triples, which suits tasks where many answers are acceptable but some are better.',
    'DPO replaces RLHF\'s reward model and RL loop with a single supervised-style loss, keeping only a frozen reference model.',
    'Beta controls drift from the reference: small beta allows big changes, large beta stays close.',
    'Pairs come from human comparisons, production feedback (especially human edits), AI judges or rules. Run it after SFT, and watch for length inflation, sycophancy and loss of general ability.',
  ],
  goDeeper: [DPO, TRL, PEFT],
})
