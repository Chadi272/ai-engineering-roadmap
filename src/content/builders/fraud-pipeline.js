// ML boss level (Builder): a fraud detection pipeline. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  features: [
    { id: 'all', label: 'Every column in the export, including chargeback_flag', desc: 'Uses everything available. chargeback_flag is filled in only after a bank confirms fraud.' },
    { id: 'purchase', label: 'Only features known at purchase time', desc: 'Amount, merchant, country, device. Everything is available the moment a payment arrives.' },
    { id: 'history', label: 'Purchase features plus behaviour history, computed as of the purchase date', desc: 'Adds things such as spend in the last 24 hours, counting only events before the purchase.' },
  ],
  split: [
    { id: 'random', label: 'Random split of all transactions', desc: 'Shuffles rows, so training includes transactions from after the ones being tested.' },
    { id: 'time', label: 'Train on older months, test on the newest month', desc: 'Mimics real use: the model predicts the future from the past.' },
  ],
  imbalance: [
    { id: 'none', label: 'Do nothing about the imbalance', desc: 'Fraud is about 0.5% of transactions, so the rare class is easy to ignore.' },
    { id: 'weights', label: 'class_weight="balanced"', desc: 'Mistakes on fraud cost more during training.' },
    { id: 'oversample_train', label: 'Oversample fraud in the training set only', desc: 'Copies fraud examples after the split, so the test set is untouched.' },
    { id: 'oversample_all', label: 'Oversample fraud in the full dataset, then split', desc: 'Copies fraud examples first. Copies can end up in both training and test sets.' },
  ],
  model: [
    { id: 'logistic', label: 'Logistic regression', desc: 'Fast, simple and interpretable, with a linear boundary.' },
    { id: 'forest', label: 'Random forest', desc: 'Captures interactions, and is forgiving to tune.' },
    { id: 'boosting', label: 'Gradient boosting', desc: 'Often the strongest on tabular data, with more to tune.' },
  ],
  metric: [
    { id: 'accuracy', label: 'Accuracy', desc: 'The share of all transactions classified correctly.' },
    { id: 'auc', label: 'ROC AUC', desc: 'How well the model ranks fraud above honest transactions.' },
    { id: 'pr', label: 'Precision and recall at the chosen threshold, plus a PR curve', desc: 'Looks directly at the alarms and the misses.' },
  ],
  threshold: [
    { id: 'default', label: 'Default threshold of 0.5', desc: 'Flags a transaction only if the model is at least 50% sure.' },
    { id: 'low', label: 'A fixed low threshold of 0.1', desc: 'Flags anything even slightly suspicious.' },
    { id: 'tuned', label: 'Tune the threshold on validation data to hit a recall target', desc: 'Chooses the cut-off from the costs of misses and false alarms.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let recall = 20
  let precision = 30
  let trust = 50
  const lines = []
  const add = (slot, text, dr, dp, dt) => {
    recall += dr
    precision += dp
    trust += dt
    lines.push({ slot, text, d: { recall: fmt(dr), precision: fmt(dp), trust: fmt(dt) } })
  }

  const feat = {
    all: [-35, 0, -40, 'chargeback_flag is only filled in after fraud is confirmed. The model leans on it in training, but it does not exist when a payment arrives, so live performance collapses and the test score cannot be trusted.'],
    purchase: [20, 15, 10, 'Every feature is known at purchase time, so what the model learns is usable in production.'],
    history: [30, 22, 10, 'Behaviour history adds a strong signal, and because it is computed as of the purchase date, it does not leak the future.'],
  }[c.features]
  add('Features', feat[3], feat[0], feat[1], feat[2])

  add(
    'Split',
    c.split === 'time'
      ? 'Testing on the newest month mimics real use and exposes any change over time.'
      : 'A random split lets the model train on transactions that happened after those it is tested on, which flatters the results.',
    c.split === 'time' ? -2 : 0,
    0,
    c.split === 'time' ? 20 : -12,
  )

  const imb = {
    none: [-10, 8, 0, 'With 0.5% fraud, the model can score well by flagging almost nothing, so it misses fraud.'],
    weights: [16, -4, 0, 'Fraud mistakes cost more in training, so the model pays attention to the rare class, at the price of a few more false alarms.'],
    oversample_train: [14, -3, 0, 'Repeating fraud examples in the training set only teaches the model about fraud without touching the test set.'],
    oversample_all: [14, -3, -25, 'Copies of the same fraud case landed in both training and test sets, so the test score reflects memorised examples.'],
  }[c.imbalance]
  add('Class imbalance', imb[3], imb[0], imb[1], imb[2])

  const mod = { logistic: [4, 4, 'A simple linear model gives a modest, stable baseline.'], forest: [10, 10, 'A random forest captures combinations of features, such as a new device used for a large purchase abroad.'], boosting: [14, 12, 'Gradient boosting is usually the strongest on tabular data like this.'] }[c.model]
  add('Model', mod[2], mod[0], mod[1], 0)

  const met = { accuracy: [-20, 'Accuracy rewards flagging nothing, because 99.5% of transactions are honest, so it hides how many frauds are missed.'], auc: [4, 'AUC checks the ranking, but says nothing about alarms at the threshold you will deploy.'], pr: [12, 'Precision and recall show exactly how many frauds are caught and how many alarms are false, which is what the business cares about.'] }[c.metric]
  add('Metric', met[1], 0, 0, met[0])

  const th = {
    default: [-8, 6, 0, 'A 0.5 cut-off rarely triggers on rare fraud, so many cases slip past.'],
    low: [12, -10, 0, 'A very low cut-off catches more fraud, but floods analysts with false alarms.'],
    tuned: [10, -2, 6, 'Choosing the threshold on validation data balances caught fraud against false alarms for the real costs involved.'],
  }[c.threshold]
  add('Threshold', th[3], th[0], th[1], th[2])

  return {
    scores: { recall: Math.round(CLAMP(recall)), precision: Math.round(CLAMP(precision)), trust: Math.round(CLAMP(trust)) },
    lines,
  }
}

export default {
  id: 'fraud-pipeline',
  title: 'Build: a fraud detection pipeline',
  module: 'ml',
  minutes: 9,
  brief:
    'A payment company wants a model that flags fraudulent card transactions. Only about 0.5% of transactions are fraud, and the model must work on live payments it has never seen. Design the pipeline so it catches enough fraud, raises alarms analysts can trust, and gives an evaluation you can believe.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on evaluation, leakage and imbalanced classes.',
  baseNote: 'Every score starts from a base (fraud caught 20, alarm quality 30, trust in the evaluation 50), and each choice adds or removes points.',
  metrics: [
    { id: 'recall', label: 'Fraud caught', goal: 70, short: 'Recall' },
    { id: 'precision', label: 'Alarm quality', goal: 40, short: 'Precision' },
    { id: 'trust', label: 'Trust in the evaluation', goal: 75, short: 'Trust' },
  ],
  defaults: { features: 'all', split: 'random', imbalance: 'none', model: 'logistic', metric: 'accuracy', threshold: 'default' },
  slots: [
    { id: 'features', label: 'Features', options: OPTIONS.features },
    { id: 'split', label: 'Train/test split', options: OPTIONS.split },
    { id: 'imbalance', label: 'Class imbalance', options: OPTIONS.imbalance },
    { id: 'model', label: 'Model', options: OPTIONS.model },
    { id: 'metric', label: 'How you judge it', options: OPTIONS.metric },
    { id: 'threshold', label: 'Decision threshold', options: OPTIONS.threshold },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    recall: 'Fraud caught is below the goal. Which choices stop the model from ignoring the rare class, and which feature would not exist on a live payment?',
    precision: 'Alarm quality is below the goal. Which choices add signal, and which trade many false alarms for catching more?',
    trust: 'Trust in the evaluation is below the goal. Where could information from the future, or from copies, leak into the test, and which metric could hide the misses?',
  },
  reflections: [
    {
      when: (c) => c.features !== 'all',
      prompt: 'Why was including `chargeback_flag` a problem?',
      options: [
        { id: 'a', text: 'It is only known after fraud is confirmed, so it reveals the answer in training and does not exist on a live payment.' },
        { id: 'b', text: 'It has too many missing values.' },
        { id: 'c', text: 'Models cannot use yes/no features.' },
        { id: 'd', text: 'It makes the dataset too large.' },
      ],
      answer: 'a',
      explain: {
        correct: 'A feature created after the outcome is target leakage. The model looks brilliant in testing because it can read the answer, and then fails on live payments, where the flag is empty.',
        wrong: {
          b: 'Missing values are not the issue. The problem is when the value becomes known.',
          c: 'Yes/no features are perfectly usable. The trouble is that this one is known only afterwards.',
          d: 'Size does not matter here. It is a timing problem.',
        },
      },
    },
    {
      when: (c) => c.imbalance === 'weights' || c.imbalance === 'oversample_train',
      prompt: 'Why should oversampling be done on the training set only, after the split?',
      options: [
        { id: 'a', text: 'Otherwise copies of the same fraud case end up in both training and test sets, so the test measures memory instead of generalisation.' },
        { id: 'b', text: 'Oversampling cannot be applied to a test set.' },
        { id: 'c', text: 'It makes training faster.' },
        { id: 'd', text: 'Test sets must contain only honest transactions.' },
      ],
      answer: 'a',
      explain: {
        correct: 'If duplicates are made before splitting, the same fraud case can appear in training and in the test set. The model is then tested on examples it has effectively seen.',
        wrong: {
          b: 'It can technically be applied. It should not be, so the test reflects real data.',
          c: 'The reason is correctness, not speed.',
          d: 'The test set should contain fraud too, in its real proportion.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why is accuracy a poor way to judge a fraud model?',
      options: [
        { id: 'a', text: 'About 99.5% of transactions are honest, so a model that flags nothing scores about 99.5% while catching no fraud.' },
        { id: 'b', text: 'Accuracy can only be computed on the training set.' },
        { id: 'c', text: 'Accuracy ignores honest transactions.' },
        { id: 'd', text: 'It is always lower than precision.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With a very rare positive class, accuracy is dominated by the honest majority. Recall and precision look directly at the fraud, which is what matters.',
        wrong: {
          b: 'It can be computed on any data. The issue is what it hides.',
          c: 'It counts honest transactions, which is exactly why it is so high.',
          d: 'There is no fixed relationship like that.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'scikit-learn: common pitfalls (data leakage)', url: 'https://scikit-learn.org/stable/common_pitfalls.html' },
    { label: 'Your lessons: model evaluation and imbalanced classes', local: '02_Machine_Learning' },
  ],
}
