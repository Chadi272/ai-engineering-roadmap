import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: ROC and AUC', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#roc-metrics' }
const ESL = { label: 'The Elements of Statistical Learning, chapter 9 and 12: ROC curves (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'eval-roc-auc',
  title: 'ROC curves and AUC',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 7,
  pieces: [
    piece(
      'Judging the model across every threshold',
      [
        P('Precision and recall depend on the threshold. To judge a model\'s **ranking ability** independently of any threshold, plot what happens at **every** threshold. The **ROC curve** does this with two rates.'),
        TABLE(
          ['Rate', 'Formula', 'Meaning'],
          ['True positive rate (TPR)', 'TP ÷ (TP + FN)', 'Share of real positives caught (the same as recall)'],
          ['False positive rate (FPR)', 'FP ÷ (FP + TN)', 'Share of real negatives wrongly flagged'],
        ),
        P('Each threshold gives one point (FPR, TPR). Sweeping the threshold from high to low traces a curve from the corner (0, 0) to (1, 1).'),
      ],
      predict(
        'q1',
        'At some threshold, a model has TP = 80, FN = 20, FP = 30 and TN = 70. What does this print for the true positive rate and the false positive rate?',
        'tp, fn, fp, tn = 80, 20, 30, 70\nprint(tp / (tp + fn), fp / (fp + tn))',
        ['0.8 0.3', 'It catches 80 of the 100 real positives (TPR 0.8), and wrongly flags 30 of the 100 real negatives (FPR 0.3).'],
        [
          ['0.3 0.8', 'The two are swapped. TPR is about the real positives, and FPR about the real negatives.'],
          ['0.8 0.8', 'The denominators differ: real positives (100) for TPR and real negatives (100) for FPR, with different numerators.'],
          ['0.73 0.27', 'These do not match the counts. Divide each numerator by its own group.'],
        ],
        { py: true },
      ),
      { goDeeper: [SK, ESL] },
    ),
    piece(
      'Reading the curve',
      [
        P('A good model rises steeply toward the **top-left corner**: it catches many positives (high TPR) while raising few false alarms (low FPR). A model that guesses at random follows the **diagonal**, where TPR equals FPR.'),
      ],
      mc(
        'q2',
        'Two models\' ROC curves are compared. Model A\'s curve bends much closer to the top-left corner than model B\'s. What does that mean?',
        ['Model A separates positives from negatives better across thresholds', 'At the same false positive rate, A catches more real positives than B does.'],
        [
          ['Model B is better', 'The curve closer to the top-left corner belongs to the better ranker, which is A.'],
          ['They are equally good', 'A visibly stronger curve means a better ranking.'],
          ['Model A uses fewer features', 'The curve says nothing about the number of features.'],
        ],
      ),
    ),
    piece(
      'AUC: one number for the curve',
      [
        P('The **area under the ROC curve (AUC)** summarises the curve as a number between 0 and 1. A beautiful way to understand it: **AUC is the probability that a randomly chosen positive example gets a higher score than a randomly chosen negative one.**'),
        TABLE(
          ['AUC', 'Meaning'],
          ['1.0', 'Every positive is ranked above every negative'],
          ['0.5', 'No better than random'],
          ['below 0.5', 'Worse than random: the ranking is inverted'],
        ),
      ],
      predict(
        'q3',
        'The scores of two positive examples are 0.9 and 0.6, and of two negative examples 0.4 and 0.7. Compare every positive with every negative. What does this print for the AUC?',
        'pos = [0.9, 0.6]\nneg = [0.4, 0.7]\nwins = sum(1 for p in pos for n in neg if p > n)\nprint(wins / (len(pos) * len(neg)))',
        ['0.75', 'Of the 4 pairs, the positive scores higher in 3: 0.9 beats both negatives, and 0.6 beats 0.4 but loses to 0.7. That is 3 out of 4.'],
        [
          ['0.5', 'Three of the four comparisons are won, not two.'],
          ['1.0', 'The positive with score 0.6 loses to the negative with score 0.7, so the ranking is not perfect.'],
          ['0.25', 'That would be the share of pairs that are lost. Three are won.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'In scikit-learn',
      [
        P('`roc_auc_score(y_true, scores)` computes it. Give it **probabilities or scores**, not hard 0/1 predictions, because AUC is about ranking.'),
        CODE('from sklearn.metrics import roc_auc_score\n\nauc = roc_auc_score(y_val, model.predict_proba(X_val)[:, 1])'),
      ],
      snippet(
        'q4',
        'Write the call that computes the AUC from the true labels `y_val` and the predicted probabilities `probs`, and store it in `auc`.',
        {
          placeholder: 'auc = ...',
          accept: ['auc = roc_auc_score(y_val, probs)'],
          hint: 'The function takes the true labels first, then the scores.',
          near: [[/^auc=roc_auc_score\(probs,y_val\)$/, 'The true labels come first and the scores second. Swapping them would give a wrong or failing result.']],
          correct: 'Yes. Always pass probabilities or scores, since thresholded 0/1 predictions throw away the ranking information AUC needs.',
          wrong: 'Not quite. Use `roc_auc_score` with the true labels first and the predicted scores second.',
          verify: [{ py: 'from sklearn.metrics import roc_auc_score\ny_val = [1, 1, 0, 0]\nprobs = [0.9, 0.6, 0.4, 0.7]\nprint(roc_auc_score(y_val, probs))', expect: '0.75' }],
        },
      ),
    ),
    piece(
      'Where AUC misleads',
      [
        P('AUC is popular, but has limits. It describes ranking quality over all thresholds, not performance at the **one threshold you will deploy**. With **heavily imbalanced** data, the huge number of negatives makes the false positive rate look small even when many false alarms swamp the few real positives. A **precision-recall curve** is more informative in that case.'),
        NOTE('A very high AUC does not mean precision is high at your chosen threshold.'),
      ],
      mc(
        'q5',
        'A fraud model has an AUC of 0.98, but in production most of the alarms it raises are false. How is that possible?',
        ['Fraud is so rare that even a tiny false positive rate produces many more false alarms than real frauds, so precision is low even though ranking is good.', 'AUC ignores the class balance. Precision depends on it, and with a rare positive class, false alarms from a huge negative class can swamp the real hits.'],
        [
          ['AUC must have been calculated wrongly.', 'The score can be correct, and still hide a low precision on very imbalanced data.'],
          ['An AUC of 0.98 always means few false alarms.', 'It measures ranking, not the number of false alarms at a given threshold.'],
          ['The model cannot rank cases.', 'A high AUC says it ranks very well. The issue is imbalance and the threshold.'],
        ],
      ),
    ),
    piece(
      'Choosing which curve',
      [
        TABLE(
          ['Situation', 'Look at'],
          ['Balanced classes, ranking quality matters', 'ROC curve and AUC'],
          ['Rare positive class, false alarms matter', 'Precision-recall curve'],
          ['You must pick the deployment threshold', 'Precision, recall and cost at candidate thresholds'],
        ),
      ],
      mc(
        'q6',
        'Only 0.5% of cases are positive, and users are bothered by false alarms. Which view helps you most when choosing how to deploy?',
        ['The precision-recall curve, together with precision and recall at candidate thresholds', 'It shows directly how many alarms are real, at each recall level, which is what matters for the rare class.'],
        [
          ['AUC only', 'AUC can look excellent on a rare class even when alarms are mostly false.'],
          ['Accuracy only', 'Accuracy would be about 99.5% for a model that never flags anything.'],
          ['The number of trees', 'It has no bearing on how the alarms perform in practice.'],
        ],
      ),
    ),
  ],
  summary: [
    'The ROC curve plots true positive rate against false positive rate across every threshold.',
    'AUC is the area under it. It equals the probability that a random positive scores higher than a random negative.',
    'Give `roc_auc_score` probabilities, not hard predictions. 0.5 is random and 1.0 is a perfect ranking.',
    'On very imbalanced data, AUC can look great while precision is poor: use the precision-recall curve.',
  ],
  goDeeper: [SK, ESL],
})
