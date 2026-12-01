import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const TRL = { label: 'Hugging Face TRL documentation: supervised fine-tuning', url: 'https://huggingface.co/docs/trl/sft_trainer' }
const UNSLOTH = { label: 'Unsloth: dataset formats and notebooks (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }
const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }

export default lesson({
  id: 'ft-data',
  title: 'Preparing fine-tuning data',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 7,
  pieces: [
    piece(
      'The model copies your examples exactly',
      [
        P('A fine-tune does not learn what you **meant**. It learns the pattern in what you **gave it**. If a tenth of your examples are chatty, the model will sometimes be chatty. If two examples disagree about the right label for the same situation, the model learns to be inconsistent. If every example happens to start "Certainly!", every answer will.'),
        P('So the first job is not collecting data. It is **deciding exactly what the right output looks like**, writing that down, and making every example obey it.'),
        NOTE('A useful test: give your written specification and ten inputs to a colleague. If their outputs differ from yours, the specification is not ready, and neither is the data.'),
      ],
      mc(
        'q1',
        'Half your examples answer in one sentence, and half in three paragraphs. What does the fine-tuned model learn?',
        ['To vary unpredictably between short and long answers, because both patterns were taught as correct', 'The model reproduces the mixture it was shown.'],
        [
          ['To always answer in one sentence', 'Both lengths were reinforced, so neither dominates.'],
          ['To average them into two paragraphs', 'It learns a distribution of behaviours, not an average length.'],
          ['Nothing: length is ignored during training', 'Every token of the output is part of the training signal.'],
        ],
      ),
      { goDeeper: [TRL] },
    ),
    piece(
      'The usual format',
      [
        P('Supervised fine-tuning data is a list of **conversations**, most often stored as JSON Lines, with one example per line. Each example holds the messages, and the **assistant message is the target** the model learns to produce. The system message can carry the same instructions you will use at run time.'),
        CODE('{"messages": [\n  {"role": "system", "content": "You classify support tickets."},\n  {"role": "user", "content": "My parcel never arrived."},\n  {"role": "assistant", "content": "delivery"}\n]}'),
        P('Crucially, the loss is usually computed **only on the assistant tokens**, so the model learns to produce the answer, not to reproduce the question.'),
      ],
      predict(
        'q2',
        'This counts the examples in a JSON Lines file held in a string. What does this print?',
        'import json\ndata = \'{"messages": [1]}\\n{"messages": [2]}\\n{"messages": [3]}\\n\'\nrows = [json.loads(line) for line in data.splitlines() if line.strip()]\nprint(len(rows))',
        ['3', 'Each non-empty line is one JSON object, so the file holds three training examples.'],
        [
          ['1', 'JSON Lines holds one object per line, not one object for the whole file.'],
          ['4', 'There are three objects. `splitlines()` does not add an extra entry for the trailing newline.'],
          ['9', 'The count is of examples, not of characters or values.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Match the run-time prompt',
      [
        P('The single most common cause of a disappointing fine-tune: the **training format differs from the production format**. If you train with a system prompt and production sends none, or you train on raw text and production uses the chat template, the model sees an unfamiliar shape and behaves worse than before training.'),
      ],
      fixbug(
        'q3',
        'A fine-tuned classifier performs worse in production than the base model did. Find the faulty line, then pick the fix.',
        [
          [0, '# training examples'],
          [0, 'train = {"messages": [{"role": "system", "content": SYSTEM_PROMPT}, user_msg, answer]}'],
          [0, '# production call'],
          [0, 'response = client.chat(messages=[user_msg])'],
        ],
        4,
        'response = client.chat(messages=[{"role": "system", "content": SYSTEM_PROMPT}, user_msg])',
        [
          ['train = {"messages": [user_msg, answer]}', 'Dropping the system prompt from training is one way to make them match, but it throws away the instructions that help the model, and requires retraining.'],
          ['response = client.chat(messages=[answer])', 'That sends the answer as the input, which makes no sense.'],
          ['response = client.chat(messages=[user_msg], temperature=0)', 'Temperature does not restore the missing system prompt.'],
        ],
        {
          lineWhy: { 1: 'A comment.', 2: 'The training example is well formed.', 3: 'A comment.' },
          correct: 'Training included a system prompt and production omitted it, so the input shape at run time differed from everything the model was trained on. Keep the two identical, down to the wording.',
        },
      ),
    ),
    piece(
      'How much data, and of what kind',
      [
        P('Rough guidance, which depends heavily on the task:'),
        TABLE(
          ['Goal', 'Typical examples needed'],
          ['A fixed output format or a simple style', '50 to a few hundred'],
          ['A narrow classification or extraction task', 'A few hundred to a few thousand'],
          ['A rich voice across varied requests', 'A few thousand'],
          ['Teaching a genuinely new capability', 'Tens of thousands, and probably the wrong approach'],
        ),
        P('**Diversity matters more than volume.** A thousand near-identical examples teach less than two hundred that cover the real range of inputs: short and long, polite and angry, well formed and messy, and the awkward edge cases you want handled a particular way.'),
      ],
      mc(
        'q4',
        'You have 5,000 examples, but 4,000 of them are variations of the same three requests. What is the likely result?',
        ['The model becomes excellent on those three requests and weak on everything else, so pruning duplicates and adding variety would help more than adding volume', 'Coverage of the real input range is what generalises.'],
        [
          ['It will generalise better than a varied set, because of the repetition', 'Repetition narrows the model rather than broadening it.'],
          ['Volume alone guarantees a good fine-tune', 'Redundant volume adds cost without coverage.'],
          ['Duplicates are automatically removed by the trainer', 'Nothing removes them unless you do.'],
        ],
      ),
    ),
    piece(
      'Where examples come from',
      [
        P('Four sources, usually combined:'),
        TABLE(
          ['Source', 'Strength', 'Risk'],
          ['Your production logs, corrected by people', 'Real inputs, real distribution', 'Needs review, and may contain personal data'],
          ['Written by experts', 'Highest quality, exactly the behaviour you want', 'Slow and expensive'],
          ['Generated by a stronger model, then reviewed', 'Fast and cheap to scale', 'Copies the stronger model\'s quirks and errors; check the provider\'s terms'],
          ['Existing documents turned into pairs', 'Already available', 'Often needs heavy reshaping'],
        ),
        NOTE('Whatever the source, **a person reviews a sample**. Generated data that nobody checked is the fastest way to bake a subtle error into a model.'),
      ],
      mc(
        'q5',
        'You generate 2,000 examples with a stronger model. What is the essential next step?',
        ['Have a person review a random sample, fix or drop the bad ones, and look for systematic errors the generator repeated', 'Unreviewed synthetic data teaches the generator\'s mistakes.'],
        [
          ['Train immediately, since the stronger model is reliable', 'Even strong models make consistent, invisible mistakes.'],
          ['Generate 20,000 more to drown out the errors', 'More of the same errors makes them stronger.'],
          ['Use them as the evaluation set as well', 'Then errors in the data would also corrupt your measurements.'],
        ],
      ),
    ),
    piece(
      'Split, clean and protect',
      [
        P('Before training, do the unglamorous work. **Deduplicate** (near-duplicates too, or the test set leaks into training). **Split** into training, validation and test **before** any augmentation or oversampling. Remove **personal data** you are not allowed to train on, since whatever is in the weights cannot be deleted later. Record the **version** of the dataset alongside the model, so a result can be reproduced.'),
      ],
      predict(
        'q6',
        'A dataset of 1,000 examples is split 80/10/10. What does this print for the three sizes?',
        'n = 1000\ntrain = int(n * 0.8)\nval = int(n * 0.1)\ntest = n - train - val\nprint(train, val, test)',
        ['800 100 100', '800 for training, 100 for validation during training, and 100 held back untouched for the final measurement.'],
        [
          ['1000 0 0', 'Training on everything leaves no way to measure the result.'],
          ['800 200 0', 'A validation set is not a substitute for a held-back test set, because it is used while tuning.'],
          ['100 100 800', 'The large portion is for training.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'The model copies the pattern in your examples exactly, so write the output specification first and make every example obey it.',
    'Store examples as chat conversations (JSON Lines), with the assistant message as the target, and make the training format identical to the production format.',
    'Diversity beats volume: a few hundred varied examples outperform thousands of near-duplicates.',
    'Review sampled data by hand, deduplicate, split before augmenting, strip personal data, and version the dataset with the model.',
  ],
  goDeeper: [TRL, UNSLOTH, PEFT],
})
