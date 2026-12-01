import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const VASWANI = { label: 'Vaswani et al. 2017: Attention Is All You Need (PDF in your folder)', local: '04_Generative_AI/pdfs/Vaswani_2017_Attention_Is_All_You_Need.pdf' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }
const GPT_LECTURE = { label: 'Let\'s build GPT (lecture, in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures' }

export default lesson({
  id: 'llm-attention-transformer',
  title: 'Attention and the transformer',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 6,
  pieces: [
    piece(
      'A decoder-only transformer, in one picture',
      [
        P('You studied the transformer block in the deep learning module. A large language model is that block **stacked dozens of times**, with a few extras at the start and end. This family is called **decoder-only**, because it only reads earlier tokens (using a causal mask) and predicts the next one.'),
        FLOW(['Token ids'], ['Embedding + position information'], ['Block 1'], ['Block 2'], ['… many blocks …'], ['Final layer: scores for each vocabulary token']),
        P('Each block has **masked self-attention** (every token looks at the earlier tokens and gathers what it needs) followed by a **feed-forward network** (each token processes what it gathered), both with residual connections and normalisation.'),
      ],
      mc(
        'q1',
        'What is a large language model, structurally?',
        ['A stack of many transformer blocks that reads tokens and predicts the next token', 'The same masked-attention and feed-forward block, repeated many times.'],
        [
          ['A giant lookup table of sentences', 'It stores learned weights, not sentences.'],
          ['A single very wide fully connected layer', 'It is a deep stack of attention and feed-forward blocks.'],
          ['A set of hand-written grammar rules', 'Its behaviour is learned from data.'],
        ],
      ),
      { goDeeper: [VASWANI, GPT_LECTURE] },
    ),
    piece(
      'Size: what "7B" means',
      [
        P('Model names advertise the number of **parameters**: "7B" means about 7 billion weights. The parameter count mostly comes from the attention projections and feed-forward layers in each block, multiplied by the number of blocks, plus the embedding table.'),
        P('Parameters decide how much **memory** a model needs just to load. Each parameter takes 2 bytes in 16-bit precision, 1 byte in 8-bit, and about half a byte in 4-bit.'),
      ],
      predict(
        'q2',
        'A 7-billion-parameter model is stored in 16-bit precision (2 bytes per parameter). What does this print for the memory in gigabytes (1 GB = 1,000,000,000 bytes) needed for the weights alone?',
        'params = 7_000_000_000\nbytes_per_param = 2\nprint(params * bytes_per_param / 1_000_000_000)',
        ['14.0', '7 billion × 2 bytes = 14 billion bytes, which is 14 GB, before counting the memory needed while running.'],
        [
          ['7.0', 'That would be 1 byte per parameter (8-bit precision).'],
          ['28.0', 'That would be 4 bytes per parameter (32-bit precision).'],
          ['3.5', 'That would be half a byte per parameter (4-bit quantization).'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The KV cache',
      [
        P('Generation repeats the model once per new token. A naive loop would recompute the keys and values of every earlier token each time, which is wasteful. Instead, the model saves them in a **KV cache** (keys and values). Each new token computes only its own key, value and query, and attends to the cached ones.'),
        TABLE(
          ['Without the cache', 'With the cache'],
          ['Recompute everything for all earlier tokens at every step', 'Compute only the new token, and reuse saved keys and values'],
          ['Cost grows sharply with length', 'Much cheaper per step, but memory grows with length'],
        ),
        NOTE('The cache is why long contexts are expensive in memory, and why serving many users at once is a memory problem as much as a compute problem.'),
      ],
      mc(
        'q3',
        'What does the KV cache save during text generation?',
        ['The keys and values of earlier tokens, so each new step does not recompute them', 'It turns repeated work into a lookup, at the price of memory.'],
        [
          ['The user\'s previous conversations for next week', 'The cache lives only within a single generation.'],
          ['The final answer, so the model never runs again', 'The model still runs for every token.'],
          ['The training data', 'The cache holds activations from the current input.'],
        ],
      ),
    ),
    piece(
      'Context length and its cost',
      [
        P('The **context window** is the maximum number of tokens the model can attend to at once, counting the prompt and the answer together. Attention compares every token with every earlier token, so the work grows with the **square** of the length. A window that is twice as long needs about four times the attention computation, unless special techniques reduce it (the efficiency lesson covers them).'),
      ],
      predict(
        'q4',
        'Going from a 4,000-token context to an 8,000-token context, by what factor does the number of attention scores (n × n) grow? What does this print?',
        'print((8000 * 8000) / (4000 * 4000))',
        ['4.0', 'Doubling the length multiplies the n × n scores by 4.'],
        [
          ['2.0', 'That would be linear growth. Attention compares every pair of tokens.'],
          ['8.0', 'Doubling the length gives a factor of 2², not 2³.'],
          ['16.0', 'That would come from quadrupling the length.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Heads, layers and position',
      [
        P('Two more terms you will see in model descriptions. **Layers** are the number of stacked blocks (a 7B model typically has around 32). **Heads** are the parallel attention operations inside each block, each free to focus on a different relationship. Position is handled with **rotary embeddings (RoPE)** in most current open models, which encode how far apart two tokens are inside the attention scores, rather than adding a fixed position vector.'),
        CODE('# a typical model card says things like:\nlayers: 32\nattention heads: 32\nhidden size: 4096\ncontext length: 8192'),
      ],
      mc(
        'q5',
        'What is the purpose of having several attention heads in one layer?',
        ['Each head can attend to a different kind of relationship (for example grammar, nearby words, or a distant reference) at the same time', 'Their results are combined, which gives a richer picture than a single attention pattern.'],
        [
          ['Each head stores one separate document', 'Heads are computations, not storage.'],
          ['They make the model smaller', 'More heads do not shrink the model.'],
          ['They replace the feed-forward network', 'Both parts are present in each block.'],
        ],
      ),
    ),
    piece(
      'What the architecture does not provide',
      [
        P('It helps to remember what is **not** in this design. There is **no memory between conversations**, since the weights do not change when you chat. The model only knows what is in its **weights** (learned in training) and **context** (the current prompt). There is no database, no clock and no internet unless you add them through tools. Everything that looks like memory or live knowledge in a product is built around the model.'),
      ],
      mc(
        'q6',
        'A user tells a chatbot their name, then starts a brand-new conversation, and the model does not know it. Why?',
        ['The model\'s weights do not change during chat, and the first conversation is no longer in the context of the new one', 'Memory features, when present, are separate systems that put information back into the prompt.'],
        [
          ['The model forgot because of a bug in attention', 'It is by design, and not a bug.'],
          ['Names cannot be stored in text', 'Names are ordinary text.'],
          ['The tokenizer deletes names', 'Tokenizers do not remove words.'],
        ],
      ),
    ),
  ],
  summary: [
    'An LLM is a decoder-only transformer: many stacked blocks of masked self-attention and feed-forward layers, which read tokens and predict the next one.',
    'Parameter count decides memory: 7 billion parameters at 16-bit precision need about 14 GB for the weights.',
    'The KV cache stores keys and values, so each new token costs less compute but needs more memory as the text grows.',
    'Attention cost grows with the square of the context length. The model has no memory beyond its weights and its current context.',
  ],
  goDeeper: [VASWANI, CS336, GPT_LECTURE],
})
