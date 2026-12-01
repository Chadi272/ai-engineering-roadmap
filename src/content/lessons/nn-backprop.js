import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const MICROGRAD = { label: 'micrograd: backpropagation in about 100 lines (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }
const D2L = { label: 'Dive into Deep Learning, backpropagation (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'nn-backprop',
  title: 'Backpropagation and the chain rule',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 7,
  pieces: [
    piece(
      'The question backpropagation answers',
      [
        P('After the forward pass you have a loss. To reduce it, you need to know, for **every weight**: if I nudge this weight up a tiny bit, does the loss go up or down, and by how much? That rate of change is the weight\'s **gradient** (a derivative).'),
        P('A network can have billions of weights. **Backpropagation** is the method that computes all those gradients efficiently, in one backwards sweep through the network, instead of testing each weight separately.'),
      ],
      mc(
        'q1',
        'What does the gradient of the loss with respect to one weight tell you?',
        ['How much, and in which direction, the loss changes if that weight is nudged slightly', 'It is the slope of the loss along that weight. A positive gradient means increasing the weight raises the loss.'],
        [
          ['The current value of the weight', 'The weight is a separate number. The gradient describes how the loss reacts to it.'],
          ['How many layers the weight is from the output', 'Position is not what a gradient measures.'],
          ['Whether the weight is a bias', 'Gradients are computed for weights and biases alike.'],
        ],
      ),
      { goDeeper: [MICROGRAD] },
    ),
    piece(
      'The chain rule',
      [
        P('A network is a chain of small steps: the output of one step feeds the next. The **chain rule** says that the effect of the first step on the final result is the **product of the effects along the way**.'),
        CODE('x -> a = 2*x -> b = a + 1 -> L = b*b\n\ndL/dx = (dL/db) * (db/da) * (da/dx)'),
        P('Here `dL/db = 2b`, `db/da = 1` and `da/dx = 2`. If `x = 3`, then `a = 6`, `b = 7`, and the effect of `x` on `L` is 2 × 7 × 1 × 2 = 28.'),
      ],
      predict(
        'q2',
        'Using the chain rule for the example above (x = 3), what does this print?',
        'x = 3\na = 2 * x\nb = a + 1\ndL_db = 2 * b\ndb_da = 1\nda_dx = 2\nprint(dL_db * db_da * da_dx)',
        ['28', 'b is 7, so dL/db = 14. Multiplying along the chain gives 14 × 1 × 2 = 28.'],
        [
          ['14', 'That is only dL/db. The chain rule also multiplies by the later steps (1 and 2).'],
          ['7', 'That is the value of b, not a gradient.'],
          ['49', 'That is the value of the loss (7 × 7), not its gradient.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Going backwards through one node',
      [
        P('Backpropagation works backwards from the loss. At each step, it takes the gradient coming from the **later** step (called the **upstream gradient**) and multiplies it by the **local gradient** of this step. For a multiplication `c = a * b`, the local gradient with respect to `a` is `b`, and with respect to `b` is `a`. For an addition, both local gradients are 1, so the upstream gradient is passed along unchanged.'),
        TABLE(
          ['Step', 'Gradient to a', 'Gradient to b'],
          ['c = a + b', 'upstream', 'upstream'],
          ['c = a × b', 'upstream × b', 'upstream × a'],
        ),
      ],
      predict(
        'q3',
        'In `c = a * b`, with a = 3 and b = 4, the upstream gradient of the loss with respect to `c` is 2. What does this print for the gradients of `a` and `b`?',
        'a, b = 3, 4\nupstream = 2\nprint(upstream * b, upstream * a)',
        ['8 6', 'The gradient to a is upstream × b = 2 × 4 = 8. The gradient to b is upstream × a = 2 × 3 = 6.'],
        [
          ['6 8', 'These are swapped. The gradient to a uses b, and the gradient to b uses a.'],
          ['2 2', 'For addition the upstream gradient is passed through. For multiplication it is scaled by the other input.'],
          ['12 12', 'The product a × b is 12, but the gradients multiply the upstream value by the other input.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A whole neuron, backwards',
      [
        P('Take a neuron with the prediction `z = w*x + b` and the loss `L = (z - y)²`. Going backwards: first the loss, then the sum, then the multiplication.'),
        FLOW(['L = (z − y)²'], ['dL/dz = 2(z − y)'], ['dL/dw = dL/dz × x'], ['dL/db = dL/dz × 1']),
      ],
      predict(
        'q4',
        'With w = 2, x = 3, b = 1 and the target y = 10, what does this print for dL/dw and dL/db?',
        'w, x, b, y = 2, 3, 1, 10\nz = w * x + b\ndL_dz = 2 * (z - y)\nprint([dL_dz * x, dL_dz * 1])',
        ['[-18, -6]', 'z = 7, so dL/dz = 2 × (7 − 10) = −6. Then dL/dw = −6 × 3 = −18 and dL/db = −6 × 1 = −6.'],
        [
          ['[18, 6]', 'The signs are wrong. z is below the target, so the error is negative.'],
          ['[-6, -6]', 'dL/dw also multiplies by x (3), which gives −18.'],
          ['[-18, -18]', 'The bias has a local gradient of 1, so dL/db equals dL/dz (−6).'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When a value is used more than once',
      [
        P('If one value feeds into **several** later steps, each of those paths sends back its own gradient, and the gradients are **added up**. This is why implementations use `+=` when storing gradients, and why gradients must be reset to zero before each new step.'),
        NOTE('Forgetting to reset gradients is one of the most common bugs in training loops. You will meet it again in the PyTorch lessons.'),
      ],
      mc(
        'q5',
        'In `y = x * x`, the value `x` is used twice. What is dy/dx at x = 3?',
        ['6: each use contributes 3, and the two contributions add up', 'Treat it as a * b with a = b = x: each path contributes x, so the total is 2x = 6.'],
        [
          ['3', 'That counts only one of the two paths.'],
          ['9', 'That is the value of y. The gradient is 2x.'],
          ['0', 'The value of y clearly changes as x changes, so the gradient is not zero.'],
        ],
      ),
    ),
    piece(
      'Why activations matter for gradients',
      [
        P('Each activation function has a local gradient too. **ReLU** passes the upstream gradient through unchanged when its input was positive, and blocks it (gradient 0) when the input was negative. **Sigmoid** and **tanh** have gradients that shrink towards 0 at both ends. In a deep network, these small numbers multiply along the chain, so the gradient reaching the early layers can become tiny. This is the **vanishing gradient** problem, and it is a big reason ReLU took over.'),
      ],
      mc(
        'q6',
        'In a deep network with sigmoid activations, the early layers barely learn. What is the most likely reason?',
        ['The gradients shrink as they are multiplied through many small local gradients, so they almost vanish', 'Sigmoid\'s local gradient is at most 0.25, so a long chain of them multiplies down to nearly zero.'],
        [
          ['The loss is too small', 'The loss value itself is not the problem. It is the gradient reaching early layers.'],
          ['There are too many outputs', 'The number of outputs does not explain slow learning in early layers.'],
          ['The forward pass is skipped', 'Without a forward pass there would be no loss at all.'],
        ],
      ),
    ),
    piece(
      'The whole algorithm in order',
      [
        P('Putting it together, one training step is:'),
      ],
      arrange(
        'q7',
        'Put the steps in order, from the start of a training step to the end.',
        [
          [0, 'Forward pass: compute predictions and the loss'],
          [0, 'Start at the loss, with gradient 1'],
          [0, 'Move backwards, multiplying upstream and local gradients'],
          [0, 'Update every weight using its gradient'],
        ],
        {
          solution: 'Forward pass, start at the loss, move backwards, update',
          correct: 'Yes. Backpropagation needs the numbers saved during the forward pass, then sweeps back from the loss, and only then are the weights updated.',
          wrong: 'The backward sweep needs the forward pass first, and the weights are updated only once all gradients are known.',
        },
      ),
    ),
  ],
  summary: [
    'A gradient says how the loss changes when one weight is nudged. Training needs it for every weight.',
    'The chain rule: the effect of an early step on the loss is the product of the effects along the chain.',
    'Backpropagation sweeps backwards, multiplying each upstream gradient by the local gradient. Addition passes it on, multiplication scales it by the other input, and gradients from multiple uses add up.',
    'Small local gradients (sigmoid, tanh) can make gradients vanish in deep networks. ReLU helps.',
  ],
  goDeeper: [MICROGRAD, D2L],
})
