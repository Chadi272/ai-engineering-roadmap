import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: classification metrics', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics' }

export default lesson({
  id: 'eval-confusion',
  title: 'The confusion matrix, precision and recall',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 7,
  pieces: [
    piece(
      'Four kinds of outcome',
      [
        P('A yes/no classifier can be right or wrong in **two different ways**. A **confusion matrix** counts all four outcomes. Take "this transaction is fraud" as the positive class.'),
        TABLE(
          ['', 'Predicted fraud', 'Predicted not fraud'],
          ['**Actually fraud**', 'True positive (TP): caught it', 'False negative (FN): missed it'],
          ['**Actually not fraud**', 'False positive (FP): false alarm', 'True negative (TN): correctly left alone'],
        ),
      ],
      mc(
        'q1',
        'A model flags a perfectly honest transaction as fraud. Which outcome is this?',
        ['A false positive', 'The model said "fraud" (positive), but it was not fraud, so the positive call was false.'],
        [
          ['A false negative', 'A false negative is a real fraud that the model missed.'],
          ['A true positive', 'A true positive is a real fraud correctly flagged.'],
          ['A true negative', 'A true negative is an honest transaction correctly left alone.'],
        ],
      ),
      { goDeeper: [SK] },
    ),
    piece(
      'Precision: how trustworthy are the alarms?',
      [
        P('**Precision** answers: of everything the model **flagged**, how much was really positive? `precision = TP ÷ (TP + FP)`. High precision means few false alarms.'),
      ],
      snippet(
        'q2',
        'Write the expression for precision, using the counts `tp`, `fp` and `fn`.',
        {
          placeholder: '...',
          accept: ['tp / (tp + fp)'],
          hint: 'Precision looks only at the cases the model flagged: the true and the false positives.',
          near: [[/^tp\/\(tp\+fn\)$/, 'That is recall: of the real positives, how many were caught. Precision is about the flagged cases, so it uses `fp`.']],
          correct: 'Yes. Of everything flagged (TP + FP), the share that was right.',
          wrong: 'Not quite. Divide the true positives by all the cases the model called positive.',
          verify: [{ py: 'tp, fp, fn = 80, 20, 40\nprint(tp / (tp + fp))', expect: '0.8' }],
        },
      ),
    ),
    piece(
      'Recall: how many did we catch?',
      [
        P('**Recall** answers: of all the **real positives**, how many did the model find? `recall = TP ÷ (TP + FN)`. High recall means few misses.'),
      ],
      predict(
        'q3',
        'A model finds 80 frauds, wrongly flags 20 honest transactions, and misses 40 frauds. What does this print for precision and recall?',
        'tp, fp, fn = 80, 20, 40\nprint(round(tp / (tp + fp), 3), round(tp / (tp + fn), 3))',
        ['0.8 0.667', 'Of the 100 flagged, 80 were real: precision 0.8. Of the 120 real frauds, it found 80: recall about 0.667.'],
        [
          ['0.667 0.8', 'The two are swapped. Precision uses the flagged cases (100), and recall uses the real frauds (120).'],
          ['0.8 0.8', 'The denominators differ: 100 flagged for precision, 120 real frauds for recall.'],
          ['0.5 0.5', 'Neither metric comes out as 0.5 with these counts.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A formula slip',
      [
        P('Precision and recall differ only in the denominator, which makes them easy to mix up. A useful memory aid: precision asks "of the **predictions**, how many were right?", and recall asks "of the **real cases**, how many did we find?".'),
      ],
      fixbug(
        'q4',
        'This function is meant to compute **recall**, but it returns a different metric. Find the line, then pick the fix.',
        [
          [0, 'def recall(tp, fp, fn):'],
          [1, 'return tp / (tp + fp)'],
        ],
        2,
        'return tp / (tp + fn)',
        [
          ['return tp / (tp + fp + fn)', 'This divides by too much, and is not recall. It is closer to a different metric called the Jaccard index.'],
          ['return fn / (tp + fn)', 'That is the miss rate: the share of real positives that were missed.'],
          ['return tp / fp', 'This is a ratio of true positives to false alarms, not recall.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.' },
          correct: 'Recall divides by the real positives, which are the true positives plus the false negatives. `tp / (tp + fp)` is precision.',
          verify: [{ py: 'def recall(tp, fp, fn):\n    return tp / (tp + fn)\n\nprint(round(recall(80, 20, 40), 3))', expect: '0.667' }],
        },
      ),
    ),
    piece(
      'Which one matters?',
      [
        P('It depends on the **cost of each kind of mistake**.'),
        TABLE(
          ['Situation', 'Worse mistake', 'Favour'],
          ['Cancer screening', 'Missing a real case (FN)', 'High recall'],
          ['Blocking a customer\'s legitimate payment', 'A false alarm (FP)', 'High precision'],
          ['Spam filter', 'Hiding an important email (FP)', 'High precision'],
          ['Security threat detection', 'Missing a threat (FN)', 'High recall'],
        ),
      ],
      mc(
        'q5',
        'A spam filter sends real emails to the spam folder, and users start missing important messages. Which metric should the team improve?',
        ['Precision: when the filter says "spam", it should almost always be right', 'The harm comes from false positives, real emails wrongly flagged, which is what precision measures.'],
        [
          ['Recall: catch more of the spam', 'Higher recall could flag even more mail. The complaint is about false alarms.'],
          ['Neither: both are the same', 'They measure different things, and they trade off against each other.'],
          ['The size of the model file', 'File size has no bearing on which emails are flagged.'],
        ],
      ),
    ),
    piece(
      'Accuracy still has a place',
      [
        P('**Accuracy** is `(TP + TN) ÷ everything`. It is fine when the classes are balanced and the two mistakes cost about the same, but misleading when one class is rare, as you saw earlier. In practice, report **precision, recall and the confusion matrix** together, and not accuracy alone.'),
        CODE('from sklearn.metrics import confusion_matrix, classification_report\n\nconfusion_matrix(y_true, y_pred)\nprint(classification_report(y_true, y_pred))'),
        NOTE('`classification_report` prints precision, recall and F1 for each class in one table.'),
      ],
      mc(
        'q6',
        'Out of 1,000 transactions, 10 are fraud. A model catches 2 of them and raises no false alarms. Its accuracy is 99.2%. What does its recall say?',
        ['Recall is only 20%: it missed 8 of the 10 frauds, although the accuracy looks excellent.', '2 caught out of 10 real frauds is a recall of 0.2. Accuracy is high only because honest transactions dominate.'],
        [
          ['Recall is 99.2%, the same as accuracy', 'Recall looks only at the real positives, and the model found 2 of 10.'],
          ['Recall is 100%, because there are no false alarms', 'No false alarms means high precision. Recall depends on the misses.'],
          ['Recall cannot be calculated', 'It can: true positives divided by real positives.'],
        ],
      ),
    ),
  ],
  summary: [
    'The confusion matrix counts true positives, false positives, false negatives and true negatives.',
    'Precision = TP ÷ (TP + FP): of the alarms, how many were real. Recall = TP ÷ (TP + FN): of the real cases, how many were found.',
    'Choose which to favour by the cost of each mistake: missed cases (recall) or false alarms (precision).',
    'Report precision, recall and the confusion matrix together, not accuracy alone, especially for rare classes.',
  ],
  goDeeper: [SK, { label: 'Your lesson on imbalanced classes', local: '02_Machine_Learning' }],
})
