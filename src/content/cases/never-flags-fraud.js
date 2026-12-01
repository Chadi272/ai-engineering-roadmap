// ML boss level (Detective): the model that never flags fraud.
export default {
  id: 'never-flags-fraud',
  title: 'Case: the model that never flags fraud',
  module: 'ml',
  minutes: 8,
  brief:
    'A card-payment company launched a fraud model with a proud headline: 99.5% accuracy. Three weeks later, the fraud team notices something odd: the model has not raised a single alert, and fraud losses have not fallen. The model is running, and returns scores for every payment. Find out why it is useless, and how to fix it.',
  evidence: [
    {
      id: 'dashboard',
      title: 'Launch dashboard',
      sub: 'Headline numbers',
      kind: 'rows',
      rows: [
        { id: 'd-acc', k: 'Accuracy on the test set', v: '99.5%' },
        { id: 'd-fraud', k: 'Fraud share of transactions', v: '0.5% (about 1 in 200)', key: true },
        { id: 'd-alerts', k: 'Alerts raised in three weeks', v: '0' },
        { id: 'd-loss', k: 'Fraud losses compared with before', v: 'No change' },
      ],
    },
    {
      id: 'matrix',
      title: 'Confusion matrix',
      sub: 'On 10,000 test transactions',
      kind: 'table',
      columns: ['', 'Predicted fraud', 'Predicted honest'],
      rows: [
        { id: 'm-fraud', cells: ['Actually fraud (50)', '0', '50'], key: true },
        { id: 'm-honest', cells: ['Actually honest (9,950)', '0', '9,950'] },
      ],
    },
    {
      id: 'config',
      title: 'Training setup',
      sub: 'Python',
      kind: 'code',
      lines: [
        { id: 'c1', text: 'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)' },
        { id: 'c2', text: 'model = LogisticRegression()', key: true },
        { id: 'c3', text: 'model.fit(X_train, y_train)' },
        { id: 'c4', text: 'print(accuracy_score(y_test, model.predict(X_test)))', key: true },
        { id: 'c5', text: 'alerts = model.predict_proba(X_live)[:, 1] > 0.5' },
      ],
    },
    {
      id: 'scores',
      title: 'Predicted fraud probabilities',
      sub: 'On the 50 real fraud cases',
      kind: 'bars',
      rows: [
        { id: 's-max', k: 'Highest probability given to a real fraud', v: 0.31, key: true },
        { id: 's-median', k: 'Median probability given to a real fraud', v: 0.04 },
        { id: 's-honest', k: 'Median probability given to an honest payment', v: 0.01 },
        { id: 's-cut', k: 'Alert threshold', v: 0.5 },
      ],
    },
    {
      id: 'features',
      title: 'Feature check',
      sub: 'Do the features carry signal?',
      kind: 'rows',
      rows: [
        { id: 'f-auc', k: 'ROC AUC on the test set', v: '0.91 (the model ranks fraud well)' },
        { id: 'f-train', k: 'Accuracy on the training set', v: '99.5% (the same as on test)' },
        { id: 'f-live', k: 'Live feature values', v: 'Present and normal, no missing columns' },
      ],
    },
  ],
  keyClues: [
    { id: 'd-fraud', why: 'Only 0.5% of transactions are fraud, so a model that never flags anything is right 99.5% of the time.' },
    { id: 'm-fraud', why: 'None of the 50 real frauds was caught: every one landed in "predicted honest". Recall is zero.' },
    { id: 's-max', why: 'Even the highest fraud probability (0.31) is below the 0.5 cut-off, so no payment can ever raise an alert.' },
    { id: 'c4', why: 'The model was judged only by accuracy, which cannot see the missed fraud.' },
  ],
  hints: [
    'Work out how accurate a model would be if it simply said "honest" for every payment.',
    'Compare the highest probability given to a real fraud with the alert threshold.',
    'Look at how the model was trained and judged. Does anything tell it to care about the rare class?',
  ],
  verdict: {
    cause: {
      prompt: 'Why did the model raise no alerts despite its 99.5% accuracy?',
      options: [
        { id: 'a', text: 'Fraud is only 0.5% of the data, and nothing told the model to care about it, so it learned to rate everything as honest. Accuracy hid this, and the 0.5 threshold is never reached.' },
        { id: 'b', text: 'Data leakage inflated the test score.' },
        { id: 'c', text: 'The model overfitted to the training data.' },
        { id: 'd', text: 'The live features are missing or broken.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With 99.5% honest transactions, ignoring fraud is the cheapest way to get a high accuracy. The model gave real frauds only small probabilities, below the 0.5 cut-off, so it never alerts. Accuracy cannot see a missed rare class.',
        wrong: {
          b: 'Nothing here reveals leakage. The score is high because "always honest" is almost always right, not because the model peeked at the answer.',
          c: 'Training and test accuracy are identical (99.5%). Overfitting would show a gap between them.',
          d: 'The live features are present and normal, and the AUC of 0.91 shows that the features do carry signal.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Weight or resample the fraud class (training data only), judge the model with precision and recall, and tune the alert threshold on validation data.' },
        { id: 'b', text: 'Train the same model for many more iterations.' },
        { id: 'c', text: 'Collect millions more honest transactions.' },
        { id: 'd', text: 'Keep accuracy as the metric but raise the threshold to 0.9.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The features already rank fraud well (AUC 0.91). The model just needs to treat fraud as important, through class weights or resampling, to be measured on recall and precision, and to use a threshold chosen from the costs of misses and false alarms.',
        wrong: {
          b: 'More iterations will not change what the loss rewards. It would still be cheapest to ignore fraud.',
          c: 'More honest examples make the imbalance even worse.',
          d: 'A higher threshold would flag even fewer payments. The scores for real fraud are already below 0.5.',
        },
      },
    },
  },
  lesson:
    'On imbalanced data, accuracy is a trap: a model that never predicts the rare class can still score very high. Judge by recall and precision, make the rare class count during training (weights or resampling, on the training data only), and choose the decision threshold from the real costs of misses and false alarms.',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'scikit-learn: classification metrics', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics' },
    { label: 'Your lessons: multiclass and imbalanced classes, confusion matrix', local: '02_Machine_Learning' },
  ],
}
