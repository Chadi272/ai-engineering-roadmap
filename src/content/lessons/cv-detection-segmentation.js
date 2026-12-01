import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, object detection and semantic segmentation (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const UNET = { label: 'U-Net: Convolutional Networks for Biomedical Image Segmentation', url: 'https://arxiv.org/abs/1505.04597' }
const YOLO = { label: 'Ultralytics YOLO documentation', url: 'https://docs.ultralytics.com/' }
const SAM = { label: 'Segment Anything (Meta AI)', url: 'https://aidemos.meta.com/segment-anything/' }

export default lesson({
  id: 'cv-detection-segmentation',
  title: 'Detection and segmentation',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 7,
  pieces: [
    piece(
      'More than one label per image',
      [
        P('**Classification** answers "what is in this picture?" with one label. Real applications often need more. The main vision tasks form a ladder of detail:'),
        TABLE(
          ['Task', 'Question it answers', 'Output'],
          ['Classification', 'What is this image?', 'One label'],
          ['Object detection', 'What objects are here, and where?', 'A box, a class and a confidence for each object'],
          ['Semantic segmentation', 'What class is every pixel?', 'A label for each pixel (all cars share one label)'],
          ['Instance segmentation', 'Which pixels belong to which object?', 'A separate mask per object (car 1, car 2)'],
        ),
      ],
      mc(
        'q1',
        'A self-checkout camera must find each item in a basket and say where each one is. Which task is this?',
        ['Object detection', 'It needs a box (location), a class and a confidence for every item.'],
        [
          ['Image classification', 'Classification gives one label for the whole image, with no locations.'],
          ['Speech recognition', 'The input is an image, not audio.'],
          ['Regression on a table', 'This task uses an image as input.'],
        ],
      ),
      { goDeeper: [D2L] },
    ),
    piece(
      'Bounding boxes',
      [
        P('A **bounding box** is a rectangle around an object. Two formats are common, and mixing them up is a classic bug:'),
        CODE('xyxy: (x_min, y_min, x_max, y_max)    # two corners\nxywh: (x_min, y_min, width, height)    # corner plus size'),
        P('A detector outputs, for each object it finds: a box, a class and a **confidence score** between 0 and 1. You then keep only detections above a chosen confidence threshold.'),
      ],
      predict(
        'q2',
        'A box is given as (x_min, y_min, width, height) = (10, 20, 30, 40). What does this print for its (x_min, y_min, x_max, y_max) form?',
        'x, y, w, h = 10, 20, 30, 40\nprint((x, y, x + w, y + h))',
        ['(10, 20, 40, 60)', 'The far corner is the near corner plus the size: x_max = 10 + 30 = 40 and y_max = 20 + 40 = 60.'],
        [
          ['(10, 20, 30, 40)', 'That is the same values in the original format. The far corner is not the width and height.'],
          ['(10, 20, 20, 20)', 'The far corner is found by adding the size, not by subtracting.'],
          ['(40, 60, 10, 20)', 'The near corner comes first in this format.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'How detectors work',
      [
        P('Detectors come in two broad styles. **Two-stage** detectors (the R-CNN family, such as Faster R-CNN) first propose regions that might hold an object, then classify and refine each one. They are accurate but slower. **One-stage** detectors (the **YOLO** family, SSD, and transformer-based DETR) predict boxes and classes directly in a single pass over the image. They are fast, and suit real-time video.'),
        FLOW(['Image'], ['CNN or transformer backbone'], ['Predict many candidate boxes'], ['Filter by confidence'], ['Non-max suppression'], ['Final detections']),
      ],
      mc(
        'q3',
        'You need a detector that runs in real time on a video stream. Which style is a natural starting point?',
        ['A one-stage detector such as YOLO, which predicts boxes in a single pass', 'One-stage models are designed for speed.'],
        [
          ['A two-stage detector, because it is always faster', 'Two-stage detectors are usually more accurate but slower.'],
          ['A classification-only model', 'It cannot give locations of objects.'],
          ['A segmentation model with no boxes', 'That is a different task, and it would not be the simplest tool for this need.'],
        ],
      ),
    ),
    piece(
      'Removing duplicate boxes',
      [
        P('A detector often fires several times on the same object, producing overlapping boxes. **Non-max suppression (NMS)** cleans this up. Sort the boxes by confidence, keep the best, throw away other boxes of the same class that overlap it strongly, and repeat with what remains. How "overlap" is measured is the topic of the next lesson (IoU).'),
        NOTE('If your detector reports the same object three times, check the NMS threshold. If it misses objects that are close together, the threshold may be too aggressive.'),
      ],
      mc(
        'q4',
        'A detector returns three boxes around the same dog, with confidences 0.95, 0.80 and 0.60. What does non-max suppression do?',
        ['It keeps the 0.95 box and discards the others that overlap it strongly', 'NMS keeps the most confident box and removes near-duplicates.'],
        [
          ['It keeps all three boxes', 'That would produce duplicates of one object.'],
          ['It averages the three confidence scores into one box', 'NMS keeps and discards. It does not average.'],
          ['It removes the 0.95 box because it is the largest', 'The most confident box is the one it keeps.'],
        ],
      ),
    ),
    piece(
      'Segmentation: a label for every pixel',
      [
        P('Segmentation goes down to individual pixels. The classic architecture is **U-Net** (originally for medical images): an encoder shrinks the image into rich features, and a decoder grows it back to full size, with **skip connections** carrying fine detail across. The output has one score map per class, so its shape is `(classes, height, width)`, and the highest score at each pixel gives its class.'),
        P('Segmentation is used for road scenes in driving, tumour outlines in scans, and background removal in photos.'),
      ],
      predict(
        'q5',
        'An image of 256 × 256 pixels is segmented into 21 classes. How many numbers does the output contain? What does this print?',
        'print(21 * 256 * 256)',
        ['1376256', 'There is a score for each of the 21 classes at each of the 256 × 256 pixels, which is 21 × 65,536 = 1,376,256 numbers.'],
        [
          ['65536', 'That is only one class map. There is one for each class.'],
          ['21', 'That is the number of classes. The output has a score at every pixel.'],
          ['5376', 'That multiplies by the wrong sizes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Foundation models and choosing the task',
      [
        P('Large pretrained models now handle some of this out of the box. **Segment Anything (SAM)** can segment objects from a click or a box prompt without task-specific training, and open-vocabulary detectors can find objects named in plain text. They are a strong first option before collecting your own labelled data.'),
        TABLE(
          ['Need', 'Task', 'Typical tools'],
          ['Is this photo a defect or fine?', 'Classification', 'Fine-tuned CNN'],
          ['Count and locate people or cars', 'Detection', 'YOLO, Faster R-CNN, DETR'],
          ['Measure the area of a lesion', 'Segmentation', 'U-Net, SAM'],
        ),
      ],
      mc(
        'q6',
        'A factory wants to know the exact area of surface damage on each part. Which task fits best?',
        ['Segmentation, because it labels the exact pixels so the damaged area can be measured', 'A bounding box only gives a rough rectangle, which over-counts the area.'],
        [
          ['Classification, because it counts pixels', 'Classification gives one label and no area.'],
          ['Detection with boxes, because boxes measure exact areas', 'Boxes are rectangles and include undamaged pixels.'],
          ['Speech recognition', 'The input is an image.'],
        ],
      ),
    ),
  ],
  summary: [
    'Classification gives one label. Detection adds boxes, classes and confidences. Segmentation labels every pixel (instance segmentation separates objects).',
    'Boxes come in different formats (corners or corner plus size), so check which one you have.',
    'Two-stage detectors are accurate, and one-stage detectors (YOLO) are fast. Non-max suppression removes duplicate boxes.',
    'U-Net-style models output a score map per class. Foundation models like SAM can segment with little or no training.',
  ],
  goDeeper: [D2L, UNET, YOLO, SAM],
})
