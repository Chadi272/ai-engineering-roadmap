import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, numerical stability, initialization and batch normalization (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const MAKEMORE = { label: 'makemore lectures on initialization and batch norm (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/makemore' }
const BN = { label: 'Batch Normalization (original paper)', url: 'https://arxiv.org/abs/1502.03167' }

export default lesson({
  id: 'nn-init-batchnorm',
  title: 'Initialization and batch normalization',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'Why the starting weights matter',
      [
        P('Before training, the weights need starting values. This choice matters a lot in deep networks. The signal passes through many layers, and at each one it is multiplied by the weights. If the weights are slightly too small, the signal shrinks layer after layer until it **vanishes**. If they are slightly too large, it **explodes**. In both cases, the gradients are useless and training stalls.'),
        FLOW(['Input signal'], ['× 0.5 per layer'], ['… 10 layers …'], ['Almost nothing left']),
      ],
      predict(
        'q1',
        'A signal of size 1 passes through 10 layers, each of which multiplies it by 0.5. What does this print?',
        'signal = 1.0\nfor _ in range(10):\n    signal *= 0.5\nprint(signal)',
        ['0.0009765625', 'Halving ten times gives 1/1024. After only ten layers, the signal is about a thousandth of its original size.'],
        [
          ['0.5', 'That would be after a single layer. It is multiplied again at every layer.'],
          ['5.0', 'The signal shrinks. It does not grow by multiplying with 0.5.'],
          ['0.0', 'It is very small, but not exactly 0.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, MAKEMORE] },
    ),
    piece(
      'Never start with all zeros',
      [
        P('If every weight starts at the same value (such as 0), every neuron in a layer computes exactly the same thing, receives the same gradient, and stays identical to its neighbours forever. This is the **symmetry problem**. The weights must start as **small random numbers** so neurons can become different.'),
        NOTE('Biases can safely start at zero. It is the weights that need randomness.'),
      ],
      mc(
        'q2',
        'All the weights of a hidden layer are initialised to 0. What goes wrong?',
        ['Every neuron in the layer behaves identically and gets identical updates, so they never become different from each other', 'Symmetry is never broken, so the layer acts like a single neuron however many it has.'],
        [
          ['Nothing: zero is the safest starting value', 'Zero weights give identical neurons, which is a real problem.'],
          ['The loss becomes negative', 'The loss does not become negative because of initialisation.'],
          ['The network becomes too large', 'Initialisation does not change the model size.'],
        ],
      ),
    ),
    piece(
      'Scaling the random numbers: Xavier and He',
      [
        P('How large should the random weights be? The right scale depends on the **number of inputs to the layer** (the fan-in). With more inputs, each weight should be smaller, so the sum of many terms keeps a steady size. Two standard rules:'),
        TABLE(
          ['Rule', 'Standard deviation', 'Use with'],
          ['Xavier (Glorot)', 'sqrt(1 / fan_in)', 'Tanh, sigmoid'],
          ['He (Kaiming)', 'sqrt(2 / fan_in)', 'ReLU'],
        ),
        P('He uses a factor of 2 because ReLU zeroes out about half of the values, so the weights need to be a little larger to compensate. Deep learning libraries apply sensible defaults for you, but it helps to know why they exist.'),
      ],
      predict(
        'q3',
        'A ReLU layer has 50 inputs. What does this print for the He standard deviation?',
        'fan_in = 50\nprint(round((2 / fan_in) ** 0.5, 2))',
        ['0.2', 'sqrt(2 ÷ 50) = sqrt(0.04) = 0.2.'],
        [
          ['0.04', 'That is the value inside the square root. The standard deviation is its square root.'],
          ['2', 'The scale shrinks as the number of inputs grows.'],
          ['0.02', 'sqrt(0.04) is 0.2, not 0.02.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Normalising the activations',
      [
        P('Good initialisation helps at the start, but as the weights change during training, the size of each layer\'s activations can drift. **Batch normalization** fixes this by **re-centring and re-scaling the values inside the network**. For each feature, over the current batch, it subtracts the mean and divides by the standard deviation, then applies a learnable scale and shift.'),
        CODE('x_hat = (x - batch_mean) / sqrt(batch_var + eps)\ny = gamma * x_hat + beta'),
        P('The result is steadier training, so you can use larger learning rates and care less about initialisation.'),
      ],
      predict(
        'q4',
        'A batch has values [1, 2, 3, 4, 5], with a mean of 3 and a standard deviation of √2 (about 1.414). What does this print for the first value after normalising?',
        'x = 1\nmean, std = 3, 2 ** 0.5\nprint(round((x - mean) / std, 3))',
        ['-1.414', '(1 − 3) ÷ 1.414 = −1.414. Normalised values have a mean of 0 and a spread of about 1.'],
        [
          ['-2', 'That subtracts the mean but does not divide by the standard deviation.'],
          ['1.414', 'The value is below the mean, so the result is negative.'],
          ['0', 'Only the mean value (3) would be normalised to exactly 0.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Training mode and evaluation mode',
      [
        P('During training, batch norm uses the mean and variance of the **current batch**. At prediction time, you may have a single example, so a batch statistic would make no sense. So the layer also keeps **running averages** of the mean and variance during training, and uses those when you switch to evaluation mode. Forgetting to switch modes is a classic source of wrong predictions.'),
        TABLE(
          ['Mode', 'Which statistics batch norm uses'],
          ['Training', 'The current batch'],
          ['Evaluation', 'The running averages saved during training'],
        ),
      ],
      mc(
        'q5',
        'A model with batch normalization gives odd, inconsistent predictions when you run it on a single example after training. What is a likely cause?',
        ['The model was left in training mode, so it used the statistics of that one example instead of the saved running averages', 'In evaluation mode, batch norm should use the running statistics learned during training.'],
        [
          ['The model has too few parameters', 'The parameter count does not explain a mode-dependent change.'],
          ['The learning rate was too low', 'No learning happens at prediction time.'],
          ['Softmax was applied twice', 'That could cause other problems, but not specifically this one.'],
        ],
      ),
    ),
    piece(
      'LayerNorm: what transformers use',
      [
        P('Batch norm depends on the batch, which is awkward for sequences of different lengths and very small batches. **Layer normalization** normalises across the **features of each single example** instead, so it behaves identically in training and evaluation and does not depend on the batch. Transformers and language models use layer norm for this reason.'),
        TABLE(
          ['', 'Batch norm', 'Layer norm'],
          ['Normalises over', 'The batch, for each feature', 'The features, for each example'],
          ['Depends on batch size', 'Yes', 'No'],
          ['Typical home', 'Image models (CNNs)', 'Transformers'],
        ),
      ],
      mc(
        'q6',
        'Why do transformers use layer normalization rather than batch normalization?',
        ['Layer norm works on each example independently, so it does not depend on batch size or sequence layout, and behaves the same in training and use', 'That makes it reliable with small batches and variable-length text.'],
        [
          ['Layer norm is always faster to compute', 'Speed is not the main reason.'],
          ['Batch norm cannot be used on numbers', 'It works fine on numbers. It simply depends on the batch.'],
          ['Layer norm removes the need for weights', 'The model still has learnable weights.'],
        ],
      ),
    ),
  ],
  summary: [
    'Starting weights matter: too small and the signal vanishes through the layers, too large and it explodes.',
    'Start weights as random numbers (never all identical), scaled to the number of inputs. Xavier suits tanh and sigmoid, He suits ReLU.',
    'Batch normalization re-centres and re-scales activations using batch statistics, which steadies training. At prediction time, it uses saved running averages.',
    'Transformers use layer normalization, which works per example and does not depend on the batch.',
  ],
  goDeeper: [D2L, MAKEMORE, BN],
})
