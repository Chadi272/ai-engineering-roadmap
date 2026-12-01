// Sample Detective case: Machine learning > model evaluation. Data leakage.
export default {
  id: 'leakage-churn',
  title: 'Case 7: the 99% model',
  module: 'ml',
  minutes: 8,
  brief:
    'A telecom company built a model to predict which customers will cancel next quarter (churn). In testing it scored 99%. Two weeks after launch, it is right only 61% of the time on real customers. Your job is to find out why, and how to fix it.',
  evidence: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      sub: 'Accuracy numbers',
      kind: 'rows',
      rows: [
        { id: 'train', k: 'Training accuracy', v: '99.4%' },
        { id: 'test', k: 'Test accuracy', v: '99.1%' },
        { id: 'live', k: 'Live accuracy (first two weeks)', v: '61.0%' },
        { id: 'rate', k: 'Customers who churn', v: '25% (about 1 in 4)' },
        { id: 'size', k: 'Test set size', v: '2,000 customers' },
        { id: 'base', k: 'Baseline: always guess "stays"', v: '75%' },
      ],
    },
    {
      id: 'features',
      title: 'Feature list',
      sub: 'What the model sees',
      kind: 'rows',
      rows: [
        { id: 'f-spend', k: 'monthly_spend', v: 'Average spend, last 3 months' },
        { id: 'f-tickets', k: 'support_tickets', v: 'Tickets opened, last 90 days' },
        { id: 'f-tenure', k: 'tenure_months', v: 'Months since sign-up' },
        { id: 'f-contract', k: 'contract_type', v: 'Monthly, yearly or two-year' },
        { id: 'f-reason', k: 'cancellation_reason', v: 'Filled in by the cancellation form. Empty for customers who have not cancelled.', key: true },
      ],
    },
    {
      id: 'split',
      title: 'Data split notes',
      sub: 'How the data was prepared',
      kind: 'rows',
      rows: [
        { id: 's-split', k: 'Split', v: 'Random 80/20 split of 10,000 customer records' },
        { id: 's-once', k: 'Customers', v: 'Each customer appears once, so no customer is in both sets' },
        { id: 's-export', k: 'Export', v: 'Taken after the quarter ended. "churned" marks who cancelled that quarter.' },
        { id: 's-live', k: 'Live use', v: 'Customers are scored at the start of each month, before they decide' },
      ],
    },
    {
      id: 'code',
      title: 'Training code',
      sub: 'Python',
      kind: 'code',
      lines: [
        { id: 'l1', text: 'df = pd.read_csv("customers_export.csv")' },
        { id: 'l2', text: 'y = df["churned"]' },
        { id: 'l3', text: 'X = pd.get_dummies(df.drop(columns=["churned"]))', key: true },
        { id: 'l4', text: 'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)' },
        { id: 'l5', text: 'model = RandomForestClassifier(n_estimators=300, random_state=42)' },
        { id: 'l6', text: 'model.fit(X_train, y_train)' },
        { id: 'l7', text: 'print(model.score(X_test, y_test))' },
      ],
    },
    {
      id: 'importance',
      title: 'Feature importance',
      sub: 'What the model relies on',
      kind: 'bars',
      rows: [
        { id: 'i-reason', k: 'cancellation_reason', v: 0.71, key: true },
        { id: 'i-contract', k: 'contract_type', v: 0.12 },
        { id: 'i-tenure', k: 'tenure_months', v: 0.08 },
        { id: 'i-spend', k: 'monthly_spend', v: 0.05 },
        { id: 'i-tickets', k: 'support_tickets', v: 0.04 },
      ],
    },
  ],
  // Clue ids that a good investigator pins.
  keyClues: [
    { id: 'f-reason', why: 'This field only gets filled in when a customer cancels, so it would not exist yet at prediction time.' },
    { id: 'l3', why: 'Only the answer column is removed. Every other column, including the cancellation reason, goes into training.' },
    { id: 'i-reason', why: 'The model leans on that one field for 71% of its decisions.' },
    { id: 'train', why: 'Training and test scores are almost the same, which rules out overfitting.' },
  ],
  hints: [
    'Compare the training and test scores. What does it mean when they are almost identical but live results are far worse?',
    'For every feature, ask: would we actually know this value at the moment we need the prediction?',
    'Look at which feature the model relies on most, and at when that field gets filled in.',
  ],
  verdict: {
    cause: {
      prompt: 'What caused the gap?',
      options: [
        { id: 'a', text: 'Overfitting: the model memorised its training data.' },
        { id: 'b', text: 'Data leakage: a feature carries information from after the outcome.' },
        { id: 'c', text: 'The test set is too small to trust.' },
        { id: 'd', text: 'Class imbalance made accuracy a misleading score.' },
      ],
      answer: 'b',
      explain: {
        correct: 'cancellation_reason is only filled in once a customer has cancelled, so it reveals the answer. The model learned to read the answer rather than predict it. In live use that field is empty, and the model is left guessing.',
        wrong: {
          a: 'An overfit model scores much better on training data than on test data. Here the two are almost equal (99.4% and 99.1%), so the model is not simply memorising.',
          c: '2,000 customers is plenty to estimate accuracy. A small test set would make the score noisy, not 38 points too high.',
          d: 'Imbalance is real here (25% churn), but it would make a lazy model look good at about 75%, not 99%. And it does not explain why live results are worse than the "always guess stays" baseline.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Remove cancellation_reason, and any other field only known after the outcome. Then retrain and re-test.' },
        { id: 'b', text: 'Add more trees to the random forest.' },
        { id: 'c', text: 'Collect more training data.' },
        { id: 'd', text: 'Switch to a different score, such as F1, and keep all the features.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Only features available at prediction time may be used. After removing the leaking fields, the test score will fall to an honest level, and that honest number is the one to trust.',
        wrong: {
          b: 'More trees would only learn the leaked field even better. The problem is in the data, not in the size of the model.',
          c: 'More rows with the same leaking field would just leak more. The inputs have to change.',
          d: 'A different score does not remove the leak: F1 on leaked data would also look inflated. The leak itself has to go.',
        },
      },
    },
  },
  lesson:
    'Data leakage is when training data contains information that will not exist when the model is used. It produces scores that look great in testing and collapse in real life. A good habit: for every feature, ask "would I know this at prediction time?"',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'scikit-learn user guide: common pitfalls (data leakage)', url: 'https://scikit-learn.org/stable/common_pitfalls.html' },
    { label: 'Feature Engineering and Selection (feat.engineering)', url: 'https://feat.engineering/' },
  ],
}
