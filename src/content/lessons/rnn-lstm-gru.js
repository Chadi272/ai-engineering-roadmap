import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, LSTM and GRU (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const OLAH = { label: 'Understanding LSTM Networks (Chris Olah)', url: 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/' }
const PT_LSTM = { label: 'PyTorch documentation: nn.LSTM', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html' }

export default lesson({
  id: 'rnn-lstm-gru',
  title: 'LSTM and GRU',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 6,
  pieces: [
    piece(
      'A better memory: the cell state',
      [
        P('The **LSTM** (long short-term memory, 1997) fixes the memory problem with a second path through time, called the **cell state**. Think of it as a conveyor belt that runs along the sequence. At each step, the network can **add to it** or **remove from it**, but most of the information just rides along **unchanged**. Because the cell state is updated by addition and scaling instead of repeated heavy transformation, gradients can flow back along it much more easily.'),
        NOTE('The key difference from a plain RNN: a plain RNN rewrites its whole memory at every step. An LSTM edits it carefully.'),
      ],
      mc(
        'q1',
        'What problem does the LSTM\'s cell state mainly address?',
        ['Remembering information over long stretches, by letting gradients and information flow along a path that is edited gently', 'Mostly additive updates avoid the repeated shrinking that makes plain RNN gradients vanish.'],
        [
          ['Reading images faster', 'LSTMs work on sequences, and speed is not their main point.'],
          ['Making the vocabulary smaller', 'The vocabulary is unrelated to the cell state.'],
          ['Removing the need for training', 'LSTMs are trained just like other networks.'],
        ],
      ),
      { goDeeper: [D2L, OLAH] },
    ),
    piece(
      'Gates: sigmoid valves between 0 and 1',
      [
        P('The editing is controlled by **gates**. A gate is a small layer with a **sigmoid** output between 0 and 1, which multiplies another value. A gate at 0 blocks the value completely, and a gate at 1 lets it all through. An LSTM has three:'),
        TABLE(
          ['Gate', 'Question it answers'],
          ['Forget gate', 'How much of the old memory should I keep?'],
          ['Input gate', 'How much of the new candidate information should I write?'],
          ['Output gate', 'How much of the memory should I reveal as output now?'],
        ),
      ],
      mc(
        'q2',
        'Why do gates use the sigmoid function?',
        ['Its output is between 0 and 1, so it works as a valve that scales a value from "block completely" to "pass fully"', 'Multiplying by a number between 0 and 1 is exactly a partial pass.'],
        [
          ['Sigmoid is the fastest function to compute', 'Speed is not the reason. The range of 0 to 1 is.'],
          ['Sigmoid can output negative numbers', 'Sigmoid never outputs negatives. Its range is 0 to 1.'],
          ['Sigmoid removes the need for weights', 'The gates are learned layers with their own weights.'],
        ],
      ),
    ),
    piece(
      'Updating the cell state',
      [
        P('The memory update combines the forget gate and the input gate:'),
        CODE('c_t = f_t * c_(t-1) + i_t * g_t'),
        P('Here `f_t` is the forget gate, `i_t` is the input gate and `g_t` is the new candidate information. The old memory is scaled by the forget gate, and new information, scaled by the input gate, is added.'),
      ],
      predict(
        'q3',
        'The old cell value is 2, the forget gate is 0.9, the input gate is 0.5 and the candidate is 1. What does this print?',
        'c_prev, f, i, g = 2, 0.9, 0.5, 1\nprint(round(f * c_prev + i * g, 2))',
        ['2.3', 'The old memory is kept at 90% (1.8), and 50% of the new candidate (0.5) is added, which makes 2.3.'],
        [
          ['2.5', 'That adds the old value and the gated candidate without applying the forget gate.'],
          ['1.8', 'That is the kept memory only. The gated new information is added too.'],
          ['3.0', 'That adds all the values without any gating.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'GRU: a lighter alternative',
      [
        P('The **GRU** (gated recurrent unit) does a similar job with a simpler design. It merges the cell state and the hidden state, and uses only **two gates**: an **update gate** (how much to keep versus replace) and a **reset gate** (how much of the past to use when proposing new information). It has fewer parameters than an LSTM and often performs about the same.'),
        TABLE(
          ['', 'Plain RNN', 'GRU', 'LSTM'],
          ['Gates', 'None', '2', '3'],
          ['Separate cell state', 'No', 'No', 'Yes'],
          ['Weight sets per layer', '1', '3', '4'],
        ),
      ],
      predict(
        'q4',
        'An LSTM layer has four sets of weights (three gates plus the candidate), each with an input matrix, a recurrent matrix and a bias. With 10 inputs and 20 hidden units, how many parameters does it have, compared with a plain RNN?',
        'n_in, n_h = 10, 20\nrnn = n_in * n_h + n_h * n_h + n_h\nprint(rnn, 4 * rnn)',
        ['620 2480', 'A plain RNN has 200 + 400 + 20 = 620 parameters. An LSTM has four such sets, so 2,480.'],
        [
          ['2480 620', 'The order is reversed. The LSTM has four times the plain RNN\'s parameters.'],
          ['620 620', 'The LSTM has four sets of weights, so it is four times as large.'],
          ['200 800', 'This leaves out the recurrent matrix and the biases.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Using an LSTM in PyTorch',
      [
        P('In PyTorch, an LSTM layer is one line. It takes a batch of sequences and returns an output for every step, plus the final hidden and cell states.'),
        CODE('lstm = nn.LSTM(input_size=10, hidden_size=20, batch_first=True)\n\nx = torch.randn(32, 15, 10)     # 32 sequences, 15 steps, 10 features\noutput, (h_n, c_n) = lstm(x)    # output shape: (32, 15, 20)'),
        P('`batch_first=True` makes the batch the first dimension, which matches the convention you already know.'),
      ],
      snippet(
        'q5',
        'Write the layer for an LSTM with 10 input features and 20 hidden units, with the batch first (use the keyword names `input_size`, `hidden_size` and `batch_first`).',
        {
          placeholder: 'nn.LSTM(...)',
          accept: ['nn.LSTM(input_size=10, hidden_size=20, batch_first=True)', 'nn.LSTM(10, 20, batch_first=True)'],
          hint: 'The layer is nn.LSTM, with the input size, the hidden size, and batch_first=True.',
          near: [[/^nn\.LSTM\(10,20\)$/, 'That works, but the batch would not be first. Add `batch_first=True` as the task requires.']],
          correct: 'Yes. With batch_first=True, the input has the shape (batch, steps, features).',
          wrong: 'Not quite. Use nn.LSTM(input_size=10, hidden_size=20, batch_first=True).',
        },
      ),
    ),
    piece(
      'Where these fit today',
      [
        P('LSTMs and GRUs were the standard for text, speech and time series throughout the 2010s. Today, **transformers** (which you will meet shortly) have replaced them for language, because transformers train in parallel and connect distant words directly. LSTMs and GRUs are still sensible for **small time-series problems, streaming data on small devices**, and wherever a compact model that carries a state forward is useful.'),
        NOTE('Understanding gates and memory helps you understand later ideas, such as the gating inside modern language model layers.'),
      ],
      mc(
        'q6',
        'You need a small model on a tiny device to classify a stream of sensor readings, one reading at a time, with limited memory. What is a reasonable choice?',
        ['A small GRU or LSTM, which carries a compact state forward as readings arrive', 'A recurrent model processes one step at a time with a fixed-size state, which suits streaming on small devices.'],
        [
          ['A very large transformer', 'It would be heavy for a tiny device and needs the whole context in memory.'],
          ['A model that needs all readings at once, forever', 'Streaming data arrives continuously.'],
          ['No model: store every reading in a spreadsheet', 'That does not classify anything.'],
        ],
      ),
    ),
  ],
  summary: [
    'An LSTM keeps a cell state, a memory path edited by addition and scaling, so information and gradients last much longer than in a plain RNN.',
    'Gates (sigmoid values between 0 and 1) control forgetting, writing and revealing: c_t = f × c_(t−1) + i × g.',
    'A GRU is a lighter variant with two gates and no separate cell state. An LSTM has about four times the parameters of a plain RNN layer.',
    'Transformers have replaced them for language, but recurrent models still suit small, streaming sequence problems.',
  ],
  goDeeper: [D2L, OLAH, PT_LSTM],
})
