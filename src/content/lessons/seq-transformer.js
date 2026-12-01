import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const PAPER = { label: 'Attention Is All You Need (original transformer paper)', url: 'https://arxiv.org/abs/1706.03762' }
const D2L = { label: 'Dive into Deep Learning, the transformer architecture (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const NANOGPT = { label: 'Let\'s build GPT, from scratch (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures' }
const ALAMMAR = { label: 'The Illustrated Transformer (Jay Alammar)', url: 'https://jalammar.github.io/illustrated-transformer/' }

export default lesson({
  id: 'seq-transformer',
  title: 'The transformer block',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 7,
  pieces: [
    piece(
      'One block, repeated',
      [
        P('The **transformer** (2017) drops recurrence entirely. It processes all positions of a sequence **at the same time**, using attention to mix information between them. A transformer is a stack of identical **blocks**, and each block has two parts:'),
        FLOW(['Self-attention', 'tokens exchange information'], ['Feed-forward network', 'each token is processed on its own']),
        P('Both parts are wrapped in a **residual connection** (add the input back, as in ResNet) and a **layer normalization**. A large language model is simply dozens of these blocks, one after the other.'),
      ],
      mc(
        'q1',
        'What are the two main parts of a transformer block?',
        ['Self-attention (tokens exchange information) and a feed-forward network (each token is processed individually)', 'Attention mixes across positions, and the feed-forward layer transforms each position.'],
        [
          ['A convolution and a pooling layer', 'Those are CNN components.'],
          ['An LSTM and a GRU', 'Transformers contain no recurrent units.'],
          ['A tokenizer and a decoder', 'Those are parts of the pipeline, not the inside of a block.'],
        ],
      ),
      { goDeeper: [PAPER, ALAMMAR, D2L] },
    ),
    piece(
      'The feed-forward network',
      [
        P('After attention has mixed information between tokens, a small two-layer network is applied to **each token separately**: expand to a wider size (usually **four times** the model width), apply a non-linearity, and shrink back. Most of a transformer\'s parameters live here and in the attention projections.'),
        CODE('# d = model width\nffn(x) = W2 @ gelu(W1 @ x)     # W1: d -> 4d, W2: 4d -> d'),
      ],
      predict(
        'q2',
        'A transformer layer has a width of d = 512, four attention weight matrices of size d × d (query, key, value and output), and a feed-forward network that expands to 2048 and back (ignoring biases). What does this print for the layer\'s parameters?',
        'd = 512\nattention = 4 * d * d\nffn = 2 * d * 2048\nprint(attention + ffn)',
        ['3145728', 'Attention has 4 × 512 × 512 = 1,048,576 weights. The feed-forward network has 2 × 512 × 2048 = 2,097,152. Together, 3,145,728.'],
        [
          ['1048576', 'That is the attention part only. The feed-forward network adds twice as many weights.'],
          ['2097152', 'That is the feed-forward part only.'],
          ['262144', 'That is a single d × d matrix.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Residuals and normalisation',
      [
        P('Each sub-part follows the pattern **x + sublayer(norm(x))** in most modern models (called pre-norm). The residual path lets gradients flow straight through a stack of many blocks, and layer normalization keeps the values at a steady scale. Without them, models with dozens of layers would be very hard to train.'),
        NOTE('The original 2017 paper normalised after the addition (post-norm). Most current large models normalise before the sub-layer, which trains more stably at depth.'),
      ],
      mc(
        'q3',
        'Why does a transformer wrap attention and the feed-forward network in residual connections?',
        ['So gradients and information can flow straight through many stacked blocks, and each block only has to learn a change', 'This is the same idea as ResNet, and it makes deep stacks trainable.'],
        [
          ['To make the model smaller', 'Residual connections do not shrink the model.'],
          ['To remove attention', 'Attention stays. The residual path runs alongside it.'],
          ['To convert text into numbers', 'Tokenisation and embedding do that.'],
        ],
      ),
    ),
    piece(
      'Telling the model about order',
      [
        P('Attention treats its input as a **set**: if you shuffled the words, the scores for each pair would be the same. So the model must be told where each token sits. **Positional information** is added to the token embeddings: the original paper used fixed sine and cosine patterns, many models learn position embeddings, and modern language models often use **rotary embeddings (RoPE)**, which encode relative position inside attention.'),
      ],
      mc(
        'q4',
        'What would happen to a transformer without any positional information?',
        ['It could not tell "dog bites man" from "man bites dog", because attention alone ignores word order', 'Position must be injected in some way, since attention only compares tokens.'],
        [
          ['It would run twice as fast and be equally accurate', 'It would lose all sense of order, which is vital for language.'],
          ['It would use recurrence instead', 'Without positions, there is nothing to replace them.'],
          ['It would work exactly the same', 'Word order carries meaning, so the results would be much worse.'],
        ],
      ),
    ),
    piece(
      'The causal mask in code',
      [
        P('A generating model hides the future with a lower-triangular mask: position `i` may see position `j` only if `j <= i`.'),
      ],
      predict(
        'q5',
        'What does this print for a sequence of 3 tokens?',
        'n = 3\nprint([[1 if j <= i else 0 for j in range(n)] for i in range(n)])',
        ['[[1, 0, 0], [1, 1, 0], [1, 1, 1]]', 'Row i marks which positions token i may see. The first token sees only itself, and the last sees all three.'],
        [
          ['[[1, 1, 1], [1, 1, 1], [1, 1, 1]]', 'That would let every token see the future.'],
          ['[[1, 1, 1], [0, 1, 1], [0, 0, 1]]', 'That is the upper triangle, which would hide the past and show the future.'],
          ['[[1, 0, 0], [0, 1, 0], [0, 0, 1]]', 'That lets each token see only itself.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Three families',
      [
        P('The same block is arranged in three main ways:'),
        TABLE(
          ['Family', 'Attention sees', 'Good at', 'Examples'],
          ['Encoder-only', 'The whole input in both directions', 'Understanding: classification, embeddings, search', 'BERT, many embedding models'],
          ['Decoder-only', 'Only earlier tokens (causal)', 'Generating text', 'GPT-style language models, Llama, Claude'],
          ['Encoder-decoder', 'Encoder: everything. Decoder: past + the encoder', 'Translation, summarisation', 'T5, the original transformer'],
        ),
      ],
      mc(
        'q6',
        'Which transformer family is used for the embedding models that power semantic search?',
        ['Encoder-only, because it reads the whole text in both directions to produce an understanding of it', 'Embedding models need a good representation of a text, not generated text.'],
        [
          ['Decoder-only, because it hides the future', 'That is for generation. Embedding models usually need both directions.'],
          ['Convolutional, because texts are images', 'Texts are not images.'],
          ['None: embeddings are typed in by hand', 'They are learned by a trained model.'],
        ],
      ),
    ),
    piece(
      'From the block to the model',
      [
        P('To see the whole picture, put the pieces in order for a decoder-only language model:'),
      ],
      arrange(
        'q7',
        'Put the stages of a decoder-only transformer in order, from text to prediction.',
        [
          [0, 'Split the text into tokens and look up their embeddings'],
          [0, 'Add positional information'],
          [0, 'Pass through a stack of blocks (masked self-attention, then feed-forward, with residuals and normalisation)'],
          [0, 'Project to a score for every token in the vocabulary (softmax gives probabilities)'],
        ],
        {
          solution: 'Tokens and embeddings, positions, stack of blocks, vocabulary scores',
          correct: 'Yes. Next-token prediction is the output of this pipeline, and you will study it in detail in the generative AI module.',
          wrong: 'Work from the raw text towards the output. The tokens must exist before they can be embedded, and the blocks come before the final scores.',
        },
      ),
    ),
  ],
  summary: [
    'A transformer is a stack of identical blocks, each with self-attention (tokens exchange information) and a feed-forward network (each token processed alone).',
    'Residual connections and layer normalization make deep stacks trainable. Position information must be added, since attention ignores order.',
    'A causal mask hides the future for text generation.',
    'Encoder-only models understand (BERT, embeddings), decoder-only models generate (GPT-style LLMs), and encoder-decoder models transform one sequence into another.',
  ],
  goDeeper: [PAPER, ALAMMAR, D2L, NANOGPT],
})
