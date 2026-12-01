import { CODE, FLOW, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, forward propagation and loss (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const MICROGRAD = { label: 'micrograd: a tiny neural network engine (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }

export default lesson({
  id: 'nn-forward-loss',
  title: 'The forward pass and the loss',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'The forward pass',
      [
        P('Running data through the network, layer by layer, from input to prediction, is called the **forward pass**. Nothing is learned during it. It simply computes what the network currently predicts, using its current weights.'),
        FLOW(['Input x'], ['Layer 1: weighted sum + activation'], ['Layer 2: weighted sum'], ['Prediction']),
      ],
      predict(
        'q1',
        'A tiny network has one hidden neuron (weight 3, bias −1, ReLU) feeding one output neuron (weight 0.5, bias 1, no activation). What does this print for the input 2?',
        'x = 2\nh = max(0, 3 * x - 1)\nout = 0.5 * h + 1\nprint(out)',
        ['3.5', 'The hidden neuron computes 3 × 2 − 1 = 5, and ReLU keeps 5. The output is 0.5 × 5 + 1 = 3.5.'],
        [
          ['5.0', 'That is the hidden neuron\'s output. The output neuron still applies its own weight and bias.'],
          ['2.5', 'That leaves out the output bias of 1.'],
          ['1.0', 'ReLU keeps positive values, so the hidden output is 5, not 0.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L] },
    ),
    piece(
      'The loss: one number for "how wrong"',
      [
        P('To improve, the network needs a **single number** that says how wrong its predictions are. That number is the **loss**. A lower loss means better predictions. Training is the search for weights that make the loss small.'),
        P('Which loss to use depends on the task:'),
        TABLE(
          ['Task', 'Common loss'],
          ['Predicting a number (price, temperature)', 'Mean squared error (MSE)'],
          ['Yes/no or multi-class classification', 'Cross-entropy'],
        ),
      ],
      mc(
        'q2',
        'Why does a network need a loss function?',
        ['It turns "how wrong are the predictions" into one number that the training process can try to reduce', 'Without a number to push down, there would be no direction in which to improve the weights.'],
        [
          ['It makes the forward pass faster', 'The loss is computed after the forward pass and does not affect its speed.'],
          ['It chooses how many layers to use', 'The architecture is chosen by you. The loss only scores predictions.'],
          ['It stores the training data', 'The loss is a calculation, not storage.'],
        ],
      ),
    ),
    piece(
      'Mean squared error',
      [
        P('For numeric predictions, take each error (prediction minus target), **square** it, and average. Squaring does two jobs: it makes every error positive, so errors cannot cancel out, and it punishes large errors much more than small ones.'),
        CODE('mse = mean((prediction - target) ** 2)'),
      ],
      predict(
        'q3',
        'The predictions are [2, 4] and the true values are [3, 2]. What does this print?',
        'preds = [2, 4]\ntargets = [3, 2]\nerrors = [p - t for p, t in zip(preds, targets)]\nprint(sum(e * e for e in errors) / len(errors))',
        ['2.5', 'The errors are −1 and 2. Squared they are 1 and 4, and their average is 2.5.'],
        [
          ['0.5', 'That averages the raw errors (−1 and 2), which let the signs cancel. Squaring first avoids that.'],
          ['5.0', 'That is the sum of the squares. MSE divides by the number of examples.'],
          ['1.5', 'Re-compute: (−1)² = 1 and 2² = 4, so the mean is 2.5.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Cross-entropy for classification',
      [
        P('For classification, the network outputs probabilities. **Cross-entropy** looks only at the probability given to the **correct** class and computes **−log(p)**. If the model gives the right class a probability near 1, the loss is near 0. If it gives the right class a tiny probability, the loss becomes very large.'),
        TABLE(
          ['Probability given to the right class', 'Loss (−log p)'],
          ['0.9', '0.105'],
          ['0.5', '0.693'],
          ['0.1', '2.303'],
          ['0.01', '4.605'],
        ),
        NOTE('Cross-entropy punishes being confidently wrong far more than being unsure. That is exactly what you want from a classifier.'),
      ],
      predict(
        'q4',
        'The correct class was given probability 0.8. What does this print?',
        'import math\nprint(round(-math.log(0.8), 3))',
        ['0.223', '−log(0.8) is about 0.223. A fairly confident, correct prediction gives a small loss.'],
        [
          ['0.8', 'That is the probability itself. Cross-entropy takes the negative logarithm of it.'],
          ['2.303', 'That is the loss for a probability of 0.1, not 0.8.'],
          ['0.2', 'That is 1 − 0.8. The loss uses the logarithm, which gives 0.223.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Putting a training step in order',
      [
        P('The forward pass and the loss are the first half of every training step. The second half (backpropagation and the update) comes in the next lessons. Here is the full sequence you will keep seeing.'),
      ],
      arrange(
        'q5',
        'Put the steps of one training step in order.',
        [
          [0, 'Run the inputs forward through the network to get predictions'],
          [0, 'Compare the predictions with the targets to compute the loss'],
          [0, 'Work out how the loss changes with each weight (backpropagation)'],
          [0, 'Adjust the weights a little to reduce the loss'],
        ],
        {
          solution: 'Forward pass, loss, backpropagation, weight update',
          correct: 'Yes. You cannot compute a loss before you have predictions, and you cannot update weights before you know how they affect the loss.',
          wrong: 'Think about what each step needs. The loss needs predictions, and the update needs to know how the loss reacts to each weight.',
        },
      ),
    ),
    piece(
      'Spot the mistake in a loss',
      [
        P('A classic bug is to average the raw errors instead of the squared errors. Positive and negative errors cancel out, and the loss can look perfect while the predictions are bad.'),
      ],
      fixbug(
        'q6',
        'This code is meant to compute the mean squared error, but it reports a loss of 0 for bad predictions. Find the line, then pick the fix.',
        [
          [0, 'preds = [4, 0]'],
          [0, 'targets = [2, 2]'],
          [0, 'errors = [p - t for p, t in zip(preds, targets)]'],
          [0, 'loss = sum(errors) / len(errors)'],
        ],
        4,
        'loss = sum(e * e for e in errors) / len(errors)',
        [
          ['loss = sum(errors)', 'The errors still cancel (2 and −2). Without the division it is also a sum, not a mean.'],
          ['loss = max(errors)', 'That picks one error and ignores the rest. MSE averages the squared errors.'],
          ['loss = len(errors) / sum(errors)', 'That inverts the formula and would divide by zero here.'],
        ],
        {
          lineWhy: { 1: 'These predictions are the input to the calculation. They are fine.', 2: 'The targets are fine.', 3: 'Computing prediction minus target is right. The mistake comes when the errors are combined.' },
          correct: 'The errors are +2 and −2, so a plain average gives 0 even though both predictions are wrong. Squaring first makes every error positive, which gives the correct MSE of 4.',
          verify: [{ py: 'preds = [4, 0]\ntargets = [2, 2]\nerrors = [p - t for p, t in zip(preds, targets)]\nprint(sum(e * e for e in errors) / len(errors))', expect: '4.0' }],
        },
      ),
    ),
  ],
  summary: [
    'The forward pass pushes inputs through the layers with the current weights to produce predictions.',
    'The loss is one number that measures how wrong the predictions are. Training tries to make it small.',
    'MSE (squared errors, averaged) is for numbers. Cross-entropy (−log of the correct class probability) is for classes.',
    'A training step is: forward pass, loss, backpropagation, update.',
  ],
  goDeeper: [D2L, MICROGRAD],
})
