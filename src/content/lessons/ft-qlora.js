import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const QLORA = { label: 'Dettmers et al. 2023: QLoRA (PDF in your folder)', local: '04_Generative_AI/pdfs/Dettmers_2023_QLoRA.pdf' }
const PEFT = { label: 'Hugging Face PEFT documentation: quantization', url: 'https://huggingface.co/docs/peft/developer_guides/quantization' }
const UNSLOTH = { label: 'Unsloth: memory-efficient fine-tuning (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }

export default lesson({
  id: 'ft-qlora',
  title: 'QLoRA and quantization',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 7,
  pieces: [
    piece(
      'The remaining wall',
      [
        P('LoRA removes the optimizer cost, but the **frozen base weights still have to be loaded**. For a 70-billion-parameter model at 16-bit, that is about 140 GB, which no single GPU holds. **QLoRA** removes this last wall: load the frozen base in **4-bit** precision, and train the LoRA adapters on top of it in higher precision.'),
        TABLE(
          ['Method', 'Base weights', '70B model needs'],
          ['Full fine-tuning', '16-bit, plus gradients and optimizer state', 'Hundreds of gigabytes, many GPUs'],
          ['LoRA', '16-bit frozen', 'About 140 GB, still several GPUs'],
          ['QLoRA', '4-bit frozen', 'About 35 GB, one large GPU'],
        ),
      ],
      predict(
        'q1',
        'What does this print for the weights of a 70-billion-parameter model at 16-bit (2 bytes) and at 4-bit (0.5 bytes), in gigabytes?',
        'params = 70e9\nprint(params * 2 / 1e9, params * 0.5 / 1e9)',
        ['140.0 35.0', '140 GB at 16-bit versus 35 GB at 4-bit. That is the difference between a multi-GPU cluster and a single large card.'],
        [
          ['35.0 140.0', 'The values are swapped: more bits means more memory.'],
          ['140.0 70.0', '4-bit is half a byte per parameter, so 35 GB.'],
          ['70.0 17.5', 'That assumes one byte and a quarter byte per parameter.'],
        ],
        { py: true },
      ),
      { goDeeper: [QLORA] },
    ),
    piece(
      'Why the frozen weights can be crushed',
      [
        P('This works because of **what is frozen and what is trained**. The base weights are never updated, so small rounding errors in them are tolerable: they act like a slightly noisier starting point. The **adapters**, which are actually learning, stay in 16-bit, where precision matters. Quantization errors would be far more damaging if they accumulated through gradient updates, and here they do not.'),
        FLOW(['Base weights: 4-bit, frozen'], ['Dequantized block by block during the forward pass'], ['LoRA adapters: 16-bit, trained'], ['Gradients flow only to the adapters']),
      ],
      mc(
        'q2',
        'Why can the base weights be stored in 4 bits without wrecking the fine-tune?',
        ['They are frozen, so the small rounding errors act as a fixed, slightly noisy starting point, while the parts that actually learn stay in higher precision', 'Precision matters most where updates accumulate.'],
        [
          ['Because 4-bit numbers are exactly as accurate as 16-bit ones', 'They are less accurate. The point is that the loss is tolerable here.'],
          ['Because the base weights are not used during training', 'They are used in every forward pass.'],
          ['Because the adapters are also 4-bit', 'The adapters are kept in higher precision.'],
        ],
      ),
    ),
    piece(
      'The three tricks in the paper',
      [
        P('QLoRA is not just "use 4 bits". It contributed three specific ideas:'),
        TABLE(
          ['Trick', 'What it does'],
          ['NF4 (4-bit NormalFloat)', 'A 4-bit number format whose 16 levels are placed to suit weights, which are roughly normally distributed, so it loses less than uniform 4-bit'],
          ['Double quantization', 'The quantization constants themselves are quantized, saving a further small but useful amount of memory'],
          ['Paged optimizers', 'Optimizer state can spill to CPU memory during spikes, instead of crashing with out-of-memory'],
        ),
        NOTE('The paper\'s headline result: fine-tuning a 65B model on a single 48 GB GPU, with quality close to 16-bit fine-tuning.'),
      ],
      mc(
        'q3',
        'What is NF4?',
        ['A 4-bit number format whose levels are spaced to match the roughly normal distribution of neural network weights, so it loses less accuracy than uniform 4-bit', 'Matching the format to the data\'s distribution is what buys back quality.'],
        [
          ['A compression algorithm for text files', 'It is a numeric format for weights.'],
          ['A new optimizer', 'The paged optimizer is a separate contribution.'],
          ['A way to store four models in one file', 'It describes how one weight is encoded.'],
        ],
      ),
    ),
    piece(
      'Configuring it',
      [
        P('In practice this is a few lines: load the model with a 4-bit quantization configuration, then attach LoRA as usual. The compute data type stays at 16-bit, so the maths happens in higher precision even though storage is 4-bit.'),
        CODE('from transformers import BitsAndBytesConfig\n\nquant = BitsAndBytesConfig(\n    load_in_4bit=True,\n    bnb_4bit_quant_type="nf4",\n    bnb_4bit_use_double_quant=True,\n    bnb_4bit_compute_dtype=torch.bfloat16,\n)\n\nmodel = AutoModelForCausalLM.from_pretrained(name, quantization_config=quant)\nmodel = get_peft_model(model, lora_config)'),
        P('Library names change, so check current documentation. The pattern (a quantization config at load time, then a LoRA config) is the stable part.'),
      ],
      mc(
        'q4',
        'Why is the compute data type set to 16-bit even though the weights are stored in 4-bit?',
        ['Weights are dequantized to 16-bit for the actual matrix multiplications, so the arithmetic keeps its precision while storage stays small', 'Storage precision and compute precision are separate choices.'],
        [
          ['Because 4-bit arithmetic is impossible on GPUs', 'The point is accuracy of the computation, not possibility.'],
          ['Because the adapters are stored in 4-bit', 'The adapters are not 4-bit.'],
          ['It is an arbitrary setting with no effect', 'It directly affects the precision of the forward and backward passes.'],
        ],
      ),
      { goDeeper: [PEFT] },
    ),
    piece(
      'What it costs you',
      [
        P('QLoRA trades **speed and a little quality** for **memory**. Dequantizing blocks of weights during every forward pass is extra work, so training is typically slower than 16-bit LoRA on the same hardware. And quality is usually close to, but not always identical to, 16-bit. The trade is almost always worth it when the alternative is **not being able to train at all**.'),
        TABLE(
          ['', '16-bit LoRA', 'QLoRA'],
          ['Memory', 'Higher', 'About 4 times lower for the base'],
          ['Speed', 'Faster', 'Slower per step'],
          ['Quality', 'Baseline', 'Usually very close'],
          ['Enables', 'Mid-sized models on one GPU', 'Large models on one GPU'],
        ),
      ],
      mc(
        'q5',
        'You have a GPU with plenty of spare memory for 16-bit LoRA on your 7B model. Should you use QLoRA?',
        ['Probably not: without a memory constraint, 16-bit LoRA trains faster and avoids any quantization loss', 'Use QLoRA to overcome a memory wall, not by default.'],
        [
          ['Yes, always, because 4-bit is more modern', 'Newer is not better when you are paying speed for memory you do not need.'],
          ['Yes, because QLoRA is more accurate', 'Quantization can only lose a little accuracy, never add it.'],
          ['No, because QLoRA does not work on 7B models', 'It works fine. It is simply unnecessary here.'],
        ],
      ),
    ),
    piece(
      'Serving a QLoRA result',
      [
        P('One detail that surprises people: an adapter trained against a **4-bit quantized** base is tuned to that base\'s exact rounding. The cleanest options are to **serve with the same quantization** you trained with, or to **merge into the 16-bit base** and then evaluate, since merging into a differently quantized base can shift behaviour. Either way, **re-run your evaluation set on the exact serving configuration**, not just on the training setup.'),
        NOTE('The rule to remember: evaluate the thing you will deploy, in the precision you will deploy it in.'),
      ],
      mc(
        'q6',
        'You trained with QLoRA, then merged the adapter into the 16-bit base for serving. What must you do before trusting it?',
        ['Re-run the evaluation set against the merged 16-bit model, because the serving configuration differs from the training one', 'Quality measured in one precision does not automatically carry to another.'],
        [
          ['Nothing: merging cannot change behaviour', 'The base precision changed, so behaviour can shift.'],
          ['Retrain from scratch in 16-bit', 'Usually unnecessary. Measure first.'],
          ['Delete the evaluation set, since training is finished', 'That is exactly when you need it.'],
        ],
      ),
    ),
  ],
  summary: [
    'QLoRA loads the frozen base model in 4-bit and trains 16-bit LoRA adapters on top, which lets large models be fine-tuned on one GPU.',
    'It works because the quantized weights are frozen, so their rounding error is a fixed noise floor rather than something that accumulates through updates.',
    'Its contributions are the NF4 format, double quantization and paged optimizers.',
    'It costs speed and a little quality, so use it when memory is the binding constraint, and always evaluate the exact serving configuration.',
  ],
  goDeeper: [QLORA, PEFT, UNSLOTH],
})
