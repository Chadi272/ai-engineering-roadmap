import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, object detection (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const COCO = { label: 'COCO detection evaluation: what the metrics mean', url: 'https://cocodataset.org/#detection-eval' }
const TORCHMETRICS = { label: 'TorchMetrics: mean average precision', url: 'https://lightning.ai/docs/torchmetrics/stable/detection/mean_average_precision.html' }

export default lesson({
  id: 'cv-metrics',
  title: 'Vision metrics: IoU and mAP',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 7,
  pieces: [
    piece(
      'Intersection over union',
      [
        P('How do you score a predicted box against the true one? Accuracy cannot, because a box can be almost right. The standard measure is **Intersection over Union (IoU)**: the area where the two boxes overlap, divided by the area covered by either of them.'),
        CODE('IoU = area of overlap / area of union'),
        TABLE(
          ['IoU', 'Meaning'],
          ['1.0', 'Perfect match'],
          ['About 0.5', 'Roughly half-right, the usual threshold'],
          ['0', 'The boxes do not overlap'],
        ),
      ],
      predict(
        'q1',
        'Box A is (0, 0, 4, 4) and box B is (2, 2, 6, 6), in (x_min, y_min, x_max, y_max) form. What does this print for the IoU?',
        'a = (0, 0, 4, 4)\nb = (2, 2, 6, 6)\nix = max(0, min(a[2], b[2]) - max(a[0], b[0]))\niy = max(0, min(a[3], b[3]) - max(a[1], b[1]))\ninter = ix * iy\narea_a = (a[2] - a[0]) * (a[3] - a[1])\narea_b = (b[2] - b[0]) * (b[3] - b[1])\nprint(round(inter / (area_a + area_b - inter), 3))',
        ['0.143', 'The overlap is 2 × 2 = 4. Each box has area 16, so the union is 16 + 16 − 4 = 28. IoU = 4 ÷ 28 ≈ 0.143.'],
        [
          ['0.25', 'That is the overlap divided by one box (4 ÷ 16). The union counts both boxes minus the overlap.'],
          ['0.5', 'The boxes overlap only in a small corner, so the IoU is low.'],
          ['4.0', 'That is the overlap area. IoU is a ratio below 1.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, COCO] },
    ),
    piece(
      'Subtract the overlap once',
      [
        P('The area of the union is the two areas added together, **minus the overlap**, because the overlap would otherwise be counted twice. This is the line people most often get wrong.'),
      ],
      snippet(
        'q2',
        'Write the expression for the union area from `area_a`, `area_b` and `inter`.',
        {
          placeholder: 'area_a + ...',
          accept: ['area_a + area_b - inter', 'area_b + area_a - inter'],
          hint: 'Add the two areas, then take off the overlap that was counted twice.',
          near: [[/^area_a\+area_b$/, 'That counts the overlap twice. Subtract `inter` once.']],
          correct: 'Yes. Added together, the two boxes count the overlap twice, so subtract it once.',
          wrong: 'Not quite. The union is area_a + area_b − inter.',
          verify: [{ py: 'area_a, area_b, inter = 16, 16, 4\nprint(area_a + area_b - inter)', expect: '28' }],
        },
      ),
    ),
    piece(
      'Right or wrong? The IoU threshold',
      [
        P('To decide whether a predicted box counts as correct, pick an **IoU threshold**, commonly 0.5. A detection is a **true positive** if it has the right class and an IoU at or above the threshold with a true box that has not yet been matched. Otherwise, it is a **false positive**. Any true object left unmatched is a **false negative**.'),
      ],
      predict(
        'q3',
        'Three predicted boxes have IoUs of 0.8, 0.4 and 0.6 with their matching true boxes (the class is correct for all three). With a threshold of 0.5, what does this print for the number of true positives?',
        'ious = [0.8, 0.4, 0.6]\nprint(sum(1 for i in ious if i >= 0.5))',
        ['2', 'The boxes with IoU 0.8 and 0.6 pass the 0.5 threshold. The one at 0.4 is a false positive.'],
        [
          ['3', 'The box at 0.4 is below the threshold.'],
          ['1', 'Both 0.8 and 0.6 pass the threshold.'],
          ['0', 'Two of the three are at or above 0.5.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Precision, recall and average precision',
      [
        P('From the true positives (TP), false positives (FP) and false negatives (FN), you get **precision = TP / (TP + FP)** and **recall = TP / (TP + FN)**, as in classification. A detector\'s confidence threshold trades one for the other: a low threshold finds more objects but adds false alarms.'),
        P('To get one number that does not depend on a single threshold, sweep the confidence from high to low, plot precision against recall, and take the **area under that curve**. This is the **average precision (AP)** of one class.'),
      ],
      mc(
        'q4',
        'What does the average precision (AP) of a class summarise?',
        ['How well the detector balances precision and recall across all confidence thresholds, as the area under the precision-recall curve', 'It avoids choosing a single confidence threshold.'],
        [
          ['The share of images with no objects', 'AP is about detection quality for a class.'],
          ['The average box width', 'Box size is not what AP measures.'],
          ['How fast the model runs', 'Speed is measured separately.'],
        ],
      ),
    ),
    piece(
      'mAP: averaging over classes',
      [
        P('**Mean average precision (mAP)** is the average of AP over all classes. Papers and leaderboards often state the IoU threshold: **mAP@0.5** uses a threshold of 0.5, and the **COCO** benchmark\'s headline **mAP@[0.5:0.95]** averages over thresholds from 0.5 to 0.95. That stricter average rewards boxes that fit tightly.'),
        NOTE('Always check which IoU threshold a reported mAP uses, or you may compare numbers that mean different things.'),
      ],
      mc(
        'q5',
        'One paper reports mAP@0.5 = 60, and another reports COCO mAP@[0.5:0.95] = 42. How should you compare them?',
        ['You cannot compare them directly, because they use different IoU criteria', 'The averaged, stricter metric is naturally lower than the loose one.'],
        [
          ['The first model is always better', 'The metrics are not on the same scale.'],
          ['The second model is better because 42 is a smaller number', 'Lower here means stricter scoring, not better quality.'],
          ['Take the average of the two', 'They measure different things, so averaging them has no meaning.'],
        ],
      ),
    ),
    piece(
      'Segmentation: IoU and Dice',
      [
        P('For segmentation, the same idea applies to masks of pixels. **IoU (also called the Jaccard index)** is overlap over union of the two pixel sets. The **Dice score** is `2 × overlap / (size of A + size of B)`, and is also popular, particularly in medical imaging. Plain **pixel accuracy** can mislead: if a lesion covers 1% of the image, predicting "no lesion" everywhere scores 99%.'),
      ],
      predict(
        'q6',
        'The predicted mask contains the pixels {1, 2, 3} and the true mask contains {2, 3, 4}. What does this print for the Dice score?',
        'a = {1, 2, 3}\nb = {2, 3, 4}\nprint(round(2 * len(a & b) / (len(a) + len(b)), 3))',
        ['0.667', 'The overlap is {2, 3}, so 2 pixels. Dice = 2 × 2 ÷ (3 + 3) = 0.667.'],
        [
          ['0.5', 'That is the IoU (2 ÷ 4). Dice is 2 × overlap ÷ the sum of the sizes.'],
          ['1.0', 'The masks only partly overlap.'],
          ['0.333', 'That would be 1 pixel of overlap rather than 2.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'IoU = overlap area ÷ union area, where the union is area A + area B − overlap. A detection is correct when the class matches and the IoU passes a threshold such as 0.5.',
    'AP is the area under the precision-recall curve for one class, and mAP averages it over the classes (COCO also averages over IoU thresholds 0.5 to 0.95).',
    'Always check which IoU threshold a reported mAP uses before comparing.',
    'For segmentation, use IoU or Dice. Plain pixel accuracy is misleading when the object is small.',
  ],
  goDeeper: [D2L, COCO, TORCHMETRICS],
})
