import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, padding, strides and pooling (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const CS231N = { label: 'Stanford CS231n: convolutional networks, layer patterns', url: 'https://cs231n.github.io/convolutional-networks/' }

export default lesson({
  id: 'cnn-pooling-stacking',
  title: 'Pooling, padding and stacking layers',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 6,
  pieces: [
    piece(
      'Max pooling: keep the strongest signal',
      [
        P('After a convolution, **pooling** shrinks the feature map. **Max pooling** slides a small window (commonly 2 × 2, moving 2 steps) and keeps only the **largest value** in each window. This halves the height and width, cuts computation, and makes the result a little less sensitive to tiny shifts: if a feature moves by a pixel, the maximum often stays the same.'),
        P('Pooling has **no weights to learn**.'),
      ],
      predict(
        'q1',
        'A row [1, 3, 2, 4] goes through max pooling with a window of 2 and a stride of 2. What does this print?',
        'x = [1, 3, 2, 4]\nprint([max(x[i:i + 2]) for i in range(0, 4, 2)])',
        ['[3, 4]', 'The windows are [1, 3] and [2, 4]. The maximums are 3 and 4.'],
        [
          ['[1, 2]', 'That keeps the first value of each window. Max pooling keeps the largest.'],
          ['[2, 3]', 'These would be averages (average pooling), not maximums.'],
          ['[1, 3, 2, 4]', 'Pooling shrinks the row to half its length.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, CS231N] },
    ),
    piece(
      'Padding: keeping the edges alive',
      [
        P('Without padding, a convolution shrinks the image a little, and pixels at the border are covered by fewer filter positions than pixels in the middle. **Padding** adds a border of zeros around the input. The two common names:'),
        TABLE(
          ['Name', 'Padding', 'Effect (stride 1)'],
          ['valid', 'None', 'The output is smaller than the input'],
          ['same', 'Enough to preserve size (1 for a 3 × 3 filter)', 'The output has the same height and width'],
        ),
      ],
      mc(
        'q2',
        'You want a 3 × 3 convolution to keep the height and width unchanged (stride 1). What padding do you need?',
        ['1 pixel on each side', 'With p = 1 and k = 3, (n + 2 − 3) + 1 = n.'],
        [
          ['No padding', 'Without padding, a 3 × 3 filter makes the output 2 pixels smaller in each dimension.'],
          ['3 pixels on each side', 'That would make the output larger than the input.'],
          ['Padding cannot affect output size', 'Padding changes how many positions the filter fits into.'],
        ],
      ),
    ),
    piece(
      'Stride: moving faster',
      [
        P('Stride is how far the filter moves each step. A stride of 2 skips every other position, which roughly **halves** the output, just like pooling. Many modern networks use strided convolutions instead of separate pooling layers.'),
      ],
      predict(
        'q3',
        'A 64-pixel-wide input goes through a 3 × 3 convolution with padding 1 and stride 2. What does this print for the output width?',
        'n, k, p, s = 64, 3, 1, 2\nprint((n + 2 * p - k) // s + 1)',
        ['32', '(64 + 2 − 3) ÷ 2 rounds down to 31, plus 1 gives 32. A stride of 2 halves the width.'],
        [
          ['64', 'That would be a stride of 1. Stride 2 skips every other position.'],
          ['31', 'The formula adds 1 after dividing.'],
          ['62', 'That is the size with stride 1 and no padding.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Stacking grows the receptive field',
      [
        P('Each output number depends on a patch of the input, called its **receptive field**. A single 3 × 3 convolution sees 3 × 3 pixels. Stack a second 3 × 3 convolution on top, and each of its outputs depends on a 5 × 5 patch of the original. Every extra 3 × 3 layer adds 2 to the receptive field. Pooling and stride grow it even faster. This is how deep layers "see" large parts of the image while each filter stays tiny.'),
      ],
      predict(
        'q4',
        'Three 3 × 3 convolutions (stride 1) are stacked. What does this print for the receptive field?',
        'rf = 1\nfor _ in range(3):\n    rf += 2\nprint(rf)',
        ['7', 'The receptive field starts at 1 and grows by 2 for each layer: 3, 5, then 7. Three small filters see a 7 × 7 area.'],
        [
          ['9', 'Each 3 × 3 layer adds 2 pixels, not 3.'],
          ['3', 'That is a single layer. Stacking widens what each output can see.'],
          ['27', 'The receptive field grows additively here, not by multiplication.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The classic recipe',
      [
        P('A typical CNN repeats a block of convolution, activation and pooling. As you go deeper, the **spatial size shrinks** and the **number of channels grows**: the network trades "where" for "what". At the end, the feature maps are **flattened** and fed to fully connected layers that produce the class scores.'),
        FLOW(['Image 3×32×32'], ['Conv + ReLU + pool: 16×16×16'], ['Conv + ReLU + pool: 32×8×8'], ['Flatten: 2048'], ['Linear: 10 scores']),
        CODE('model = nn.Sequential(\n    nn.Conv2d(3, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n    nn.Conv2d(16, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),\n    nn.Flatten(),\n    nn.Linear(32 * 8 * 8, 10),\n)'),
      ],
      predict(
        'q5',
        'After the first block in the example above, the shape is 16 channels of 16 × 16. How many numbers does `Flatten` produce for that one tensor?',
        'print(16 * 16 * 16)',
        ['4096', '16 channels × 16 height × 16 width = 4,096 values.'],
        [
          ['256', 'That is only one channel (16 × 16). There are 16 channels.'],
          ['48', 'That adds the dimensions. Flattening multiplies them.'],
          ['16', 'That is only the number of channels.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The flatten-size bug',
      [
        P('The most common shape bug in CNNs is getting the size of the first fully connected layer wrong. Work it out from the pooling: each 2 × 2 pool halves the height and width.'),
      ],
      fixbug(
        'q6',
        'A 32 × 32 image goes through a conv layer with 16 filters (3 × 3, padding 1), then a 2 × 2 max pool, then is flattened. The code crashes with a shape mismatch. Find the line, then pick the fix.',
        [
          [0, 'nn.Conv2d(3, 16, 3, padding=1), nn.ReLU(),'],
          [0, 'nn.MaxPool2d(2),'],
          [0, 'nn.Flatten(),'],
          [0, 'nn.Linear(16 * 32 * 32, 10),'],
        ],
        4,
        'nn.Linear(16 * 16 * 16, 10),',
        [
          ['nn.Linear(3 * 32 * 32, 10),', 'That is the size of the original input. The tensor after conv and pooling has 16 channels at half the size.'],
          ['nn.Linear(16 * 16, 10),', 'That forgets the 16 channels. All of them are flattened.'],
          ['nn.Linear(32 * 32, 10),', 'That ignores both the channels and the effect of pooling.'],
        ],
        {
          lineWhy: { 1: 'Padding 1 with a 3 × 3 filter keeps the size at 32 × 32. The layer is fine.', 2: 'Pooling is fine. It halves the height and width.', 3: 'Flatten is fine. It just turns the tensor into one long vector.' },
          correct: 'The convolution keeps 32 × 32 with 16 channels. Pooling halves this to 16 × 16, so flatten produces 16 × 16 × 16 = 4096 values, and the linear layer must expect that many.',
        },
      ),
    ),
    piece(
      'Global average pooling',
      [
        P('Flattening a big feature map into a linear layer needs many weights. A popular alternative is **global average pooling**: average each channel\'s whole feature map into a single number. That turns, for example, 512 channels of 7 × 7 into just 512 numbers, with **no extra parameters**. It also lets the same network accept images of different sizes.'),
        NOTE('Most modern CNNs end with global average pooling followed by one linear layer.'),
      ],
      mc(
        'q7',
        'What does global average pooling do to a feature map of shape (512, 7, 7)?',
        ['It averages each of the 512 channels over its 7 × 7 grid, giving 512 numbers', 'Each channel is summarised by its mean, with no weights to learn.'],
        [
          ['It keeps only the largest of all 25,088 values', 'That would be global max pooling, and it would produce one number in total.'],
          ['It adds 512 more channels', 'Pooling shrinks the map. It does not add channels.'],
          ['It trains 512 × 7 × 7 new weights', 'Pooling has no learnable weights.'],
        ],
      ),
    ),
  ],
  summary: [
    'Max pooling keeps the largest value in each small window, which shrinks the map and adds a little tolerance to shifts. It has no weights.',
    'Padding keeps the borders alive and controls the output size. A larger stride shrinks the output faster.',
    'Stacked layers grow the receptive field, so deep layers see large regions of the image.',
    'The classic recipe: conv, activation and pooling blocks (smaller maps, more channels), then flatten or global average pooling, then a linear layer. Check the flatten size carefully.',
  ],
  goDeeper: [D2L, CS231N],
})
