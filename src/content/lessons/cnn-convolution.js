import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, convolutional neural networks (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const CS231N = { label: 'Stanford CS231n: convolutional networks for visual recognition', url: 'https://cs231n.github.io/convolutional-networks/' }

export default lesson({
  id: 'cnn-convolution',
  title: 'Convolutions and filters',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 7,
  pieces: [
    piece(
      'Why plain layers struggle with images',
      [
        P('A colour photo of 224 × 224 pixels has 224 × 224 × 3 = 150,528 numbers. If you flatten it into a long vector and connect it to a fully connected layer of 1,000 neurons, that single layer needs over **150 million weights**. That is huge, easy to overfit, and it ignores something obvious: **nearby pixels belong together**, and a cat is a cat wherever it appears in the picture.'),
        P('**Convolutional neural networks (CNNs)** solve both problems by using **small filters that slide across the image**, so the same few weights are reused everywhere.'),
      ],
      predict(
        'q1',
        'What does this print for the number of weights in a fully connected layer of 1,000 neurons over a flattened 224 × 224 colour image (ignoring biases)?',
        'print(224 * 224 * 3 * 1000)',
        ['150528000', 'There are 150,528 inputs, and each of the 1,000 neurons connects to every one of them.'],
        [
          ['150528', 'That is the number of inputs. Each neuron has a weight for every input.'],
          ['224000', 'That multiplies only the width and the neurons. Height and colour channels count too.'],
          ['3000', 'That ignores the size of the image completely.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, CS231N] },
    ),
    piece(
      'A filter slides across the input',
      [
        P('A **filter** (or **kernel**) is a small grid of weights, for example 3 × 3. Place it on a patch of the image, multiply each weight by the pixel under it, and add everything up: that gives **one output number**. Then slide the filter one step and repeat. The grid of outputs is called a **feature map**.'),
        FLOW(['Place the filter on a patch'], ['Multiply and add'], ['Write one output number'], ['Slide one step and repeat']),
        NOTE('Strictly, what deep learning libraries call "convolution" is cross-correlation: the filter is not flipped. Because the weights are learned, this makes no practical difference.'),
      ],
      predict(
        'q2',
        'A 1-D filter [1, 0, -1] slides over [1, 2, 3, 4, 5]. What does this print?',
        'x = [1, 2, 3, 4, 5]\nk = [1, 0, -1]\nout = [sum(x[i + j] * k[j] for j in range(3)) for i in range(len(x) - 2)]\nprint(out)',
        ['[-2, -2, -2]', 'Each window gives first minus last: 1 − 3, 2 − 4 and 3 − 5, which is −2 each time. This filter measures how fast the values change.'],
        [
          ['[0, 0, 0]', 'The middle weight is 0, but the first and last still contribute different numbers.'],
          ['[2, 2, 2]', 'The signs are reversed. The first value is subtracted by the last, giving −2.'],
          ['[1, 2, 3, 4, 5]', 'The filter changes the values. It does not copy them.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The same idea in two dimensions',
      [
        P('For an image, the filter is a 2-D grid, and it slides both across and down. Each position gives one number in the feature map.'),
      ],
      predict(
        'q3',
        'A 2 × 2 filter [[1, 0], [0, -1]] slides over a 3 × 3 image. What does this print?',
        'img = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\nk = [[1, 0], [0, -1]]\nout = []\nfor i in range(2):\n    row = []\n    for j in range(2):\n        row.append(sum(img[i + a][j + b] * k[a][b] for a in range(2) for b in range(2)))\n    out.append(row)\nprint(out)',
        ['[[-4, -4], [-4, -4]]', 'Each 2 × 2 window gives its top-left value minus its bottom-right value: 1 − 5, 2 − 6, 4 − 8 and 5 − 9, which is −4 every time. A 3 × 3 image and a 2 × 2 filter give a 2 × 2 output.'],
        [
          ['[[1, 2], [4, 5]]', 'These are the top-left values of each window. The filter also subtracts the bottom-right value.'],
          ['[[4, 4], [4, 4]]', 'The sign is flipped. The filter adds the top-left value and subtracts the bottom-right one.'],
          ['[[-4, -4, -4], [-4, -4, -4], [-4, -4, -4]]', 'Without padding, a 2 × 2 filter over a 3 × 3 image fits in only 2 × 2 positions.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'How big is the output?',
      [
        P('The output size depends on the input size `n`, the filter size `k`, the **padding** `p` (extra border pixels, usually zeros) and the **stride** `s` (how far the filter moves each step).'),
        CODE('output_size = (n + 2*p - k) // s + 1'),
        TABLE(
          ['n', 'k', 'p', 's', 'Output'],
          ['32', '3', '1', '1', '32 (padding keeps the size)'],
          ['32', '5', '0', '1', '28'],
          ['32', '3', '1', '2', '16 (stride halves the size)'],
        ),
      ],
      snippet(
        'q4',
        'Write the expression for the output size, using `n`, `k`, `p` and `s`.',
        {
          placeholder: '(n + ...) // s + 1',
          accept: ['(n + 2 * p - k) // s + 1', '(n - k + 2 * p) // s + 1', '(2 * p + n - k) // s + 1'],
          hint: 'The padding is added on both sides. Subtract the filter size, divide by the stride, and add one.',
          near: [[/^\(n\+p-k\)\/\/s\+1$/, 'Padding is added on both sides of the input, so it counts twice: `2 * p`.']],
          correct: 'Yes. Both sides get padding, the filter takes up k, and the stride divides the remaining travel.',
          wrong: 'Not quite. Use (n + 2*p - k) // s + 1.',
          verify: [{ py: 'n, k, p, s = 32, 5, 0, 1\nprint((n + 2 * p - k) // s + 1)', expect: '28' }],
        },
      ),
    ),
    piece(
      'Many filters, shared weights',
      [
        P('A convolutional layer uses **many filters**, each producing its own feature map. Each filter has weights for **every input channel**, so a 3 × 3 filter on an RGB image has 3 × 3 × 3 = 27 weights, plus 1 bias. The number of filters is the number of **output channels**.'),
        P('The key saving is **weight sharing**: the same 27 weights are used at every position in the image. A filter that detects an edge works wherever the edge appears.'),
      ],
      predict(
        'q5',
        'A convolutional layer takes an RGB image (3 channels) and uses 16 filters of size 3 × 3. How many parameters does it have?',
        'print(3 * 3 * 3 * 16 + 16)',
        ['448', 'Each filter has 3 × 3 × 3 = 27 weights plus 1 bias (28). With 16 filters, that is 448 parameters, in total, however large the image is.'],
        [
          ['432', 'That counts the weights only. Each filter has a bias too.'],
          ['144', 'That ignores the 3 input channels, which each have their own 3 × 3 weights in every filter.'],
          ['150528', 'The number of parameters does not depend on the image size. That is the point of weight sharing.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What filters learn',
      [
        P('Nobody designs the filters by hand. They are **learned** by backpropagation, like every other weight. Early layers tend to learn simple things such as edges and colour changes. Deeper layers combine those into textures, then parts (an eye, a wheel), and finally whole objects.'),
        TABLE(
          ['Layer depth', 'Typically detects'],
          ['First layers', 'Edges, corners, colour blobs'],
          ['Middle layers', 'Textures, repeated patterns, simple shapes'],
          ['Deep layers', 'Parts and whole objects'],
        ),
      ],
      mc(
        'q6',
        'Why does a CNN need far fewer parameters than a fully connected network on the same image?',
        ['It reuses the same small filters at every position, instead of a separate weight for every pixel connection', 'Weight sharing and local connections shrink the parameter count dramatically.'],
        [
          ['It ignores most of the image', 'Every region is processed by the sliding filters.'],
          ['It uses smaller images only', 'CNNs work on full-size images.'],
          ['It has no weights at all', 'The filters are learned weights.'],
        ],
      ),
    ),
  ],
  summary: [
    'A fully connected layer on an image needs millions of weights and ignores image structure.',
    'A convolution slides a small filter over the input and writes one number per position, which forms a feature map.',
    'Output size = (n + 2p − k) // s + 1. A layer has in_channels × k × k × filters weights, plus one bias per filter, regardless of image size.',
    'Filters are learned. Early layers find edges, and deeper layers build up to parts and objects.',
  ],
  goDeeper: [D2L, CS231N],
})
