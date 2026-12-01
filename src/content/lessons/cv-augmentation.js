import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, image augmentation (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const TV = { label: 'torchvision: transforming and augmenting images', url: 'https://docs.pytorch.org/vision/stable/transforms.html' }
const ALBUMENTATIONS = { label: 'Albumentations: a fast image augmentation library', url: 'https://albumentations.ai/docs/' }

export default lesson({
  id: 'cv-augmentation',
  title: 'Data augmentation',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 6,
  pieces: [
    piece(
      'More data from the data you have',
      [
        P('Deep networks hunger for data, and collecting and labelling images is expensive. **Data augmentation** creates new training examples by **randomly altering existing ones** in ways that do not change what the picture shows. A photo of a cat that is flipped, slightly cropped or a little darker is still a cat.'),
        P('The network never sees exactly the same image twice, so it cannot simply memorise the training set. It learns what stays the same: the cat itself. This is a powerful form of regularisation.'),
      ],
      mc(
        'q1',
        'What is the main purpose of data augmentation?',
        ['To show the model many realistic variations of each image, so it learns what stays the same and overfits less', 'Randomly varied versions of the data teach the model to be robust to those changes.'],
        [
          ['To reduce the size of the dataset', 'Augmentation effectively expands the variety of the data.'],
          ['To make the labels more accurate', 'It does not change labels. It changes the pictures.'],
          ['To skip the training step', 'Augmentation happens as part of training.'],
        ],
      ),
      { goDeeper: [D2L, TV] },
    ),
    piece(
      'Common augmentations',
      [
        TABLE(
          ['Augmentation', 'What it does', 'Makes the model robust to'],
          ['Horizontal flip', 'Mirrors the image', 'Left/right orientation'],
          ['Random crop and resize', 'Takes a random region', 'Position and scale'],
          ['Rotation', 'Turns by a small angle', 'Camera tilt'],
          ['Colour jitter', 'Changes brightness, contrast, saturation', 'Lighting differences'],
          ['Blur and noise', 'Degrades the picture', 'Poor cameras'],
          ['Cutout / random erasing', 'Hides a patch', 'Missing or occluded parts'],
        ),
        CODE('train_tf = T.Compose([\n    T.RandomResizedCrop(224),\n    T.RandomHorizontalFlip(),\n    T.ColorJitter(brightness=0.2, contrast=0.2),\n    T.ToTensor(),\n    T.Normalize(mean, std),\n])'),
      ],
      predict(
        'q2',
        'You combine 2 flip options, 5 crop positions and 3 brightness levels. How many different variants can one picture produce? What does this print?',
        'print(2 * 5 * 3)',
        ['30', 'Independent choices multiply: 2 × 5 × 3 = 30 variants from one picture, and with random continuous changes, there are effectively unlimited versions.'],
        [
          ['10', 'That adds the options. Independent choices multiply.'],
          ['3', 'That is only the brightness options.'],
          ['15', 'That leaves out one of the choices. All three combine.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The label must stay true',
      [
        P('Only use augmentations that **keep the label correct** for your problem. A horizontal flip is fine for cats and cars. But for **handwritten digits** a vertical flip can turn a 6 into something like a 9. For **text**, a flip makes it unreadable. For **medical images**, a flip may swap left and right sides, which matters. Think about your task before you pick augmentations.'),
      ],
      mc(
        'q3',
        'You are training a model to read digits in photos of house numbers. Which augmentation is risky?',
        ['A 180° rotation, because a 6 would turn into a 9', 'It changes what the digit means, so the label would no longer be true.'],
        [
          ['A slight brightness change', 'Lighting changes do not alter which digit it is.'],
          ['A small random crop', 'A small crop keeps the digit recognisable.'],
          ['A little blur', 'Mild blur imitates a poor camera without changing the digit.'],
        ],
      ),
    ),
    piece(
      'Training only, not validation',
      [
        P('Random augmentation belongs **only in the training pipeline**. Validation and test images should be processed in a **fixed, deterministic** way (resize, centre crop, normalise), otherwise your measurements become noisy and the validation score no longer tells you how the model does on real, unaltered images.'),
      ],
      fixbug(
        'q4',
        'The validation accuracy changes from run to run, even with the same model. Find the line, then pick the fix.',
        [
          [0, 'train_tf = T.Compose([T.RandomResizedCrop(224), T.RandomHorizontalFlip(), T.ToTensor()])'],
          [0, 'val_tf = T.Compose([T.RandomResizedCrop(224), T.RandomHorizontalFlip(), T.ToTensor()])'],
          [0, 'train_set = ImageFolder("train", transform=train_tf)'],
          [0, 'val_set = ImageFolder("val", transform=val_tf)'],
        ],
        2,
        'val_tf = T.Compose([T.Resize(256), T.CenterCrop(224), T.ToTensor()])',
        [
          ['val_tf = T.Compose([T.RandomResizedCrop(224), T.ToTensor()])', 'A random crop is still random, so the results would still vary.'],
          ['train_tf = T.Compose([T.ToTensor()])', 'That removes augmentation from training, where it helps, and leaves the validation problem in place.'],
          ['val_set = ImageFolder("train", transform=val_tf)', 'That would measure on the training data, which defeats the purpose of validation.'],
        ],
        {
          lineWhy: { 1: 'Random augmentation is exactly what the training pipeline should have.', 3: 'Using the training transform for the training set is right.', 4: 'Applying the validation transform to the validation set is right, once that transform is fixed.' },
          correct: 'Validation images should be processed the same way every time. A deterministic resize and centre crop gives a stable, honest measurement.',
        },
      ),
    ),
    piece(
      'Beyond the basics',
      [
        P('More advanced ideas combine images. **Mixup** blends two images and their labels (for example 70% cat and 30% dog, with the label 0.7 cat and 0.3 dog). **CutMix** pastes a patch of one image onto another and mixes the labels in proportion to the area. Both are popular for large image classifiers. **Test-time augmentation** goes the other way: at prediction time, you predict on several altered copies of the input and average the results, for a small accuracy gain at higher cost.'),
        NOTE('Augmentation is almost free, and often gives bigger gains than changing the architecture. It is usually the first thing to try when overfitting.'),
      ],
      predict(
        'q5',
        'Mixup blends two images with the weight 0.7 for image A and 0.3 for image B. For a pixel valued 100 in A and 200 in B, what does this print?',
        'a, b, w = 100, 200, 0.7\nprint(round(w * a + (1 - w) * b, 1))',
        ['130.0', '0.7 × 100 + 0.3 × 200 = 70 + 60 = 130. The labels are blended with the same weights.'],
        [
          ['150.0', 'That is the plain average. The blend here favours image A.'],
          ['170.0', 'That would weight the pixel towards image B.'],
          ['100.0', 'That ignores image B completely.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When to use what',
      [
        P('A practical starting point for photo classification: random resized crop, horizontal flip (if the subject allows it), and a little colour jitter. Increase the strength if the model overfits (training accuracy far above validation accuracy), and reduce it if the model underfits.'),
      ],
      mc(
        'q6',
        'Training accuracy is 99% but validation accuracy is 78%. What is a good first move involving the data?',
        ['Add or strengthen data augmentation, since the model is memorising the training images', 'The large gap signals overfitting, and augmentation regularises.'],
        [
          ['Remove augmentation entirely', 'That would make memorisation easier.'],
          ['Evaluate on the training set instead', 'That would hide the problem rather than fix it.'],
          ['Use a larger learning rate with no changes to the data', 'It does not target the overfitting.'],
        ],
      ),
    ),
  ],
  summary: [
    'Augmentation randomly alters training images (flips, crops, colour changes) to create realistic variety and fight overfitting.',
    'Only use changes that keep the label true: a rotated 6 can become a 9.',
    'Apply random augmentation to training only. Validation and test use a fixed pipeline.',
    'Mixup and CutMix blend images and labels. Test-time augmentation averages predictions over altered copies.',
  ],
  goDeeper: [D2L, TV, ALBUMENTATIONS],
})
