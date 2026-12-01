import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, modern convolutional networks (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const RESNET = { label: 'Deep Residual Learning for Image Recognition (ResNet paper)', url: 'https://arxiv.org/abs/1512.03385' }
const TORCHVISION = { label: 'torchvision: pretrained models', url: 'https://docs.pytorch.org/vision/stable/models.html' }

export default lesson({
  id: 'cnn-architectures',
  title: 'Classic architectures, from LeNet to ResNet',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 6,
  pieces: [
    piece(
      'A short history',
      [
        P('A few landmark networks show how ideas built on each other. Each one introduced something that is still in use.'),
        TABLE(
          ['Network', 'Year', 'What it showed'],
          ['LeNet-5', '1998', 'A small CNN (conv, pool, fully connected) that could read handwritten digits'],
          ['AlexNet', '2012', 'A deeper CNN trained on GPUs with ReLU and dropout, which won the ImageNet competition by a wide margin and started the deep learning boom'],
          ['VGG', '2014', 'Very deep stacks of small 3 × 3 filters: simple and uniform'],
          ['GoogLeNet (Inception)', '2014', 'Parallel filters of different sizes inside one block, with 1 × 1 convolutions to keep it cheap'],
          ['ResNet', '2015', 'Skip connections, which made networks of 100+ layers trainable'],
        ),
      ],
      mc(
        'q1',
        'Which result in 2012 is widely seen as the start of the deep learning boom in computer vision?',
        ['AlexNet winning the ImageNet competition by a large margin, using GPUs, ReLU and dropout', 'It showed that deep CNNs trained on GPUs could far outperform older methods.'],
        [
          ['LeNet-5 reading digits', 'LeNet came out in 1998 and worked on small images.'],
          ['ResNet reaching 152 layers', 'ResNet came later, in 2015.'],
          ['The invention of the GPU', 'GPUs existed earlier. AlexNet showed their power for deep learning.'],
        ],
      ),
      { goDeeper: [D2L, TORCHVISION] },
    ),
    piece(
      'VGG: small filters, stacked',
      [
        P('VGG\'s insight: instead of one large filter, **stack several 3 × 3 filters**. Two stacked 3 × 3 convolutions see the same 5 × 5 area as one 5 × 5 convolution, but with **fewer parameters** and **an extra non-linearity** in between, so the network can learn more complex features.'),
      ],
      predict(
        'q2',
        'For layers with 64 input and 64 output channels (ignoring biases), what does this print for the weights of two 3 × 3 convolutions versus one 5 × 5 convolution?',
        'c = 64\nprint(2 * 3 * 3 * c * c, 5 * 5 * c * c)',
        ['73728 102400', 'Two 3 × 3 layers have 2 × 9 × 64 × 64 = 73,728 weights. One 5 × 5 layer has 25 × 64 × 64 = 102,400. Stacking small filters is cheaper.'],
        [
          ['102400 73728', 'The numbers are swapped. The two stacked 3 × 3 layers are the cheaper option.'],
          ['36864 102400', 'That counts only one 3 × 3 layer. There are two.'],
          ['73728 73728', 'A 5 × 5 filter has 25 weights per channel pair, which is more than 18.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The deep network problem',
      [
        P('After VGG, people tried going deeper, and found something strange: a 56-layer plain network performed **worse** than a 20-layer one, even on the **training** data. The problem was not overfitting. Very deep networks were simply **hard to optimise**, because gradients struggled to reach early layers and because extra layers had trouble even learning to do nothing.'),
      ],
      mc(
        'q3',
        'A 56-layer plain network has a higher training error than a 20-layer one. What does this tell you?',
        ['It is an optimisation problem, because overfitting would show a low training error and a high validation error', 'Worse training error means the deeper model could not even fit the training data well.'],
        [
          ['It is overfitting', 'Overfitting would give a low training error, not a higher one.'],
          ['The 56-layer network has too little capacity', 'A deeper network has more capacity. It was harder to train.'],
          ['The data must be wrong', 'The same data worked for the shallower network.'],
        ],
      ),
    ),
    piece(
      'ResNet: the skip connection',
      [
        P('ResNet\'s fix is wonderfully simple. Instead of making a block learn the whole output `H(x)`, let it learn only the **change** `F(x)`, and add the input back: **output = F(x) + x**. The added path is called a **skip connection** (or residual connection).'),
        FLOW(['Input x'], ['Conv, norm, ReLU, conv, norm → F(x)'], ['Add the input: F(x) + x'], ['ReLU']),
        P('If a block has nothing useful to add, it can simply learn `F(x) = 0` and pass the input through. And in backpropagation, the gradient has a direct highway through the addition, so it reaches early layers without shrinking. This made networks of 50, 101 and even 152 layers trainable.'),
      ],
      predict(
        'q4',
        'A residual block receives x = 5 and its layers compute F(x) = -1. What does this print as the block output?',
        'x = 5\nF = -1\nprint(F + x)',
        ['4', 'The output is F(x) + x = −1 + 5 = 4. The block only has to learn the small change from its input.'],
        [
          ['-1', 'That is F(x) alone. The skip connection adds the input back.'],
          ['5', 'That would be the input only. The block\'s learned change is added.'],
          ['-5', 'The skip connection adds x, it does not negate it.'],
        ],
        { py: true },
      ),
    ),
    piece(
      '1 × 1 convolutions and bottlenecks',
      [
        P('A **1 × 1 convolution** looks at one pixel position at a time but mixes all channels. It is a cheap way to **change the number of channels**. Deeper ResNets use a **bottleneck**: shrink the channels with a 1 × 1 convolution, do the costly 3 × 3 work on fewer channels, and expand again with another 1 × 1.'),
        CODE('# bottleneck block (idea)\n256 channels -> 1x1 conv -> 64 channels\n64 channels  -> 3x3 conv -> 64 channels\n64 channels  -> 1x1 conv -> 256 channels'),
      ],
      mc(
        'q5',
        'Why does a bottleneck block use 1 × 1 convolutions around the 3 × 3 one?',
        ['They shrink and restore the number of channels, so the expensive 3 × 3 convolution works on far fewer channels', 'That saves computation and parameters while keeping the block\'s input and output sizes.'],
        [
          ['They make the image larger', 'A 1 × 1 convolution keeps the spatial size. It changes channels.'],
          ['They remove the need for ReLU', 'Activations are still used.'],
          ['They replace training', 'The weights are still learned.'],
        ],
      ),
    ),
    piece(
      'Using these in practice',
      [
        P('You will almost never train one of these from scratch. Libraries such as torchvision ship **pretrained** versions (ResNet, EfficientNet, ConvNeXt and more), already trained on millions of images. You load one and **fine-tune** it on your own data, which is the topic of the transfer learning lesson.'),
        NOTE('Skip connections turned out to matter beyond images: every transformer block you will meet later also uses them.'),
      ],
      mc(
        'q6',
        'You need an image classifier for 2,000 photos of your own products. What is the most sensible starting point?',
        ['Start from a pretrained ResNet and fine-tune it on your photos', 'A pretrained network already knows general visual features, so you need much less data and time.'],
        [
          ['Train a 152-layer network from scratch on the 2,000 photos', 'With so little data, a huge network trained from scratch would overfit badly.'],
          ['Use LeNet-5 because it is the oldest', 'Age is not a reason. A pretrained modern network will do better.'],
          ['Avoid neural networks completely', 'For image data, pretrained CNNs are the standard starting point.'],
        ],
      ),
    ),
  ],
  summary: [
    'LeNet showed CNNs work. AlexNet (2012) started the deep learning boom. VGG stacked small 3 × 3 filters. Inception mixed filter sizes.',
    'Very deep plain networks were hard to optimise, with a worse training error, which is not overfitting.',
    'ResNet adds skip connections (output = F(x) + x), so layers learn only the change and gradients flow easily.',
    '1 × 1 convolutions change channel counts cheaply. In practice, you start from a pretrained model and fine-tune it.',
  ],
  goDeeper: [D2L, RESNET, TORCHVISION],
})
