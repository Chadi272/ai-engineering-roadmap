import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const TRL = { label: 'Hugging Face TRL documentation', url: 'https://huggingface.co/docs/trl/index' }
const UNSLOTH = { label: 'Unsloth: fast fine-tuning with low memory (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }
const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }
const DEEPEVAL = { label: 'deepeval: LLM evaluation framework (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'ft-tools-eval',
  title: 'Running and evaluating a fine-tune',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 8,
  pieces: [
    piece(
      'The tools you will meet',
      [
        P('You rarely write a training loop for this. The ecosystem has settled into a few layers, and you mostly provide data and configuration.'),
        TABLE(
          ['Layer', 'Examples', 'Role'],
          ['Trainers', 'TRL (SFTTrainer, DPOTrainer), Axolotl', 'Run the training from a config and a dataset'],
          ['PEFT', 'Hugging Face PEFT', 'LoRA and friends'],
          ['Speed and memory', 'Unsloth, bitsandbytes, Flash Attention', 'Faster steps, 4-bit loading'],
          ['Hosted', 'Provider fine-tuning APIs', 'Upload data, get a model, no infrastructure'],
          ['Serving', 'vLLM, TGI, Ollama, provider endpoints', 'Run the result efficiently'],
        ),
        NOTE('Hosted fine-tuning is the fastest way to find out whether fine-tuning helps at all: no GPU, no environment, just data in and a model out. Check what the provider does with your data first.'),
      ],
      mc(
        'q1',
        'You want to test whether fine-tuning helps your task, with no GPU and minimal setup. What is the quickest route?',
        ['A hosted fine-tuning API: upload the prepared dataset and evaluate the returned model', 'It answers the "does this help?" question without any infrastructure work.'],
        [
          ['Build a multi-GPU training cluster first', 'A large investment before knowing whether the approach helps.'],
          ['Write a custom training loop from scratch', 'Unnecessary, and slow to get right.'],
          ['Skip the data preparation and train on raw logs', 'Data quality decides the result, so it cannot be skipped.'],
        ],
      ),
      { goDeeper: [TRL, UNSLOTH] },
    ),
    piece(
      'A training run, in configuration',
      [
        P('A typical supervised run with TRL amounts to: load the model (maybe in 4-bit), attach a LoRA config, point at the dataset, set the hyperparameters, and train. Everything interesting is in the settings and the data.'),
        CODE('trainer = SFTTrainer(\n    model=model,                 # possibly 4-bit loaded\n    peft_config=lora_config,     # r=16, alpha=32, all-linear\n    train_dataset=train_ds,\n    eval_dataset=val_ds,\n    args=SFTConfig(\n        num_train_epochs=2,\n        learning_rate=2e-4,\n        per_device_train_batch_size=4,\n        gradient_accumulation_steps=4,\n        warmup_ratio=0.03,\n        logging_steps=10,\n        eval_strategy="steps",\n    ),\n)\ntrainer.train()'),
        P('**Gradient accumulation** is worth understanding: it adds up gradients over several small batches before updating, so you get the stability of a large batch while only ever holding a small one in memory.'),
      ],
      predict(
        'q2',
        'With a per-device batch size of 4, gradient accumulation of 4, and 2 GPUs, what does this print for the effective batch size?',
        'per_device, accum, gpus = 4, 4, 2\nprint(per_device * accum * gpus)',
        ['32', 'The optimizer sees an effective batch of 32 examples per update, while memory only ever holds 4 per device.'],
        [
          ['8', 'The accumulation steps multiply, so all three factors count.'],
          ['16', 'That leaves out one of the three factors.'],
          ['4', 'That is the per-device batch size only.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Watching a run',
      [
        P('While it trains, watch the **validation loss**, not the training loss. The training loss will keep falling as the model memorises. The pattern to look for:'),
        TABLE(
          ['Pattern', 'Meaning', 'Action'],
          ['Both losses fall', 'Healthy learning', 'Continue'],
          ['Training falls, validation rises', 'Overfitting', 'Stop, keep the best checkpoint, add data or reduce epochs'],
          ['Neither moves', 'Learning rate too low, or data or format broken', 'Check the formatting, then raise the learning rate'],
          ['Loss becomes nan', 'Learning rate too high, or numeric instability', 'Lower the learning rate'],
        ),
        NOTE('Save checkpoints and keep the one with the best validation loss, not the last one. The final epoch is frequently worse than an earlier one.'),
      ],
      mc(
        'q3',
        'Training loss keeps falling while validation loss has risen for the last three evaluations. What should you do?',
        ['Stop and keep the checkpoint with the lowest validation loss, then reduce epochs or add more varied data', 'That gap is overfitting, and the later checkpoints are worse on new data.'],
        [
          ['Train longer, since the training loss is still improving', 'That deepens the memorisation.'],
          ['Raise the learning rate to escape it', 'That does not address overfitting.'],
          ['Switch to the training loss as your metric', 'The training loss cannot reveal generalisation.'],
        ],
      ),
    ),
    piece(
      'The evaluation that actually matters',
      [
        P('A loss number does not tell you whether the product got better. Evaluate on the **task**, against a held-back set the training never touched, and always **compare against the baselines**:'),
        FLOW(['Base model with your best prompt'], ['Base model with prompt + few-shot examples'], ['Base model with retrieval, if relevant'], ['Your fine-tuned model'], ['Compare on the same test set']),
        P('A fine-tune that does not beat a well-written prompt is not a success, however good its loss curve looked.'),
      ],
      mc(
        'q4',
        'Your fine-tuned model scores 88% on the test set. What do you need before calling it a success?',
        ['The score of the base model with your best prompt (and with few-shot examples) on the same test set, to see whether the fine-tune actually added anything', 'A number means nothing without the baseline it must beat.'],
        [
          ['Nothing: 88% is clearly good', '88% may be worse than a simple prompt, or far below what the task needs.'],
          ['A larger model to compare parameter counts', 'Size is not the comparison that matters.'],
          ['The training loss at the final step', 'It says nothing about task quality.'],
        ],
      ),
    ),
    piece(
      'Check for regressions',
      [
        P('Fine-tuning can make the target task better and **other things worse**, which is called **catastrophic forgetting**. A model tuned to emit terse labels may become unable to hold a conversation. So keep a small **regression set** of general tasks the model handled before (instruction following, basic reasoning, multilingual replies if you need them, refusals) and run it every time.'),
      ],
      predict(
        'q5',
        'A fine-tune raises the target task from 0.71 to 0.89, but a general regression set falls from 0.82 to 0.55. What does this print for the two changes?',
        'target = 0.89 - 0.71\ngeneral = 0.55 - 0.82\nprint(round(target, 2), round(general, 2))',
        ['0.18 -0.27', 'The target improved by 18 points, but general ability fell by 27. Without the regression set, only the good news would have been visible.'],
        [
          ['0.18 0.27', 'The general score fell, so the change is negative.'],
          ['-0.18 -0.27', 'The target score rose.'],
          ['0.89 0.55', 'Those are the new scores, not the changes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The leak that invalidates everything',
      [
        P('The single most common way a fine-tuning evaluation lies: **test examples that also appeared in training**. The model recites them, the score looks wonderful, and production is a disappointment. Split before any augmentation, and check for near-duplicates, not just exact ones.'),
      ],
      fixbug(
        'q6',
        'The fine-tuned model scores 99% on the test set but fails in production. Find the faulty line, then pick the fix.',
        [
          [0, 'examples = load_examples()'],
          [0, 'examples = augment(examples)      # paraphrases each example 3 times'],
          [0, 'train, test = split(examples, 0.9)'],
          [0, 'train_model(train); evaluate(test)'],
        ],
        2,
        'train, test = split(examples, 0.9); train = augment(train)',
        [
          ['examples = augment(examples) twice', 'More augmentation before the split makes the leak worse.'],
          ['train, test = split(examples, 0.5)', 'A different ratio does not stop paraphrases of the same example appearing on both sides.'],
          ['evaluate(train)', 'Evaluating on the training set measures memorisation directly.'],
        ],
        {
          lineWhy: { 1: 'Loading the examples is fine.', 3: 'Splitting is right, but it happens too late to be safe.', 4: 'Training and evaluating is the right shape, on a clean split.' },
          correct: 'Augmenting before the split puts paraphrases of the same example into both training and test, so the test measures recall of things the model has effectively seen. Split first, then augment only the training side.',
        },
      ),
    ),
    piece(
      'Treat the model as a versioned artefact',
      [
        P('Finally, a fine-tune is something you **own and maintain**. Record, for every run: the base model and its exact version, the dataset version, the hyperparameters, the evaluation scores (target and regression), and the serving configuration. When the base model is deprecated or the task shifts, you will repeat this, and the record is what makes the repeat cheap instead of archaeological.'),
        TABLE(
          ['Record', 'Why you will want it'],
          ['Base model and version', 'Adapters are tied to one exact base'],
          ['Dataset version and build script', 'To reproduce or extend the data'],
          ['Hyperparameters', 'To repeat a good run'],
          ['Scores on target and regression sets', 'To know whether the next run is better'],
          ['Serving precision and merge decision', 'Because quality depends on it'],
        ),
      ],
      mc(
        'q7',
        'Six months later, the provider deprecates the base model your adapter was trained on. What makes retraining straightforward?',
        ['Having the dataset, its build script, the hyperparameters and the evaluation sets recorded, so the run can be repeated on a new base and compared', 'A fine-tune is maintainable only if its inputs were kept.'],
        [
          ['Nothing is needed, since adapters work on any base model', 'An adapter is tied to the exact base it was trained on.'],
          ['The old merged model file alone', 'Without the data, you cannot retrain on a new base.'],
          ['Asking the model to describe its own training', 'It has no such knowledge.'],
        ],
      ),
    ),
  ],
  summary: [
    'Trainers (TRL, Axolotl) plus PEFT and memory tools handle the mechanics, and hosted APIs are the fastest way to test whether fine-tuning helps at all.',
    'Effective batch size is per-device batch × accumulation steps × devices. Watch validation loss, not training loss, and keep the best checkpoint.',
    'Evaluate the task on a held-back set against real baselines (best prompt, few-shot, retrieval), and keep a regression set to catch lost general ability.',
    'Split before augmenting to avoid leakage, and record the base version, dataset, hyperparameters and scores, because you will retrain.',
  ],
  goDeeper: [TRL, UNSLOTH, PEFT, DEEPEVAL],
})
