import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, fine-tuning (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const PT_TL = { label: 'PyTorch tutorial: transfer learning for computer vision', url: 'https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html' }
const TV = { label: 'torchvision: pretrained models', url: 'https://docs.pytorch.org/vision/stable/models.html' }

export default lesson({
  id: 'cv-transfer',
  title: 'Transfer learning',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 7,
  pieces: [
    piece(
      'Standing on the shoulders of a trained network',
      [
        P('Training a vision network from scratch needs huge data and compute. But the early and middle layers of a CNN learn very general things: edges, textures, shapes, parts. Those are useful for **almost any image task**. **Transfer learning** reuses a network pretrained on a large dataset (usually ImageNet, with over a million images) as the starting point for your own, much smaller problem.'),
        FLOW(['Pretrained network', 'general visual features'], ['Replace the final layer', 'your own classes'], ['Train on your data', 'a few hundred or thousand images']),
      ],
      mc(
        'q1',
        'Why does a network trained on ImageNet help with, say, classifying your own product photos?',
        ['Its early and middle layers have already learned general visual features, like edges and textures, that are useful for almost any image task', 'You only need to adapt the last part to your classes.'],
        [
          ['It memorised your product photos', 'It has never seen your photos. Its features are general.'],
          ['It removes the need for any training', 'You still train, but much less, and on a small dataset.'],
          ['It makes images smaller', 'The transfer is about learned features, not image size.'],
        ],
      ),
      { goDeeper: [D2L, PT_TL, TV] },
    ),
    piece(
      'Two strategies',
      [
        TABLE(
          ['Strategy', 'What you do', 'When it fits'],
          ['Feature extraction', 'Freeze the pretrained layers. Train only a new final layer.', 'Very little data, or images similar to ImageNet'],
          ['Fine-tuning', 'Start from the pretrained weights and train some or all layers, with a small learning rate.', 'More data, or images that differ more from ImageNet'],
        ),
        P('A popular middle path: first train only the new head until it settles, then **unfreeze** the rest and fine-tune everything gently.'),
      ],
      mc(
        'q2',
        'You have only 300 labelled photos of five kinds of plants, similar to everyday photographs. Which approach is the safest to start with?',
        ['Feature extraction: freeze the pretrained layers and train only a new final layer', 'With very little data, training millions of weights risks overfitting. Training just the head keeps the model stable.'],
        [
          ['Train all layers from random weights', 'That would overfit badly with 300 images.'],
          ['Fine-tune every layer with a very large learning rate', 'A large learning rate would destroy the useful pretrained weights.'],
          ['Do not train at all and guess', 'A trained head is needed to map features to your classes.'],
        ],
      ),
    ),
    piece(
      'Replacing the head',
      [
        P('The last layer of an ImageNet model outputs 1,000 scores, one per ImageNet class. You replace it with a new layer that outputs one score per **your** class. A new layer is created trainable and randomly initialised.'),
        CODE('from torchvision import models\n\nmodel = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)\nmodel.fc = nn.Linear(model.fc.in_features, 5)   # 5 classes'),
      ],
      predict(
        'q3',
        'The ResNet-18 head receives 512 features and you have 5 classes. What does this print for the number of parameters in the new layer?',
        'print(512 * 5 + 5)',
        ['2565', '512 × 5 = 2,560 weights, plus 5 biases. With feature extraction, only these 2,565 numbers are trained, out of over 11 million in the whole network.'],
        [
          ['2560', 'That counts the weights only. The biases are parameters too.'],
          ['517', 'That adds instead of multiplying.'],
          ['5', 'That is only the number of biases.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Freezing, in the right order',
      [
        P('To freeze the pretrained layers, set `requires_grad = False` on their parameters. The order matters: a **new** layer is trainable by default, so replace the head **after** the freezing loop. If you freeze last, you freeze your new head too, and then nothing useful can be learned.'),
      ],
      fixbug(
        'q4',
        'Training seems to run, but the loss never improves. The goal is to train only the new head. Find the line, then pick the fix.',
        [
          [0, 'model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)'],
          [0, 'model.fc = nn.Linear(model.fc.in_features, 5)'],
          [0, 'for p in model.parameters():'],
          [1, 'p.requires_grad = False'],
        ],
        2,
        'Move the head replacement to after the freezing loop',
        [
          ['Remove the freezing loop completely', 'Then every layer is trained, which is not feature extraction and risks overfitting on small data.'],
          ['Change `requires_grad = False` to `True`', 'That would train all layers rather than just the head.'],
          ['Use `nn.Linear(5, 5)` for the head', 'The head must match the 512 features it receives.'],
        ],
        {
          lineWhy: { 1: 'Loading the pretrained model is the right first step.', 3: 'The loop is fine. The problem is when it runs relative to the head.', 4: 'Freezing is what we want for the pretrained layers.' },
          correct: 'The freezing loop runs over every parameter, including the new head, which was already attached. Freeze the pretrained network first, then attach the new head, so only the head stays trainable.',
        },
      ),
    ),
    piece(
      'Fine-tuning carefully',
      [
        P('When you fine-tune, protect the pretrained knowledge: use a **small learning rate** for the pretrained layers (for example 10 to 100 times smaller than for the new head), and consider unfreezing gradually from the top. Pretrained weights are already good, and a large learning rate would overwrite them. Also keep the **same normalisation** the model was pretrained with.'),
        NOTE('"Catastrophic forgetting" is when aggressive fine-tuning wipes out the general features you wanted to reuse.'),
      ],
      mc(
        'q5',
        'During fine-tuning, accuracy gets worse after a few epochs, and the loss spikes. What is a likely cause and fix?',
        ['The learning rate is too high for pretrained layers, which damages them. Lower it, especially for the pretrained part', 'Small learning rates preserve useful pretrained features while adapting gently.'],
        [
          ['The pretrained weights are too good, so remove them', 'Pretrained weights are the point of transfer learning.'],
          ['There are too few output classes', 'The number of classes does not cause a spike in loss.'],
          ['The images are in colour', 'Colour is normal for these models.'],
        ],
      ),
    ),
    piece(
      'Choosing a pretrained model',
      [
        P('Check three things: the **task match** (a model trained on photos transfers well to other photos, less well to X-rays or satellite images, although it often still helps), the **size and speed** (a small model like ResNet-18 or MobileNet for phones, a larger one for accuracy), and the **expected input** (size and normalisation). Libraries like torchvision and Hugging Face list many options with their accuracy and cost.'),
        TABLE(
          ['Need', 'Look at'],
          ['Quick, cheap baseline', 'ResNet-18 or ResNet-50'],
          ['Runs on a phone or edge device', 'MobileNet, EfficientNet-B0'],
          ['Best accuracy, server GPU', 'Larger ConvNeXt or vision transformer models'],
        ),
      ],
      mc(
        'q6',
        'Your app must classify images on a mid-range phone with limited memory. What should you favour?',
        ['A small, efficient pretrained model such as MobileNet, fine-tuned on your data', 'Size and speed matter on the device, and transfer learning keeps the data requirement low.'],
        [
          ['The largest available model, whatever the size', 'It may not fit or run fast enough on a phone.'],
          ['A model trained from scratch on 100 images', 'That would overfit and perform poorly.'],
          ['No model at all', 'An on-device classifier needs a model.'],
        ],
      ),
    ),
  ],
  summary: [
    'Transfer learning starts from a network pretrained on a large dataset, because its early and middle layers hold general visual features.',
    'Feature extraction freezes the pretrained layers and trains a new head (good for little data). Fine-tuning also adapts the pretrained layers, with a small learning rate.',
    'Replace the final layer to match your number of classes, and freeze the pretrained part before attaching the new head.',
    'Match the pretrained model\'s normalisation and choose a model to fit your size and speed needs.',
  ],
  goDeeper: [D2L, PT_TL, TV],
})
