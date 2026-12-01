import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const SPLIT = { label: 'scikit-learn: train_test_split', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html' }

export default lesson({
  id: 'sk-data-split',
  title: 'Loading data and train/test splits',
  module: 'ml',
  topic: 'sklearn',
  minutes: 6,
  pieces: [
    piece(
      'Why hold data back',
      [
        P('A model can memorise its training examples, so a score on the data it learned from says little about how it will do on **new** data. To measure honestly, set some data aside before training. The model never sees it during training, and you use it only to test.'),
        TABLE(
          ['Part', 'Used for'],
          ['**Training set**', 'Teaching the model'],
          ['**Test set**', 'Checking how it does on data it has never seen'],
        ),
      ],
      mc(
        'q1',
        'Why is the model\'s score on its own training data a poor guide to real-world performance?',
        ['It may have memorised those examples, so the score is too optimistic about new data.', 'A fair estimate needs examples the model never learned from.'],
        [
          ['Training data is always wrong.', 'It is not wrong. The issue is that the model has already seen it.'],
          ['The score is calculated incorrectly on training data.', 'The score is fine. It simply answers the wrong question.'],
          ['Training data is too small.', 'Size is a separate concern. A big training set still gives an optimistic score.'],
        ],
      ),
      { goDeeper: [SPLIT] },
    ),
    piece(
      'train_test_split',
      [
        P('`train_test_split` shuffles the rows and cuts them into two parts. `test_size=0.2` puts 20% in the test set. `random_state` fixes the shuffle, so you get the **same split every time** and results can be reproduced.'),
        CODE('from sklearn.model_selection import train_test_split\n\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.2, random_state=42\n)'),
      ],
      predict(
        'q2',
        'What does this print?',
        'from sklearn.model_selection import train_test_split\n\nX = list(range(10))\ny = list(range(10))\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)\nprint(len(X_train), len(X_test))',
        ['8 2', 'Twenty percent of 10 rows is 2 for testing, which leaves 8 for training.'],
        [
          ['2 8', 'The training set is the larger part. 20% goes to testing.'],
          ['10 2', 'The 10 rows are divided between the two sets, not copied into both.'],
          ['5 5', '`test_size=0.2` means 20%, not half.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing the call',
      [
        P('`train_test_split` returns **four** pieces, in a fixed order: the training features, the test features, the training answers, and the test answers.'),
      ],
      snippet(
        'q3',
        'Write the line that splits `X` and `y` into the four variables `X_train, X_test, y_train, y_test`, with 20% for testing and `random_state=42`.',
        {
          placeholder: 'X_train, X_test, y_train, y_test = ...',
          accept: [
            'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)',
            'X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42, test_size=0.2)',
          ],
          hint: 'Call `train_test_split` with X, y, then the two keyword settings.',
          near: [[/y_train,y_test=.*X_train,X_test/, 'The order of the four outputs is X_train, X_test, y_train, y_test. Mixing it up would swap features and answers.']],
          correct: 'Yes. Always take the outputs in the order train features, test features, train answers, test answers.',
          wrong: 'Not quite. Call `train_test_split(X, y, test_size=0.2, random_state=42)` and unpack the four results in order.',
        },
      ),
    ),
    piece(
      'Keeping class proportions',
      [
        P('With classification, a random split can leave the test set with the wrong mix of classes, which is a big problem when one class is rare. `stratify=y` keeps the **class proportions the same** in both parts.'),
      ],
      predict(
        'q4',
        'The data has five 0s and five 1s. With `stratify=y`, what does this print for the number of 1s in the test set?',
        'from sklearn.model_selection import train_test_split\n\ny = [0] * 5 + [1] * 5\nX = [[i] for i in range(10)]\n_, _, _, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)\nprint(sum(y_test))',
        ['1', 'The test set has 2 rows. Stratifying keeps the 50/50 mix, so one is a 0 and one is a 1.'],
        [
          ['0', 'Stratifying guarantees both classes appear in the test set in the original proportion.'],
          ['2', 'That would mean the test set contains only 1s, which breaks the 50/50 balance.'],
          ['5', 'The test set has only 2 rows, so it cannot hold five 1s.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Reproducibility',
      [
        P('Without `random_state`, every run shuffles differently, so your score changes and you cannot tell whether a change to the model made it better or you were just lucky. Fix the seed while you are developing.'),
      ],
      mc(
        'q5',
        'You rerun your notebook and the test score moves from 0.84 to 0.81, with no code changes. What is the most likely reason?',
        ['The split is random, and `random_state` was not set, so each run uses different training and test rows.', 'Different rows in each set give different scores. Fixing the seed makes experiments comparable.'],
        [
          ['The test set got smaller in secret.', 'The size is set by `test_size`. A different shuffle is the cause.'],
          ['The model forgot what it learned.', 'Each run trains a new model on the data it is given.'],
          ['scikit-learn updated itself overnight.', 'A package does not change by itself while you rerun a notebook.'],
        ],
      ),
    ),
    piece(
      'Split first, then everything else',
      [
        P('Anything that **learns from data**, such as a scaler that computes means, must be fitted on the **training set only**. If you fit it on the whole dataset before splitting, information from the test rows leaks into training and the score becomes too optimistic. You will meet this as **data leakage**.'),
        NOTE('Order: split first. Then fit scalers and encoders on the training data only, and apply them to the test data.'),
      ],
      mc(
        'q6',
        'You scale all features using the mean and spread of the **whole** dataset, and then split into train and test. What is wrong?',
        ['Information from the test rows influenced the scaling, so the test score is slightly too optimistic.', 'The scaler learned from the test data too. To keep the test set truly unseen, split first and fit the scaler on the training data only.'],
        [
          ['Nothing: scaling is not part of learning.', 'A scaler learns means and spreads from data. That is exactly why it must not see the test rows.'],
          ['The data is now too small.', 'Scaling does not change how many rows there are.'],
          ['The split will fail.', 'The split works. The problem is leakage, which does not raise any error.'],
        ],
      ),
    ),
  ],
  summary: [
    'Hold data back for testing, because a model\'s score on its training data is too optimistic.',
    '`train_test_split(X, y, test_size=0.2, random_state=42)` returns X_train, X_test, y_train, y_test.',
    '`stratify=y` keeps class proportions, and `random_state` makes the split repeatable.',
    'Split first. Fit scalers and encoders on the training data only, to avoid leakage.',
  ],
  goDeeper: [SPLIT, { label: 'scikit-learn: common pitfalls (data leakage)', url: 'https://scikit-learn.org/stable/common_pitfalls.html' }],
})
