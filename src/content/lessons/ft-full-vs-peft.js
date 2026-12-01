import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }
const LORA = { label: 'Hu et al. 2021: LoRA (PDF in your folder)', local: '04_Generative_AI/pdfs/Hu_2021_LoRA.pdf' }
const UNSLOTH = { label: 'Unsloth (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }

export default lesson({
  id: 'ft-full-vs-peft',
  title: 'Full fine-tuning versus parameter-efficient methods',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 7,
  pieces: [
    piece(
      'Full fine-tuning: update everything',
      [
        P('**Full fine-tuning** continues normal training on your data, updating **every weight** in the model. It is the most powerful option, and the most expensive, because the optimizer must hold state for every parameter. With Adam, you need memory not just for the weights, but also for the **gradients** and for Adam\'s **two moving averages**, each the size of the model.'),
        TABLE(
          ['What must be in memory', 'Size at 16-bit, for a 7B model'],
          ['Weights', 'About 14 GB'],
          ['Gradients', 'About 14 GB'],
          ['Adam state (two averages, often in 32-bit)', 'About 56 GB'],
          ['Activations', 'Depends on batch size and sequence length'],
        ),
        NOTE('That is why full fine-tuning of even a mid-sized model needs multiple high-end GPUs, while the methods in this lesson run on one.'),
      ],
      predict(
        'q1',
        'A rough rule for full fine-tuning with Adam is about 16 bytes per parameter (weights, gradients and optimizer state). What does this print for a 7-billion-parameter model, in gigabytes?',
        'params, bytes_per_param = 7e9, 16\nprint(params * bytes_per_param / 1e9)',
        ['112.0', 'About 112 GB before activations, which exceeds a single 80 GB GPU. This is the practical wall that parameter-efficient methods get around.'],
        [
          ['14.0', 'That is the weights alone at 16-bit, with no gradients or optimizer state.'],
          ['7.0', 'That would be one byte per parameter.'],
          ['1120.0', 'That is ten times too large.'],
        ],
        { py: true },
      ),
      { goDeeper: [PEFT] },
    ),
    piece(
      'The insight behind the alternative',
      [
        P('Fine-tuning does not need to move the weights far. The base model already knows the language. Your adaptation is a **small nudge**, and research found that this nudge is **low-rank**: it can be described with far fewer numbers than the full weight matrices contain.'),
        P('So instead of editing the weights, you **freeze** them and train a **small number of new parameters** alongside. This is **parameter-efficient fine-tuning (PEFT)**. Typically you train **well under 1%** of the model\'s parameters, and get most of the quality of a full fine-tune.'),
        FLOW(['Frozen base weights'], ['+ a small set of trainable parameters'], ['Train only those'], ['Behaviour changes, base model untouched']),
      ],
      mc(
        'q2',
        'What is the core idea of parameter-efficient fine-tuning?',
        ['Freeze the pretrained weights and train a small number of extra parameters that adjust the model\'s behaviour', 'The adaptation is small, so it does not need the full parameter budget.'],
        [
          ['Train the model from scratch with fewer layers', 'The pretrained model is kept, not replaced.'],
          ['Use a smaller dataset but update all weights', 'The dataset size is a separate choice. PEFT is about which parameters are trained.'],
          ['Remove the optimizer', 'An optimizer still trains the small set of new parameters.'],
        ],
      ),
      { goDeeper: [LORA] },
    ),
    piece(
      'The memory saving',
      [
        P('The saving is dramatic, and it comes from the **optimizer**. Gradients and optimizer state are only needed for the **trainable** parameters, so if you train 0.2% of the model, those costs shrink by about 500 times. The frozen weights still have to be **loaded**, but they can sit there read-only, and can even be quantized (the next lesson).'),
        TABLE(
          ['', 'Full fine-tuning', 'PEFT'],
          ['Trainable parameters', '100%', 'Often 0.1-1%'],
          ['Optimizer memory', 'Huge', 'Tiny'],
          ['GPUs for a 7B model', 'Several', 'Often one'],
          ['Artefact to store', 'A whole new model (gigabytes)', 'A small adapter (megabytes)'],
        ),
      ],
      predict(
        'q3',
        'A 7B model is fine-tuned with PEFT, training 4 million parameters. What does this print for the trainable share as a percentage?',
        'trainable, total = 4e6, 7e9\nprint(round(trainable / total * 100, 4))',
        ['0.0571', 'Under a tenth of one percent of the parameters are trained, which is why the optimizer memory nearly disappears.'],
        [
          ['5.71', 'That is a hundred times too large. Check the decimal places.'],
          ['57.14', 'That would be more than half the model.'],
          ['0.0004', 'That is the raw fraction without multiplying by 100.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Adapters are swappable',
      [
        P('This is the operational advantage that often matters most. A PEFT result is a **small adapter file** (often a few megabytes), not a whole model. So one deployed base model can serve **many** adapters: one per customer, per task, or per tone. You can load and unload them at run time, keep a library of versions, and roll back by pointing at the previous file.'),
        CODE('# conceptually\nbase = load_model("base-7b")           # loaded once, shared\nmodel = load_adapter(base, "support-v3")   # megabytes, swappable'),
      ],
      mc(
        'q4',
        'You must serve 30 customers, each needing a slightly different tone. Why is PEFT a much better fit than full fine-tuning?',
        ['One shared base model plus 30 small adapters, instead of 30 complete multi-gigabyte models to store and serve', 'Storage, memory and deployment all collapse to one base plus small files.'],
        [
          ['PEFT trains faster on the first customer only', 'The benefit applies to all of them.'],
          ['Full fine-tuning cannot change tone', 'It can. It is just far more expensive to do 30 times.'],
          ['Adapters remove the need for a base model', 'An adapter only works on top of its base model.'],
        ],
      ),
    ),
    piece(
      'The family of methods',
      [
        P('PEFT is a family. **LoRA** (and its variants) adds low-rank matrices to existing weights, and is by far the most used, with its own lesson next. The others are worth recognising:'),
        TABLE(
          ['Method', 'What it trains', 'Note'],
          ['LoRA / QLoRA', 'Small low-rank matrices beside the weights', 'The default choice, mergeable into the base'],
          ['Prefix / prompt tuning', 'A few learned vectors prepended to the input', 'Very few parameters, usually weaker'],
          ['Adapter layers', 'Small new layers inserted between existing ones', 'The original approach, adds inference latency'],
          ['BitFit-style', 'Only the bias terms', 'Minimal, for small adjustments'],
        ),
        P('There is also **partial fine-tuning**: unfreeze only the last few layers. Simple, but usually weaker than LoRA for the same budget.'),
      ],
      mc(
        'q5',
        'Which PEFT method is the usual default for adapting a language model today?',
        ['LoRA, or its quantized form QLoRA', 'It gives the best quality per trained parameter in most tasks, and the adapters merge cleanly.'],
        [
          ['Training only the bias terms', 'Too limited for most adaptation work.'],
          ['Prompt tuning with ten vectors', 'Extremely cheap, but generally weaker.'],
          ['Inserting adapter layers everywhere', 'An older approach that adds latency at inference.'],
        ],
      ),
    ),
    piece(
      'When full fine-tuning is still right',
      [
        P('PEFT is the default, not the law. Full fine-tuning is worth the cost when you are making a **large change** rather than an adaptation: teaching a new language or script, a very different domain, continued pretraining on a large corpus, or squeezing the last points of quality out of a **small** model (where the memory wall is not a problem anyway).'),
        TABLE(
          ['Situation', 'Choose'],
          ['Adapt tone, format or a narrow task', 'LoRA / QLoRA'],
          ['Many variants to serve from one base', 'LoRA (swappable adapters)'],
          ['Limited GPU memory', 'QLoRA'],
          ['A small model (under about 1B) and maximum quality', 'Full fine-tuning is affordable'],
          ['A major shift: new language, continued pretraining', 'Full fine-tuning'],
        ),
        NOTE('Start with LoRA. It is cheap enough to try in an afternoon, and it tells you whether the data is good before you spend serious money.'),
      ],
      mc(
        'q6',
        'You want to adapt a 7B model to your support tone, you have one GPU, and you may later need per-customer variants. What do you choose?',
        ['LoRA or QLoRA, because it fits on one GPU and produces small swappable adapters', 'The constraints and the future plan both point to PEFT.'],
        [
          ['Full fine-tuning, for maximum quality', 'It would not fit on one GPU, and would give you one monolithic model per variant.'],
          ['Continued pretraining on your logs', 'That is a much larger undertaking than a tone adaptation needs.'],
          ['Training a model from scratch', 'Far beyond what this task requires.'],
        ],
      ),
    ),
  ],
  summary: [
    'Full fine-tuning updates every weight and needs memory for gradients and optimizer state, roughly 16 bytes per parameter with Adam.',
    'PEFT freezes the base weights and trains a small set of new parameters, usually well under 1%, which nearly removes the optimizer cost.',
    'The result is a small swappable adapter, so one base model can serve many tasks or customers.',
    'LoRA and QLoRA are the defaults. Full fine-tuning still wins for large shifts such as a new language, or for small models.',
  ],
  goDeeper: [PEFT, LORA, UNSLOTH],
})
