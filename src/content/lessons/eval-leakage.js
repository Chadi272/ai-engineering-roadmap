import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const PITFALLS = { label: 'scikit-learn: common pitfalls and recommended practices (data leakage)', url: 'https://scikit-learn.org/stable/common_pitfalls.html' }
const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }

export default lesson({
  id: 'eval-leakage',
  title: 'Data leakage',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 7,
  pieces: [
    piece(
      'What leakage is',
      [
        P('**Data leakage** is when information that **will not be available at prediction time** sneaks into training or evaluation. The model then looks brilliant in testing and fails in real use, because it was, in effect, given part of the answer.'),
        P('It is one of the most common and costly mistakes in machine learning, and nothing crashes: the scores simply look too good. You met it in the churn Detective case.'),
      ],
      mc(
        'q1',
        'What is the most telling symptom of data leakage?',
        ['Excellent test scores that collapse when the model is used on real, new data', 'The model was given information it will not have in real use, so its test results are unrealistically good.'],
        [
          ['The model refuses to train', 'Leakage does not stop training. It quietly inflates results.'],
          ['The code raises an error about missing columns', 'Leakage produces no error, and that is why it is dangerous.'],
          ['The scores are worse than random', 'Leakage inflates scores. It does not lower them.'],
        ],
      ),
      { goDeeper: [PITFALLS] },
    ),
    piece(
      'Target leakage',
      [
        P('**Target leakage** means a feature contains information from **after** the outcome, or is derived from it. The test: *"would I know this value at the moment I need the prediction?"*'),
        TABLE(
          ['Predicting', 'Leaky feature', 'Why it leaks'],
          ['Customer will cancel', '`cancellation_reason`', 'Only filled in after cancelling'],
          ['Loan will default', '`collections_calls_made`', 'Calls happen after a default'],
          ['Patient is readmitted', '`readmission_ward`', 'Exists only if readmission happened'],
        ),
      ],
      mc(
        'q2',
        'A model predicts whether a patient will be readmitted within 30 days. One feature is "number of days since readmission". What is wrong with it?',
        ['It only exists for patients who were readmitted, so it reveals the answer. This is target leakage.', 'A value defined only after the outcome has occurred hands the model the answer in training, and will not exist in real use.'],
        [
          ['Nothing: more features are always better', 'A feature that depends on the outcome makes the model useless in practice.'],
          ['It is too hard for the model to read', 'The problem is not difficulty. It is that the feature reveals the answer.'],
          ['It has too few values', 'The issue is when the value is known, not how many values there are.'],
        ],
      ),
    ),
    piece(
      'Train-test contamination',
      [
        P('The second kind is more subtle: **test information leaks into training** through preprocessing. If you fit a scaler, an imputer, or a feature selector on the **whole** dataset before splitting, the training data has been shaped by the test rows.'),
        P('You saw the safe pattern in the pipelines lesson: split first, then fit everything on the training data only.'),
      ],
      fixbug(
        'q3',
        'The data is split first, but the scaler learns from all rows, including the test rows. Find the line, then pick the fix.',
        [
          [0, 'X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)'],
          [0, 'scaler = StandardScaler().fit(X)'],
          [0, 'model = LogisticRegression().fit(scaler.transform(X_train), y_train)'],
        ],
        2,
        'scaler = StandardScaler().fit(X_train)',
        [
          ['scaler = StandardScaler().fit(X_test)', 'Now the scaler learns only from the test rows, which is just as wrong, and mismatches the training data.'],
          ['scaler = StandardScaler()', 'An unfitted scaler cannot transform anything. It would raise a `NotFittedError`.'],
          ['scaler = StandardScaler().fit(y_train)', 'The scaler must learn from the features, not from the answers.'],
        ],
        {
          lineWhy: { 1: 'Splitting first is exactly right.', 3: 'Training on the scaled training rows is right, once the scaler has learned from them only.' },
          correct: 'Fitting on all of `X` let the test rows shape the means and spreads. Fitting on `X_train` only keeps the test set unseen, just as new data will be in real use.',
          verify: [{ py: 'from sklearn.preprocessing import StandardScaler\nX_train = [[1], [2], [3]]\nscaler = StandardScaler().fit(X_train)\nprint(float(scaler.mean_[0]))', expect: '2.0' }],
        },
      ),
    ),
    piece(
      'Time and duplicates',
      [
        P('Two more common leaks. **Temporal leakage**: the training data contains the **future** relative to the test data (a random split of time-ordered rows). **Duplicate leakage**: the same, or nearly the same, row appears in both training and test sets, so the model is tested on what it has memorised.'),
      ],
      predict(
        'q4',
        'The test set contains rows that also appear in the training set. What does this print for the number of test rows that were already seen in training?',
        'train = {("a", 1), ("b", 2), ("c", 3), ("d", 4)}\ntest = [("c", 3), ("e", 5), ("a", 1)]\nprint(sum(1 for row in test if row in train))',
        ['2', 'Two of the three test rows, ("c", 3) and ("a", 1), also appear in the training set. The model has effectively seen the answers to those, so the test score is inflated.'],
        [
          ['0', 'Two test rows match rows in the training set.'],
          ['3', '("e", 5) does not appear in the training set.'],
          ['4', 'There are only three test rows, so at most 3 can match.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Detecting leakage',
      [
        P('Leakage rarely announces itself, so build the habit of suspicion. Warning signs, and what to do:'),
        TABLE(
          ['Warning sign', 'Check'],
          ['Test score is far better than expected, or nearly perfect', 'Look for a feature that reveals the answer'],
          ['One feature dominates the importance', 'Ask when that value becomes known'],
          ['Big drop between test score and live performance', 'Compare how features are produced in training and in production'],
          ['Results change dramatically when one column is removed', 'That column deserves scrutiny'],
        ),
        NOTE('Treat a suspiciously high score as a bug to investigate, not a success to celebrate.'),
      ],
      mc(
        'q5',
        'Your first model on a new problem scores 99.5% on the test set. What is the wisest reaction?',
        ['Be suspicious: look for leakage, such as a feature that reveals the answer, before trusting the score', 'Very high results on a hard problem are more often a sign of a flaw than of a breakthrough.'],
        [
          ['Deploy immediately', 'If the score comes from leakage, the model will fail in production.'],
          ['Celebrate and stop checking', 'The suspicious result deserves the most scrutiny, not the least.'],
          ['Add more features to push it higher', 'More features cannot fix a leak, and may add more.'],
        ],
      ),
    ),
    piece(
      'Preventing it',
      [
        P('The best defence is structure, not vigilance alone.'),
        TABLE(
          ['Habit', 'Prevents'],
          ['Split first, preprocess inside a pipeline', 'Train-test contamination'],
          ['For each feature, ask "known at prediction time?"', 'Target leakage'],
          ['Split by time or by group when rows are related', 'Temporal and group leakage'],
          ['Remove duplicates before splitting', 'Duplicate leakage'],
          ['Evaluate on data that mimics real use', 'Hidden mismatches'],
        ),
      ],
      mc(
        'q6',
        'Which single practice protects most strongly against leaking test information through preprocessing?',
        ['Putting all preprocessing steps and the model in one pipeline, and splitting before fitting anything', 'The pipeline fits every step on the training data only, so the test data cannot influence it.'],
        [
          ['Preprocessing the whole dataset once, for consistency', 'This is exactly how test information leaks into training.'],
          ['Using a bigger test set', 'Its size does not stop leakage. The order of operations does.'],
          ['Training for more epochs', 'Training length has nothing to do with leakage.'],
        ],
      ),
      { goDeeper: [FEAT] },
    ),
  ],
  summary: [
    'Leakage is when information unavailable at prediction time enters training or evaluation, inflating test scores.',
    'Target leakage: a feature that reveals or is derived from the outcome. Ask "would I know this at prediction time?"',
    'Contamination: fitting scalers or selectors on all the data. Split first, and use a pipeline.',
    'Also watch for temporal and duplicate leakage. Treat suspiciously good scores as bugs to investigate.',
  ],
  goDeeper: [PITFALLS, FEAT],
})
