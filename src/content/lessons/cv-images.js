import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, computer vision (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const CS231N = { label: 'Stanford CS231n: image classification', url: 'https://cs231n.github.io/classification/' }
const TV = { label: 'torchvision transforms', url: 'https://docs.pytorch.org/vision/stable/transforms.html' }

export default lesson({
  id: 'cv-images',
  title: 'Images as numbers',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 6,
  pieces: [
    piece(
      'A picture is a grid of numbers',
      [
        P('A computer sees an image as a grid of **pixels**, and each pixel is a number (or a few numbers). In a **grayscale** image, each pixel is one value from **0 (black) to 255 (white)**. A **colour** image has three values per pixel, for **red, green and blue** (the **RGB channels**).'),
        TABLE(
          ['Image', 'Array shape (height, width, channels)', 'Numbers'],
          ['28 × 28 grayscale digit', '(28, 28) or (28, 28, 1)', '784'],
          ['224 × 224 colour photo', '(224, 224, 3)', '150,528'],
          ['1080p colour frame', '(1080, 1920, 3)', '6,220,800'],
        ),
      ],
      predict(
        'q1',
        'How many numbers are there in a 224 × 224 colour image? What does this print?',
        'h, w, c = 224, 224, 3\nprint(h * w * c)',
        ['150528', 'Each of the 224 × 224 pixels has three channel values, so 50,176 × 3 = 150,528.'],
        [
          ['50176', 'That counts pixels, not channel values. Each colour pixel has three.'],
          ['224', 'That is only the width.'],
          ['672', 'That adds the sizes. The count is the product.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, CS231N] },
    ),
    piece(
      'Scaling and normalising',
      [
        P('Networks train best when the input numbers are small and centred. So images go through two steps: **scale** the pixel values from 0–255 to **0–1** (divide by 255), then **normalise** each channel by subtracting a mean and dividing by a standard deviation: `(x − mean) / std`. Pretrained models expect the **specific mean and standard deviation** they were trained with, such as the ImageNet values.'),
      ],
      predict(
        'q2',
        'A pixel has been scaled to 0.8. The channel mean is 0.5 and the standard deviation is 0.25. What does this print after normalising?',
        'x, mean, std = 0.8, 0.5, 0.25\nprint(round((x - mean) / std, 2))',
        ['1.2', 'The pixel is 0.3 above the mean, and 0.3 ÷ 0.25 = 1.2 standard deviations.'],
        [
          ['0.3', 'That is the difference from the mean. It still needs dividing by the standard deviation.'],
          ['0.8', 'That is the original value. Normalisation shifts and scales it.'],
          ['-1.2', 'The pixel is above the mean, so the result is positive.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Channel order and layout',
      [
        P('Libraries disagree about how to arrange the same image, and this causes many silent bugs.'),
        TABLE(
          ['Source', 'Layout', 'Colour order'],
          ['PIL / Pillow, torchvision', 'Height × width × channels (before ToTensor)', 'RGB'],
          ['OpenCV (cv2.imread)', 'Height × width × channels', 'BGR (blue first)'],
          ['PyTorch tensors', 'Channels × height × width', 'RGB'],
          ['TensorFlow / Keras', 'Height × width × channels', 'RGB'],
        ),
        NOTE('A model fed BGR images when it expects RGB will not crash. It will just be quietly worse, because red and blue are swapped.'),
      ],
      mc(
        'q3',
        'You load images with OpenCV and feed them to a model trained on RGB images. Accuracy is oddly poor, but there are no errors. What is the likely cause?',
        ['OpenCV loads channels in BGR order, so red and blue are swapped compared with what the model was trained on', 'Convert the colour order (for example with `cv2.cvtColor`) before feeding the model.'],
        [
          ['The images are too large', 'A size mismatch would normally raise an error or be resized explicitly.'],
          ['OpenCV removes the green channel', 'It keeps all three channels. It just orders them differently.'],
          ['The model needs more epochs', 'The input is wrong, so more training would not fix it.'],
        ],
      ),
    ),
    piece(
      'Reordering dimensions',
      [
        P('PyTorch wants **channels first**, while most image loaders give **channels last**. Moving the last dimension to the front is a re-ordering of the axes.'),
        CODE('tensor = image.permute(2, 0, 1)    # (H, W, C) -> (C, H, W)'),
      ],
      predict(
        'q4',
        'A shape (224, 224, 3) is reordered to channels first. What does this print?',
        'shape = (224, 224, 3)\nprint((shape[2], shape[0], shape[1]))',
        ['(3, 224, 224)', 'The channel dimension (index 2) moves to the front, followed by height and width.'],
        [
          ['(224, 224, 3)', 'That is the original order.'],
          ['(3, 3, 224)', 'Each dimension must appear exactly once.'],
          ['(224, 3, 224)', 'The channels go first for PyTorch.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Resizing',
      [
        P('Most networks need a fixed input size (such as 224 × 224), but photos come in all shapes. Common choices: **resize** so the shorter side is the target and then **crop the centre**, or **resize directly** to a square (which can stretch the picture), or **pad** to a square (which keeps the aspect ratio). Whatever you choose, apply the **same** steps at training and at prediction.'),
        FLOW(['Load the image'], ['Resize'], ['Crop to the size'], ['Scale to 0–1'], ['Normalise'], ['To tensor']),
      ],
      mc(
        'q5',
        'A model was trained with a centre crop after resizing. In production, a developer squeezes each photo directly into a square instead. What is likely to happen?',
        ['The inputs look different from what the model was trained on (stretched objects), so accuracy probably drops without any error message', 'Preprocessing at prediction time must match training exactly.'],
        [
          ['Accuracy improves because squeezing keeps all of the image', 'A different preprocessing can change object shapes and hurt performance.'],
          ['The model automatically adapts to the new preprocessing', 'Models do not adapt at prediction time.'],
          ['Nothing changes at all', 'Different preprocessing usually shifts the input distribution.'],
        ],
      ),
    ),
    piece(
      'The transforms pipeline',
      [
        P('In PyTorch, you chain the steps with torchvision. Keep the **same pipeline** (minus any random augmentation) for validation and prediction.'),
        CODE('from torchvision import transforms as T\n\npreprocess = T.Compose([\n    T.Resize(256),\n    T.CenterCrop(224),\n    T.ToTensor(),                     # to 0-1, and channels first\n    T.Normalize(mean=[0.485, 0.456, 0.406],\n                std=[0.229, 0.224, 0.225]),\n])'),
        P('The two lists of numbers are the standard ImageNet means and standard deviations. Use them with models pretrained on ImageNet.'),
      ],
      mc(
        'q6',
        'What does `T.ToTensor()` do to an image loaded with PIL?',
        ['It converts it to a tensor with channels first and scales the pixel values from 0–255 to 0–1', 'It combines the layout change and the scaling in one step.'],
        [
          ['It normalises with the ImageNet mean and std', 'That is `T.Normalize`, a separate step.'],
          ['It crops the centre of the image', 'That is `T.CenterCrop`.'],
          ['It converts the image to grayscale', 'Colour is preserved.'],
        ],
      ),
    ),
  ],
  summary: [
    'An image is a grid of numbers: 0–255 per pixel, with three channels for colour. A 224 × 224 colour image has 150,528 numbers.',
    'Scale to 0–1, then normalise with a mean and std, using the values the pretrained model expects.',
    'PyTorch is channels-first, most loaders are channels-last, and OpenCV uses BGR instead of RGB. These mismatches fail silently.',
    'Resize, crop and normalise the same way at training and prediction time.',
  ],
  goDeeper: [D2L, CS231N, TV],
})
