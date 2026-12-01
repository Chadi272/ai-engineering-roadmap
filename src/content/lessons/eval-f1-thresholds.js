import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: precision, recall and F-measures', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#precision-recall-and-f-measures' }

export default lesson({
  id: 'eval-f1-thresholds',
  title: 'F1 and decision thresholds',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 6,
  pieces: [
    piece(
      'One number for both',
      [
        P('Precision and recall pull in opposite directions, so people often want one number that reflects both. The **F1 score** is their **harmonic mean**: `F1 = 2 × precision × recall ÷ (precision + recall)`. Unlike a plain average, it punishes a big gap: if either one is poor, F1 is poor.'),
      ],
      predict(
        'q1',
        'Precision is 0.8 and recall is 0.6. What does this print for F1, and for the plain average?',
        'p, r = 0.8, 0.6\nf1 = 2 * p * r / (p + r)\nprint(round(f1, 3), round((p + r) / 2, 3))',
        ['0.686 0.7', 'F1 is 2 × 0.8 × 0.6 ÷ 1.4 = 0.686, a little below the plain average of 0.7. The harmonic mean always sits below the plain mean unless the two are equal.'],
        [
          ['0.7 0.686', 'The two are swapped. F1, the harmonic mean, is the lower of the two.'],
          ['1.4 0.7', '1.4 is the sum of precision and recall. F1 divides a product by it.'],
          ['0.8 0.6', 'These are the inputs. F1 combines them into one number.'],
        ],
        { py: true },
      ),
      { goDeeper: [SK] },
    ),
    piece(
      'Why not a plain average?',
      [
        P('Imagine a model with precision 1.0 and recall 0.01: it flags almost nothing, but is always right when it does. The plain average is about 0.5, which sounds respectable. The F1 score is about 0.02, which tells the truth.'),
      ],
      predict(
        'q2',
        'Precision is 1.0 and recall is 0.01. What does this print?',
        'p, r = 1.0, 0.01\nprint(round(2 * p * r / (p + r), 3))',
        ['0.02', 'F1 = 2 × 1.0 × 0.01 ÷ 1.01 = about 0.02. A tiny recall drags the score down, however perfect the precision.'],
        [
          ['0.505', 'That is the plain average. F1 is much lower, because it will not let one strong number hide a weak one.'],
          ['1.0', 'Perfect precision does not make F1 perfect, because recall is almost zero.'],
          ['0.01', 'F1 is slightly above the weaker of the two here, about 0.02.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing F1',
      [
        P('F1 is easy to write from precision `p` and recall `r`.'),
      ],
      snippet(
        'q3',
        'Write the expression for the F1 score from precision `p` and recall `r`.',
        {
          placeholder: '...',
          accept: ['2 * p * r / (p + r)', '2 * (p * r) / (p + r)', '(2 * p * r) / (p + r)'],
          hint: 'Twice the product, divided by the sum.',
          near: [[/^\(p\+r\)\/2$/, 'That is the plain average. F1 is the harmonic mean: twice the product divided by the sum.']],
          correct: 'Yes. When p and r are equal, F1 equals them. When they differ, F1 sits closer to the smaller one.',
          wrong: 'Not quite. Multiply p and r, double it, and divide by their sum.',
          verify: [{ py: 'p, r = 0.5, 0.5\nprint(2 * p * r / (p + r))', expect: '0.5' }],
        },
      ),
    ),
    piece(
      'The threshold moves the balance',
      [
        P('A classifier produces a probability, and a **threshold** turns it into a decision. Lowering the threshold flags more cases: **recall rises and precision usually falls**. Raising it does the opposite. So precision and recall are not fixed properties of a model: they depend on where you put the threshold.'),
        TABLE(
          ['Threshold', 'Flags', 'Precision', 'Recall'],
          ['Low', 'Many', 'Lower', 'Higher'],
          ['High', 'Few', 'Higher', 'Lower'],
        ),
      ],
      predict(
        'q4',
        'Four examples have predicted probabilities and true labels. What does this print for precision and recall at thresholds 0.5 and 0.3?',
        'probs = [0.9, 0.6, 0.4, 0.2]\nlabels = [1, 1, 0, 1]\n\nfor t in (0.5, 0.3):\n    pred = [1 if p >= t else 0 for p in probs]\n    tp = sum(1 for a, b in zip(pred, labels) if a == 1 and b == 1)\n    fp = sum(1 for a, b in zip(pred, labels) if a == 1 and b == 0)\n    fn = sum(1 for a, b in zip(pred, labels) if a == 0 and b == 1)\n    print(t, round(tp / (tp + fp), 2), round(tp / (tp + fn), 2))',
        ['0.5 1.0 0.67, then 0.3 0.67 0.67', 'At 0.5 it flags two examples, both correct, so precision is 1.0, but it misses one real positive, so recall is 0.67. At 0.3 it also flags the 0.4 example, which is wrong, so precision falls to 0.67, and recall stays at 0.67.'],
        [
          ['0.5 0.67 1.0, then 0.3 0.67 0.67', 'At threshold 0.5, the two flagged examples are both real positives, so precision is 1.0 and recall is the lower value.'],
          ['0.5 1.0 1.0, then 0.3 1.0 1.0', 'The positive example with probability 0.2 is missed at both thresholds, so recall is never 1.0.'],
          ['0.5 0.5 0.5, then 0.3 0.5 0.5', 'Work out the counts for each threshold. The values are not 0.5.'],
        ],
        { py: true, expect: '0.5 1.0 0.67\n0.3 0.67 0.67' },
      ),
    ),
    piece(
      'Choosing a threshold',
      [
        P('There is no single best threshold. Choose it on **validation data**, based on what matters: a target recall (catch at least 95% of the cases), a minimum precision, or the best F1. You can plot precision and recall against the threshold, or use scikit-learn\'s `precision_recall_curve`.'),
        CODE('from sklearn.metrics import precision_recall_curve\n\nprecision, recall, thresholds = precision_recall_curve(y_val, probs)'),
      ],
      mc(
        'q5',
        'A hospital needs a screening model that finds at least 95% of real cases, and accepts extra follow-up tests. How should it pick the threshold?',
        ['Choose the highest threshold on validation data that still gives at least 95% recall', 'It fixes the requirement (recall) first, and then keeps as many false alarms out as possible.'],
        [
          ['Always use 0.5', '0.5 is a default and need not meet a recall target.'],
          ['Pick the threshold that gives the best accuracy', 'Accuracy ignores the very different costs of the two kinds of mistake.'],
          ['Pick the threshold on the test set until it looks good', 'That makes the test result optimistic. Use validation data.'],
        ],
      ),
    ),
    piece(
      'Macro and micro averages',
      [
        P('With more than two classes, precision, recall and F1 are computed **for each class** and then combined. **Macro** averaging takes the plain average over classes, so every class counts equally, which exposes poor performance on small classes. **Micro** averaging pools all the examples, so large classes dominate.'),
        NOTE('If rare classes matter as much as common ones, look at the macro average.'),
      ],
      mc(
        'q6',
        'A ticket classifier does very well on two common categories and badly on a rare but important one. Which average will show that weakness most clearly?',
        ['The macro average, because it gives every class equal weight', 'A poor score on one class pulls a macro average down noticeably, whereas a micro average is dominated by the big classes.'],
        [
          ['The micro average, because it counts every example', 'Common classes dominate it, so a weak rare class barely shows.'],
          ['Neither: averages cannot reveal anything', 'The choice of average determines what you notice.'],
          ['Accuracy only', 'Accuracy is dominated by the common classes too.'],
        ],
      ),
    ),
  ],
  summary: [
    'F1 is the harmonic mean of precision and recall: 2pr ÷ (p + r). It is low if either is low.',
    'A classifier gives probabilities, and the threshold decides the balance: lower thresholds raise recall and lower precision.',
    'Choose the threshold on validation data from a requirement such as a minimum recall, not by default.',
    'For several classes, the macro average treats every class equally and exposes weak small classes.',
  ],
  goDeeper: [SK],
})
