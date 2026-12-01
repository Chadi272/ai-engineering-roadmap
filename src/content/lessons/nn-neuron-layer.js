import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, chapter on multilayer perceptrons (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const MICROGRAD = { label: 'micrograd: a tiny neural network engine (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }

export default lesson({
  id: 'nn-neuron-layer',
  title: 'From a neuron to a layer',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'One neuron is a weighted sum',
      [
        P('A neural network is built from one tiny unit repeated many times: the **neuron**. A neuron takes some numbers in, multiplies each by a **weight**, adds them up, and adds a **bias**. That is all. The weights say how much each input matters, and the bias shifts the result up or down.'),
        CODE('z = w1*x1 + w2*x2 + w3*x3 + b'),
        FLOW(['Inputs x'], ['Multiply by weights w'], ['Add them up'], ['Add bias b'], ['Output z']),
        NOTE('Learning means finding good values for the weights and biases. Everything else in deep learning is a way of finding them.'),
      ],
      predict(
        'q1',
        'A neuron has weights [2, -1, 0.5], a bias of 1, and receives the inputs [1, 3, 4]. What does this print?',
        'ws = [2, -1, 0.5]\nxs = [1, 3, 4]\nb = 1\nz = sum(w * x for w, x in zip(ws, xs)) + b\nprint(z)',
        ['2.0', 'The products are 2, −3 and 2, which add up to 1. Adding the bias of 1 gives 2.0.'],
        [
          ['1.0', 'That forgets the bias. The weighted sum is 1, and the bias adds 1 more.'],
          ['8.0', 'The second product is 3 × (−1) = −3, so it subtracts. Re-add the products: 2, −3 and 2.'],
          ['7.0', 'Re-check the products: 2 × 1 = 2, −1 × 3 = −3 and 0.5 × 4 = 2.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, MICROGRAD] },
    ),
    piece(
      'The weighted sum in code',
      [
        P('In Python, the weighted sum is a **dot product**: multiply matching pairs and add them up. `zip(ws, xs)` pairs each weight with its input, and `sum(...)` adds the products.'),
        P('Real libraries do this with one fast matrix operation instead of a Python loop, but the arithmetic is identical.'),
      ],
      snippet(
        'q2',
        'Write the expression for the neuron output `z`, using `ws`, `xs` and `b` (use `zip`, as in the example above).',
        {
          placeholder: 'sum( ... ) + b',
          accept: ['sum(w * x for w, x in zip(ws, xs)) + b', 'sum(x * w for w, x in zip(ws, xs)) + b', 'sum(w * x for x, w in zip(xs, ws)) + b', 'b + sum(w * x for w, x in zip(ws, xs))'],
          hint: 'Multiply each pair, add the products with sum(), then add the bias.',
          near: [[/^sum\(w\*xforw,xinzip\(ws,xs\)\)$/, 'You have the weighted sum, but the bias is missing. Add `+ b`.']],
          correct: 'Yes. A weighted sum of the inputs, plus the bias, is the whole neuron before its activation function.',
          wrong: 'Not quite. Pair each weight with its input using zip, multiply, sum them up, and add b.',
          verify: [{ py: 'ws = [2, -1, 0.5]\nxs = [1, 3, 4]\nb = 1\nz = sum(w * x for w, x in zip(ws, xs)) + b\nprint(z)', expect: '2.0' }],
        },
      ),
    ),
    piece(
      'Adding a bend: the activation',
      [
        P('If neurons only did weighted sums, the whole network would be one big weighted sum, which is too simple to learn interesting things. So each neuron passes its result through an **activation function**, a simple non-linear function. The most common one is **ReLU**: it keeps positive numbers and turns negative numbers into zero.'),
        CODE('a = max(0, z)   # ReLU'),
      ],
      predict(
        'q3',
        'What does this print?',
        'zs = [-2, 0, 3]\nprint([max(0, z) for z in zs])',
        ['[0, 0, 3]', 'ReLU returns the larger of 0 and the input. −2 becomes 0, 0 stays 0, and 3 stays 3.'],
        [
          ['[-2, 0, 3]', 'That is the input unchanged. ReLU replaces negative numbers with 0.'],
          ['[2, 0, 3]', 'ReLU does not flip the sign. It sets negatives to zero.'],
          ['[0, 0, 0]', 'Positive inputs pass through unchanged, so 3 stays 3.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A layer is many neurons side by side',
      [
        P('A **layer** is a group of neurons that all look at the **same inputs**, each with its own weights and bias. If a layer has 3 inputs and 4 neurons, each neuron needs 3 weights and 1 bias, so the layer holds 4 × 3 weights plus 4 biases.'),
        TABLE(
          ['Inputs', 'Neurons', 'Weights', 'Biases', 'Parameters'],
          ['3', '4', '3 × 4 = 12', '4', '16'],
          ['10', '5', '10 × 5 = 50', '5', '55'],
        ),
        P('Together, these weights form a **matrix**, with one row per neuron. Computing the whole layer at once is one matrix-vector multiplication plus the biases. This is why GPUs, which are very good at matrix multiplication, are so useful for deep learning.'),
      ],
      predict(
        'q4',
        'A layer has 6 inputs and 8 neurons. What does this print for its number of parameters (weights plus biases)?',
        'n_in, n_out = 6, 8\nprint(n_in * n_out + n_out)',
        ['56', 'There are 6 × 8 = 48 weights and 8 biases, which makes 56 parameters.'],
        [
          ['48', 'That counts only the weights. Each of the 8 neurons also has a bias.'],
          ['14', 'That adds the sizes instead of multiplying them. Each neuron has one weight per input.'],
          ['64', 'There is one bias per neuron (8), not one per weight.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Stacking layers makes a network',
      [
        P('A network is layers in a row. The output of one layer is the input of the next. Layers between the input and the final output are called **hidden layers**. A network with at least one hidden layer is often called a **multilayer perceptron (MLP)**.'),
        FLOW(['Input: 784 pixels'], ['Hidden layer: 128 neurons'], ['Output layer: 10 scores']),
        P('Each layer builds on the one before. Early layers pick up simple patterns, and later layers combine them into more useful ones. This is where the word **deep** comes from: many layers.'),
      ],
      predict(
        'q5',
        'A network takes 784 inputs, has one hidden layer of 128 neurons and an output layer of 10 neurons. How many parameters does it have in total?',
        'layer1 = 784 * 128 + 128\nlayer2 = 128 * 10 + 10\nprint(layer1 + layer2)',
        ['101770', 'The first layer has 100,352 weights and 128 biases (100,480). The second has 1,280 weights and 10 biases (1,290). Together: 101,770.'],
        [
          ['100480', 'That is only the first layer. The output layer adds 1,290 more.'],
          ['101760', 'That leaves out the biases of the output layer (10) or miscounts. Each layer has one bias per neuron.'],
          ['912', 'That adds up the number of neurons and inputs. Parameters are counted per connection.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why the bend between layers matters',
      [
        P('Here is the key fact. Two layers that are only weighted sums are no stronger than **one** weighted sum, because a matrix times a matrix is just another matrix. The activation function between layers breaks this, and is what lets depth add power. Without non-linearities, a 100-layer network would be as limited as a single layer.'),
      ],
      mc(
        'q6',
        'What would happen if you removed every activation function from a deep network?',
        ['It would behave like a single linear layer, because stacked linear steps collapse into one', 'Multiplying matrices together gives another matrix, so extra layers add no power without non-linearities.'],
        [
          ['It would become much more powerful', 'Without non-linearities, depth gives no extra expressive power.'],
          ['It would train faster and be just as accurate', 'It might train faster, but it could only learn straight-line relationships.'],
          ['Nothing would change', 'The network would lose its ability to learn curved patterns.'],
        ],
      ),
    ),
  ],
  summary: [
    'A neuron computes a weighted sum of its inputs plus a bias, then applies an activation function.',
    'A layer is many neurons sharing the same inputs. Its weights form a matrix, so parameters = inputs × neurons + neurons.',
    'A network stacks layers, so each layer builds on the previous one. Depth is the number of layers.',
    'Activation functions bend the output. Without them, any number of layers collapses into one linear layer.',
  ],
  goDeeper: [D2L, MICROGRAD],
})
