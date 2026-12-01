import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, recurrent neural networks (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const KARPATHY = { label: 'The Unreasonable Effectiveness of Recurrent Neural Networks (Karpathy)', url: 'https://karpathy.github.io/2015/05/21/rnn-effectiveness/' }

export default lesson({
  id: 'rnn-sequences',
  title: 'Sequences and recurrent networks',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 6,
  pieces: [
    piece(
      'Data with an order',
      [
        P('Some data is a **sequence**, where order matters and length varies: text, speech, stock prices, sensor readings, the clicks of a user. "Dog bites man" and "Man bites dog" use the same words, but mean different things. A network that treats its inputs as a fixed, unordered bag of numbers cannot capture this.'),
        P('A **recurrent neural network (RNN)** reads a sequence **one step at a time**, and carries a **memory** from one step to the next.'),
      ],
      mc(
        'q1',
        'Why is a plain fully connected network a poor fit for text of varying length?',
        ['It needs a fixed number of inputs and has no built-in sense of order or of positions in a sequence', 'Sequence data needs a model that can handle variable length and order.'],
        [
          ['It cannot use numbers', 'It works on numbers. The issue is the fixed input size and the lack of order.'],
          ['It is always too slow', 'Speed is not the central problem.'],
          ['Text has no structure', 'Text has strong structure, and the order of words carries meaning.'],
        ],
      ),
      { goDeeper: [D2L, KARPATHY] },
    ),
    piece(
      'The hidden state',
      [
        P('At every step, the RNN takes two inputs: the **current element** `x_t`, and the **hidden state** `h_(t-1)`, which summarises everything seen so far. It combines them to produce a **new hidden state** `h_t`. The same weights are used at every step.'),
        CODE('h_t = tanh(W * x_t + U * h_(t-1) + b)'),
        FLOW(['h₀ = zeros'], ['Read x₁ → h₁'], ['Read x₂ → h₂'], ['Read x₃ → h₃'], ['Use the final h']),
        NOTE('The hidden state is the network\'s memory. It is a fixed-size vector that must squeeze in whatever matters from the past.'),
      ],
      predict(
        'q2',
        'This simplified RNN (no tanh) updates h = 0.5 * x + 0.5 * h for each input in [1, 2]. What does this print for the final h?',
        'h = 0.0\nfor x in [1, 2]:\n    h = 0.5 * x + 0.5 * h\nprint(h)',
        ['1.25', 'After the first input, h = 0.5. After the second, h = 0.5 × 2 + 0.5 × 0.5 = 1.25. The new state mixes the new input with the old memory.'],
        [
          ['1.0', 'That is 0.5 × 2 on its own. The old state also contributes.'],
          ['2.0', 'That is the last input. The hidden state blends it with the memory of earlier inputs.'],
          ['0.5', 'That is the state after the first input only.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'One set of weights, reused at every step',
      [
        P('An RNN is "unrolled" over time: picture the same block copied once per step, with the hidden state passed along. All copies **share the same weights**, so the network handles a sequence of any length with a fixed number of parameters. This is the same idea as weight sharing in a CNN, but along time instead of along space.'),
      ],
      mc(
        'q3',
        'An RNN reads a sentence of 5 words, then a sentence of 500 words. How do its parameters change?',
        ['They do not: the same weights are applied at every step, so only the number of steps changes', 'Weight sharing across time lets one small network handle any length.'],
        [
          ['It needs 100 times more parameters for the longer sentence', 'The weights are reused. Length does not change the parameter count.'],
          ['It must be retrained from scratch for each length', 'The same trained network handles different lengths.'],
          ['It ignores everything after the fifth word', 'It reads the whole sequence, although distant words may be remembered poorly.'],
        ],
      ),
    ),
    piece(
      'Shapes of sequence tasks',
      [
        P('RNNs can be used in different ways, depending on what goes in and what comes out.'),
        TABLE(
          ['Pattern', 'Example'],
          ['Many inputs, one output', 'Classify the sentiment of a review'],
          ['One input, many outputs', 'Generate a caption for an image'],
          ['Many in, many out (same length)', 'Label every word with its part of speech'],
          ['Many in, many out (different lengths)', 'Translate a sentence'],
        ),
        P('A very common case is **language modelling**: at each step, predict the next character or word. It is the same task that large language models are trained on.'),
      ],
      mc(
        'q4',
        'Predicting whether a movie review is positive or negative, from a sequence of words, is which pattern?',
        ['Many inputs, one output', 'The whole sequence is read, and the final result is a single label.'],
        [
          ['One input, many outputs', 'That would be generating a sequence from a single input.'],
          ['Many in, many out of different lengths', 'That is translation. Here, there is just one label.'],
          ['No input, one output', 'The review text is the input.'],
        ],
      ),
    ),
    piece(
      'Backpropagation through time',
      [
        P('To train an RNN, you unroll it over the sequence and apply backpropagation along the unrolled steps. This is **backpropagation through time (BPTT)**. The gradient for an early step must travel back through every step after it, and at each step, it is multiplied by the same weights again.'),
        P('If those factors are slightly **below 1**, the gradient shrinks towards zero (**vanishing**). If they are slightly **above 1**, it grows without limit (**exploding**).'),
      ],
      predict(
        'q5',
        'A gradient is multiplied by 0.9 at each of 50 steps. What does this print for its size?',
        'print(round(0.9 ** 50, 4))',
        ['0.0052', '0.9 multiplied by itself 50 times is about 0.005. The signal from 50 steps ago is nearly gone, which is why plain RNNs struggle with long-range memory.'],
        [
          ['0.9', 'That is the factor for a single step. It compounds over 50 steps.'],
          ['0.45', 'The factor multiplies repeatedly (a power), it is not a simple product with 50.'],
          ['45.0', 'The factor is below 1, so the gradient shrinks.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Limits of plain RNNs',
      [
        P('Plain RNNs have two weaknesses. **Short memory**: because of vanishing gradients, they forget things from far back. **Slow training**: each step depends on the previous one, so a sequence must be processed one step at a time, and cannot be spread across the many cores of a GPU. The next lessons show the two ideas that addressed these: **LSTM and GRU** (better memory) and **attention** (direct access to any earlier step, and parallel training).'),
        NOTE('Exploding gradients have a simple remedy: **gradient clipping**, which rescales the gradient when it gets too large.'),
      ],
      mc(
        'q6',
        'A plain RNN fails to connect a word at the start of a long paragraph with a word at the end. What is the main reason?',
        ['The gradient from far-back steps shrinks to almost nothing, so the network cannot learn long-range links', 'Vanishing gradients limit how much distant steps can influence learning.'],
        [
          ['The paragraph contains too many different words', 'Vocabulary size is not the issue here.'],
          ['RNNs only accept 10 inputs', 'RNNs accept any length. They just remember distant steps poorly.'],
          ['The hidden state is too large to store', 'A fixed-size state is used. The problem is in how gradients flow back.'],
        ],
      ),
    ),
  ],
  summary: [
    'Sequence data has order and variable length. An RNN reads it one step at a time, keeping a hidden state as memory.',
    'The same weights are used at every step, so any length can be handled with a fixed number of parameters.',
    'Training uses backpropagation through time. Repeated multiplication makes gradients vanish (or explode) over long sequences.',
    'Plain RNNs forget the distant past and train slowly. LSTMs, GRUs and attention address this.',
  ],
  goDeeper: [D2L, KARPATHY],
})
