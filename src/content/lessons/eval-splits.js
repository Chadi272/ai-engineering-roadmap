import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const SK = { label: 'scikit-learn: cross-validation and TimeSeriesSplit', url: 'https://scikit-learn.org/stable/modules/cross_validation.html#time-series-split' }
const ESL = { label: 'The Elements of Statistical Learning, chapter 7 (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'eval-splits',
  title: 'Train, validation and test sets',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 6,
  pieces: [
    piece(
      'Three sets, three jobs',
      [
        P('Earlier you saw a two-way split. Serious work uses **three** parts, because you make decisions along the way: which model, which settings, which features. Each decision, tested on the same data, quietly fits to it.'),
        TABLE(
          ['Set', 'Job', 'How often you look at it'],
          ['**Training**', 'Learning the model\'s parameters', 'Constantly'],
          ['**Validation**', 'Choosing models and settings', 'Many times'],
          ['**Test**', 'The final, honest estimate', 'Once, at the very end'],
        ),
      ],
      predict(
        'q1',
        'A dataset of 1,000 rows is split 60% / 20% / 20%. What does this print for the sizes of the training, validation and test sets?',
        'n = 1000\nprint([int(n * 0.6), int(n * 0.2), int(n * 0.2)])',
        ['[600, 200, 200]', '60% of 1,000 is 600, and each 20% part is 200. The three parts add up to the whole dataset.'],
        [
          ['[800, 100, 100]', 'The training set is 60%, which is 600 rows, and the other two are 20% each.'],
          ['[600, 400, 0]', 'There is no third part in that split. The test set is a separate 20%.'],
          ['[333, 333, 334]', 'That would be an even three-way split. The proportions here are 60/20/20.'],
        ],
        { py: true },
      ),
      { goDeeper: [ESL] },
    ),
    piece(
      'Why the test set must stay sealed',
      [
        P('Every time you look at the test score and then change something, a little information flows back, and the test set becomes part of your training process. After enough tries, its score is **optimistic**, with no clean data left to expose it. So you use validation data for all choices, and open the test set **once**.'),
      ],
      mc(
        'q2',
        'You try 50 different model settings, each time checking the score on your test set, and keep the best. What is wrong?',
        ['The test score is now optimistic: you selected the settings that happened to suit that particular test set.', 'Choosing among many options by one fixed set means the winner partly reflects luck on that set.'],
        [
          ['Nothing: the test set exists to be used repeatedly', 'Used repeatedly, it stops being an unbiased estimate.'],
          ['You need more settings to try', 'More tries would make the problem worse.'],
          ['The test set should have been smaller', 'Its size is not the problem. The repeated use is.'],
        ],
      ),
    ),
    piece(
      'When rows are not independent',
      [
        P('Random shuffling assumes that rows are independent. Often they are not, and shuffling quietly leaks information.'),
        TABLE(
          ['Situation', 'Problem with a random split', 'Better split'],
          ['Data over time (sales, prices, logs)', 'The model trains on the future to predict the past', 'Train on earlier dates, test on later ones'],
          ['Several rows per person or patient', 'The same person is in both train and test', 'Split by person (a group split)'],
          ['Duplicate or near-duplicate rows', 'Test rows have twins in training', 'Remove duplicates before splitting'],
        ),
      ],
      mc(
        'q3',
        'You predict next month\'s sales from the last three years of records, and shuffle all rows randomly before splitting. What is the problem?',
        ['The model sees future months during training, so the test score is unrealistically good.', 'In real use you only know the past. A random shuffle lets the model learn from the future.'],
        [
          ['Nothing: shuffling is always correct', 'For time-ordered data it causes leakage from the future.'],
          ['The dataset is too big', 'Size is not the problem. The order of time is.'],
          ['Sales data cannot be predicted', 'It can, but the evaluation must respect the order of time.'],
        ],
      ),
    ),
    piece(
      'Splitting by time',
      [
        P('For time-ordered data, switch off the shuffle so that the earlier rows train and the later rows test. `train_test_split(..., shuffle=False)` keeps the order. For cross-validation, `TimeSeriesSplit` does the same repeatedly, always testing on data that comes after the training part.'),
      ],
      fixbug(
        'q4',
        'The rows are ordered by date, and the test set should contain the most recent 20%. Find the line, then pick the fix.',
        [
          [0, 'from sklearn.model_selection import train_test_split'],
          [0, 'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=True)'],
        ],
        2,
        'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)',
        [
          ['X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)', 'A `random_state` makes the random shuffle repeatable, but it is still random, so future rows still land in training.'],
          ['X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y)', '`stratify` keeps class proportions, and still shuffles the rows.'],
          ['X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.8, shuffle=True)', 'This changes the split size and keeps the shuffle. Neither fixes the time order.'],
        ],
        {
          lineWhy: { 1: 'The import is fine.' },
          correct: 'With `shuffle=False`, the first 80% of rows (the oldest) train the model, and the last 20% (the newest) test it, as in real use.',
          verify: [{ py: 'from sklearn.model_selection import train_test_split\nX = list(range(10))\ny = list(range(10))\n_, X_test, _, _ = train_test_split(X, y, test_size=0.2, shuffle=False)\nprint(X_test)', expect: '[8, 9]' }],
        },
      ),
    ),
    piece(
      'Group splits',
      [
        P('If your data has several rows for the same person, patient, device or document, keep **all rows of one group together** on the same side of the split. Otherwise the model can recognise individuals it has seen in training, and the test score reflects memorising people, not generalising to new ones. scikit-learn offers `GroupKFold` and `GroupShuffleSplit`.'),
      ],
      mc(
        'q5',
        'A model predicts disease from medical scans. Each patient has 20 scans. You split scans randomly into training and test sets. Why is the test score misleading?',
        ['Scans from the same patient appear in both sets, so the model can recognise the patient rather than the disease', 'The split must keep each patient entirely on one side, to test how the model does on people it has never seen.'],
        [
          ['There are not enough scans', 'Twenty per patient is plenty. The problem is how they are divided.'],
          ['Scans cannot be split', 'They can. They must be split by patient.'],
          ['The test set is too easy because it is large', 'Size is not the cause. The shared patients are.'],
        ],
      ),
    ),
    piece(
      'Match the split to how the model will be used',
      [
        P('The guiding question is: **how will the model meet new data in real life?** If it will predict the future, test on the future. If it will meet new customers, test on new customers. If it will meet new documents, test on new documents. The split should simulate that situation as closely as possible.'),
        NOTE('This applies to AI systems too. A retrieval system tested only on questions that were also used to tune it has not been tested on new questions.'),
      ],
      mc(
        'q6',
        'A model will be used on **new customers** who have never been seen. Which evaluation best matches this?',
        ['Hold out a group of customers completely, and test only on them', 'It reproduces the real situation: predicting for people the model has never seen.'],
        [
          ['Test on the same customers it trained on', 'That measures memory, not how it handles new people.'],
          ['Test on a random sample of rows that includes training customers', 'Rows of known customers would leak into the test set.'],
          ['Skip testing', 'Without a test that matches real use, you have no evidence the model works.'],
        ],
      ),
    ),
  ],
  summary: [
    'Use three sets: training to learn, validation to choose, and a test set that you open only once.',
    'Repeatedly checking the test set while making choices makes its score optimistic.',
    'For time-ordered data, split by time. For repeated people or devices, split by group. Remove duplicates before splitting.',
    'Design the split to match how the model will meet new data in real use.',
  ],
  goDeeper: [SK, ESL],
})
