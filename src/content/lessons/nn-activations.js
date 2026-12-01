import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, activation functions (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const PYTORCH_ACT = { label: 'PyTorch documentation: non-linear activations', url: 'https://docs.pytorch.org/docs/stable/nn.html#non-linear-activations-weighted-sum-nonlinearity' }

export default lesson({
  id: 'nn-activations',
  title: 'Activation functions',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'Sigmoid: squash into 0 to 1',
      [
        P('The **sigmoid** squashes any number into the range between 0 and 1: very negative inputs go close to 0, very positive inputs go close to 1, and 0 maps to exactly 0.5. Because the output looks like a probability, sigmoid is used on the **final layer for yes/no predictions**.'),
        CODE('sigmoid(x) = 1 / (1 + exp(-x))'),
        NOTE('Sigmoid was the default hidden-layer activation for decades. It has a flaw: at both ends it is almost flat, so learning signals nearly vanish. You will see why in the backpropagation lessons.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'import math\nx = 0\nprint(round(1 / (1 + math.exp(-x)), 2))',
        ['0.5', 'exp(0) is 1, so the result is 1 ÷ (1 + 1) = 0.5. Sigmoid of 0 is always 0.5.'],
        [
          ['0', 'Sigmoid never outputs exactly 0. It gets close for very negative inputs.'],
          ['1', 'Sigmoid only approaches 1 for large positive inputs. At 0 it is exactly halfway.'],
          ['0.25', 'The result is 1 ÷ (1 + 1), which is 0.5.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L] },
    ),
    piece(
      'Tanh: squash into -1 to 1',
      [
        P('**Tanh** (hyperbolic tangent) looks like a stretched sigmoid, but its output goes from **−1 to 1** and is **centred on zero**. A zero-centred output is easier for the next layer to work with, so tanh was usually preferred over sigmoid in hidden layers. It shares the same flat ends, though.'),
        TABLE(
          ['Function', 'Output range', 'Centred on zero?'],
          ['Sigmoid', '0 to 1', 'No'],
          ['Tanh', '−1 to 1', 'Yes'],
          ['ReLU', '0 to infinity', 'No'],
        ),
      ],
      mc(
        'q2',
        'You need a layer\'s output to represent a probability between 0 and 1 for a yes/no prediction. Which activation fits?',
        ['Sigmoid', 'Its output is always between 0 and 1, so it can be read as a probability.'],
        [
          ['Tanh', 'Tanh gives values between −1 and 1, which are not probabilities.'],
          ['ReLU', 'ReLU can output any positive number, including values above 1.'],
          ['No activation', 'A raw weighted sum can be any number, including negative ones.'],
        ],
      ),
    ),
    piece(
      'ReLU: the workhorse',
      [
        P('**ReLU** (rectified linear unit) is simply `max(0, x)`. It is cheap to compute, does not flatten out for positive inputs, and trains much faster than sigmoid or tanh in deep networks. For these reasons it became the default for hidden layers.'),
        P('Its weakness is the **dying ReLU** problem: if a neuron\'s input is negative for every example, its output and its gradient are both 0, so it can stop learning for good.'),
      ],
      blank(
        'q3',
        'Fill in the blank to write ReLU.',
        'def relu(x):\n    return max(0, ___)',
        ['x'],
        'Yes. The larger of 0 and x keeps positive values and replaces negative ones with 0.',
        'ReLU compares 0 with the input. The input is named x.',
        { verify: [{ py: 'def relu(x):\n    return max(0, x)\nprint(relu(-3), relu(4))', expect: '0 4' }] },
      ),
    ),
    piece(
      'Fixing dead neurons: Leaky ReLU, GELU and SiLU',
      [
        P('**Leaky ReLU** lets a small fraction of negative inputs through (for example 1% of the value), so a neuron never gets completely stuck. **GELU** and **SiLU** (also called Swish) are smooth versions of ReLU that let a small negative signal through. They are common in modern models: GELU is used in many transformers, and SiLU in many recent language models.'),
        TABLE(
          ['Function', 'Idea', 'Where you will see it'],
          ['ReLU', 'Zero for negatives', 'Simple networks, CNNs'],
          ['Leaky ReLU', 'Small slope for negatives', 'When dying neurons are a problem'],
          ['GELU, SiLU', 'Smooth, gentle bend', 'Transformers and language models'],
        ),
      ],
      mc(
        'q4',
        'Many of a network\'s ReLU neurons output 0 for every training example and never recover. Which change targets this problem directly?',
        ['Use Leaky ReLU, so negative inputs still carry a small gradient', 'A small slope for negative values keeps a learning signal flowing, so a neuron can recover.'],
        [
          ['Use sigmoid in the output layer', 'The output layer is not where the dead neurons are.'],
          ['Remove all hidden layers', 'That would make the network linear and far less capable.'],
          ['Make the inputs larger', 'Scaling inputs does not revive neurons that are stuck at zero.'],
        ],
      ),
    ),
    piece(
      'Softmax: turn scores into probabilities',
      [
        P('For **several classes** (is this digit 0, 1, 2 … 9?), the last layer produces one raw score per class, called **logits**. **Softmax** turns them into probabilities that are all positive and **add up to 1**: raise e to each score, then divide by the total.'),
        CODE('softmax(z_i) = exp(z_i) / sum of exp(z_j)'),
        P('The biggest logit gets the biggest probability, and softmax exaggerates differences a little.'),
      ],
      predict(
        'q5',
        'What does this print for the probabilities of three classes with logits 1, 2 and 3?',
        'import math\nlogits = [1, 2, 3]\nexps = [math.exp(z) for z in logits]\nprint([round(e / sum(exps), 3) for e in exps])',
        ['[0.09, 0.245, 0.665]', 'The exponentials are about 2.72, 7.39 and 20.09, which add up to 30.19. Dividing each by the total gives about 0.09, 0.245 and 0.665, and these add up to 1.'],
        [
          ['[0.333, 0.333, 0.333]', 'Softmax keeps the ranking, so the class with the largest logit gets the largest probability.'],
          ['[1, 2, 3]', 'Those are the logits, not probabilities. Probabilities must add up to 1.'],
          ['[0.167, 0.333, 0.5]', 'That divides by the sum of the logits (6). Softmax exponentiates first, which exaggerates the gaps.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A cheat sheet for choosing',
      [
        P('You rarely need to agonise over this. A reliable default:'),
        TABLE(
          ['Where', 'Task', 'Use'],
          ['Hidden layers', 'Most networks', 'ReLU (or GELU or SiLU in transformers)'],
          ['Output layer', 'Yes/no prediction', 'Sigmoid'],
          ['Output layer', 'One of many classes', 'Softmax'],
          ['Output layer', 'A number (price, temperature)', 'None (linear output)'],
        ),
      ],
      mc(
        'q6',
        'You are building a network that predicts a house price in dollars. What should the output layer look like?',
        ['A single neuron with no activation', 'A price can be any positive number. Sigmoid would cap it at 1 and softmax makes no sense for one value.'],
        [
          ['A single neuron with sigmoid', 'Sigmoid limits the output to between 0 and 1, so it could not predict a price in dollars.'],
          ['Ten neurons with softmax', 'Softmax is for choosing between classes, not for predicting a number.'],
          ['A single neuron with tanh', 'Tanh limits the output to between −1 and 1.'],
        ],
      ),
    ),
  ],
  summary: [
    'Sigmoid squashes into 0 to 1 (yes/no outputs). Tanh squashes into −1 to 1 and is zero-centred.',
    'ReLU is max(0, x). It is the default for hidden layers, but neurons can die. Leaky ReLU, GELU and SiLU soften this.',
    'Softmax turns a list of logits into probabilities that add up to 1, for multi-class outputs.',
    'Regression outputs use no activation, so the prediction can be any number.',
  ],
  goDeeper: [D2L, PYTORCH_ACT],
})
