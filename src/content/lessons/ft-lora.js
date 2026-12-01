import { CODE, FLOW, NOTE, P, TABLE, blank, lesson, mc, piece, predict, snippet } from '../kit.js'

const LORA = { label: 'Hu et al. 2021: LoRA, Low-Rank Adaptation of Large Language Models (PDF in your folder)', local: '04_Generative_AI/pdfs/Hu_2021_LoRA.pdf' }
const PEFT = { label: 'Hugging Face PEFT documentation: LoRA', url: 'https://huggingface.co/docs/peft/developer_guides/lora' }
const UNSLOTH = { label: 'Unsloth: LoRA notebooks (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }

export default lesson({
  id: 'ft-lora',
  title: 'LoRA',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 8,
  pieces: [
    piece(
      'Two thin matrices instead of one fat one',
      [
        P('**LoRA** (low-rank adaptation) works on each weight matrix you choose to adapt. Instead of changing the big matrix `W` of shape `(d_out, d_in)`, it adds a **product of two thin matrices**: `B` of shape `(d_out, r)` and `A` of shape `(r, d_in)`, where the **rank** `r` is small, such as 8 or 16.'),
        CODE('output = W @ x  +  (B @ A) @ x * (alpha / r)\n\n# W is frozen. Only A and B are trained.'),
        P('`A` starts with small random values and `B` starts at **zero**, so at the beginning `B @ A` is zero and the model behaves exactly like the base model. Training then grows the adjustment from nothing, which is why LoRA training is stable.'),
      ],
      mc(
        'q1',
        'Why does LoRA initialise B to zeros?',
        ['So the added term starts at exactly zero and the model begins as an unchanged copy of the base, with the adjustment growing from there', 'It makes the start of training stable and non-destructive.'],
        [
          ['Because zeros train faster than random values', 'Both matrices cannot be zero, or no gradient would flow. One is random by design.'],
          ['To save memory', 'A zero matrix takes the same space as any other.'],
          ['To delete the base weights', 'The base weights are kept, frozen.'],
        ],
      ),
      { goDeeper: [LORA, PEFT] },
    ),
    piece(
      'Why it saves so much',
      [
        P('The saving is pure arithmetic. A `(d_out, d_in)` matrix has `d_out × d_in` numbers. The two LoRA matrices have `r × (d_out + d_in)`. When `r` is small and the dimensions are large, that is a tiny fraction.'),
      ],
      predict(
        'q2',
        'A weight matrix is 4096 × 4096, and LoRA uses rank 8. What does this print for the full count, the LoRA count, and the LoRA share as a percentage?',
        'd, r = 4096, 8\nfull = d * d\nlora = r * (d + d)\nprint(full, lora, round(lora / full * 100, 3))',
        ['16777216 65536 0.391', 'The full matrix holds 16.8 million numbers, LoRA holds 65,536, which is 0.39% of it, and that is per adapted matrix.'],
        [
          ['16777216 32768 0.195', 'LoRA has two matrices of r × 4096 each, so 8 × 8192 = 65,536 numbers.'],
          ['8192 65536 800.0', 'The full matrix is 4096 × 4096, not 4096 + 4096.'],
          ['16777216 65536 3.91', 'The share is 0.391%, which is ten times smaller.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Rank and alpha',
      [
        P('Two settings control the adaptation:'),
        TABLE(
          ['Setting', 'Meaning', 'Guidance'],
          ['r (rank)', 'How much capacity the adjustment has', 'Start at 8 or 16. Raise it for harder or broader tasks, which also raises overfitting risk on small data'],
          ['alpha', 'Scales the adjustment, applied as alpha / r', 'A common convention is alpha = 2 × r, so the effective scale stays constant as r changes'],
        ),
        P('Because the term is scaled by `alpha / r`, doubling the rank without changing alpha **halves** the per-unit scale. That is the point of the convention: it lets you change the capacity without also changing how strongly the adapter speaks.'),
      ],
      predict(
        'q3',
        'What does this print for the LoRA scaling factor with r = 16 and alpha = 32?',
        'r, alpha = 16, 32\nprint(alpha / r)',
        ['2.0', 'The adjustment is multiplied by 2. With the alpha = 2r convention, the scale stays at 2 whatever rank you choose.'],
        [
          ['0.5', 'The factor is alpha divided by r, not r divided by alpha.'],
          ['32.0', 'Alpha is divided by the rank.'],
          ['16.0', 'That is the rank, not the scaling factor.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Which matrices to adapt',
      [
        P('A transformer block has several weight matrices: the attention projections (query, key, value, output) and the feed-forward layers. The original paper adapted only the **query and value** projections. Current practice usually adapts **all linear layers**, which costs more trainable parameters but generally works better.'),
        CODE('from peft import LoraConfig\n\nconfig = LoraConfig(\n    r=16,\n    lora_alpha=32,\n    lora_dropout=0.05,\n    target_modules="all-linear",\n    task_type="CAUSAL_LM",\n)'),
        NOTE('Library APIs change. Check the current PEFT documentation for exact argument names, and print the trainable parameter count before training to confirm your configuration did what you expected.'),
      ],
      blank(
        'q4',
        'Fill in the blank: the LoRA setting that controls the capacity of the adjustment.',
        'config = LoraConfig(___=16, lora_alpha=32)',
        ['r'],
        'Yes. `r` is the rank: the shared inner dimension of the two thin matrices.',
        'It is the rank of the two low-rank matrices, named with a single letter.',
      ),
    ),
    piece(
      'Merging, or keeping it separate',
      [
        P('After training you have a choice. **Merge** the adapter into the base weights (`W + B @ A × alpha / r`), which gives a normal model with **zero extra inference cost**, but a full-size file and no swapping. Or **keep it separate**, which allows many adapters on one base and instant switching, at the cost of a little extra work per forward pass.'),
        FLOW(['Trained adapter'], ['Merge → one normal model, fastest inference', 'Keep separate → many adapters, swappable']),
        TABLE(
          ['', 'Merged', 'Separate'],
          ['Inference speed', 'Identical to the base model', 'Slightly slower'],
          ['File size', 'Full model', 'Megabytes'],
          ['Multiple variants', 'One model each', 'One base, many adapters'],
          ['Rollback', 'Redeploy a model', 'Point at another adapter file'],
        ),
      ],
      mc(
        'q5',
        'You will serve a single fine-tuned behaviour at very high volume, with latency mattering most. What do you do with the adapter?',
        ['Merge it into the base weights, so inference has no adapter overhead at all', 'With one variant and latency pressure, merging is the right trade.'],
        [
          ['Keep it separate, to allow swapping you do not need', 'Swapping has no value here, and adds overhead.'],
          ['Train it again at a higher rank', 'Rank is a quality decision, not a deployment one.'],
          ['Discard the base model and ship the adapter alone', 'An adapter cannot run without its base model.'],
        ],
      ),
    ),
    piece(
      'Loading an adapter',
      [
        P('At run time, you load the base model and then apply the adapter. The adapter directory records which base model it belongs to, and loading it onto a **different** base gives nonsense, so keep that pairing recorded.'),
        CODE('from peft import PeftModel\n\nbase = AutoModelForCausalLM.from_pretrained("base-model-name")\nmodel = PeftModel.from_pretrained(base, "./adapters/support-v3")'),
      ],
      snippet(
        'q6',
        'Write the call that loads the adapter directory `"./adapters/support-v3"` onto the loaded `base` model, using `PeftModel`.',
        {
          placeholder: 'PeftModel. ...',
          accept: ['PeftModel.from_pretrained(base, "./adapters/support-v3")', "PeftModel.from_pretrained(base, './adapters/support-v3')"],
          hint: 'The same from_pretrained pattern, with the base model first and the adapter path second.',
          near: [[/^PeftModel\.from_pretrained\("\.\/adapters\/support-v3"\)$/, 'The base model is the first argument: an adapter cannot be loaded on its own.']],
          correct: 'Yes. The adapter is applied on top of the base model it was trained against.',
          wrong: 'Not quite. Use PeftModel.from_pretrained(base, "./adapters/support-v3").',
        },
      ),
    ),
    piece(
      'Practical settings and pitfalls',
      [
        P('A reasonable first run, to be tuned by measurement:'),
        TABLE(
          ['Setting', 'Starting point', 'Why'],
          ['r', '16', 'Enough capacity for most adaptations'],
          ['alpha', '32', 'The alpha = 2r convention'],
          ['Learning rate', 'About 1e-4 to 2e-4', 'Much higher than full fine-tuning, because only small matrices are trained'],
          ['Epochs', '1 to 3', 'More than that usually memorises the examples'],
          ['Target modules', 'All linear layers', 'Generally better than query and value alone'],
        ),
        NOTE('The most common LoRA mistakes: too many epochs on a small dataset (the model parrots your examples), a learning rate copied from full fine-tuning (far too low), and forgetting that the adapter is tied to one exact base model and version.'),
      ],
      mc(
        'q7',
        'After 10 epochs on 300 examples, the model reproduces training answers almost word for word, even for new questions. What happened, and what is the fix?',
        ['It overfitted: train for fewer epochs, watch the validation loss, and add more varied data', 'Repeated passes over a small set teach memorisation.'],
        [
          ['The rank is too low, so raise it to 256', 'More capacity would memorise harder, not less.'],
          ['The learning rate is too low, so raise it ten times', 'That would destabilise training, not reduce memorisation.'],
          ['This is the goal of fine-tuning', 'The goal is generalising the behaviour, not reciting examples.'],
        ],
      ),
    ),
  ],
  summary: [
    'LoRA freezes W and adds B @ A, where the rank r is small. B starts at zero, so training begins from the unchanged base model.',
    'The trained parameters are r × (d_in + d_out) per matrix, often a fraction of a percent of the full count.',
    'Rank sets capacity, and the adjustment is scaled by alpha / r, with alpha = 2r a common convention. Adapting all linear layers usually beats query and value alone.',
    'Merge the adapter for fastest single-variant inference, or keep it separate for many swappable variants. Watch for overfitting and use a higher learning rate than full fine-tuning.',
  ],
  goDeeper: [LORA, PEFT, UNSLOTH],
})
