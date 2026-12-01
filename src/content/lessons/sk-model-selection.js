import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const CV = { label: 'scikit-learn: cross-validation', url: 'https://scikit-learn.org/stable/modules/cross_validation.html' }
const GS = { label: 'scikit-learn: tuning hyper-parameters', url: 'https://scikit-learn.org/stable/modules/grid_search.html' }

export default lesson({
  id: 'sk-model-selection',
  title: 'Cross-validation and grid search',
  module: 'ml',
  topic: 'sklearn',
  minutes: 7,
  pieces: [
    piece(
      'One split can mislead',
      [
        P('A single train/test split gives you one number, and that number depends on **which rows** landed in the test set. With a lucky split you look better than you are. With an unlucky one, worse.'),
        P('**Cross-validation** repeats the experiment on several different splits and averages the scores, which gives a steadier estimate.'),
      ],
      mc(
        'q1',
        'Why is the average score from cross-validation more trustworthy than the score from one split?',
        ['It averages over several different splits, so it does not depend on one lucky or unlucky choice of test rows.', 'Each row gets a turn in a test fold, so the estimate is steadier.'],
        [
          ['It uses the test set for training.', 'Each fold is held out while the model trains on the rest. Test rows are never used to train that fold.'],
          ['It makes the model more accurate.', 'It measures performance more reliably. It does not change the model.'],
          ['It needs less data.', 'It reuses the same data several times. It does not need less.'],
        ],
      ),
      { goDeeper: [CV] },
    ),
    piece(
      'K folds',
      [
        P('In **k-fold** cross-validation, the data is cut into `k` equal parts called folds. Each fold takes one turn as the test set while the other `k − 1` folds train the model, which gives `k` scores.'),
        FLOW(['Fold 1 tests, folds 2 to 5 train'], ['Fold 2 tests, the rest train'], ['...'], ['Fold 5 tests, folds 1 to 4 train'], ['Average the 5 scores']),
      ],
      predict(
        'q2',
        'What does this print for the size of each test fold?',
        'from sklearn.model_selection import KFold\n\nsizes = [len(test) for _, test in KFold(n_splits=5).split(range(10))]\nprint(sizes)',
        ['[2, 2, 2, 2, 2]', 'Ten rows split into five folds gives two rows per fold. Each fold serves once as the test set.'],
        [
          ['[5, 5]', 'There are five folds, not two.'],
          ['[10, 10, 10, 10, 10]', 'Each test fold holds only its own share of the rows.'],
          ['[1, 1, 1, 1, 1]', 'Ten rows divided across five folds is two per fold.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'cross_val_score',
      [
        P('`cross_val_score(model, X, y, cv=5)` does the whole loop for you: it clones the model, fits it on each training part, scores it on each test fold, and returns the `k` scores. A good report is the **mean and the spread**.'),
        CODE('from sklearn.model_selection import cross_val_score\n\nscores = cross_val_score(model, X, y, cv=5)\nprint(scores.mean(), scores.std())'),
      ],
      snippet(
        'q3',
        'Write the call that scores `model` on `X` and `y` with 5-fold cross-validation, and store the result in `scores`.',
        {
          placeholder: 'scores = ...',
          accept: ['scores = cross_val_score(model, X, y, cv=5)'],
          hint: 'Pass the model, X and y, and set the number of folds with `cv=`.',
          near: [[/^scores=model\.score\(X,y\)$/, '`model.score` evaluates on the data you give it, using one fixed model. Cross-validation needs `cross_val_score`, which refits on each fold.']],
          correct: 'Yes. Each of the 5 scores comes from a model trained without that fold\'s rows.',
          wrong: 'Not quite. Call `cross_val_score` with the model, X, y and `cv=5`.',
        },
      ),
    ),
    piece(
      'Tuning hyperparameters',
      [
        P('Hyperparameters are settings you choose, such as the depth of a tree or the strength of regularisation. **Grid search** tries every combination from a grid you provide, scores each one with cross-validation and reports the best.'),
        CODE('from sklearn.model_selection import GridSearchCV\n\ngrid = GridSearchCV(model, {"C": [0.1, 1, 10]}, cv=5)\ngrid.fit(X_train, y_train)\nprint(grid.best_params_)'),
      ],
      mc(
        'q4',
        'A grid search tries 3 values of one setting and 4 values of another, with 5-fold cross-validation. How many times is the model trained?',
        ['60: 12 combinations, each trained 5 times', '3 × 4 = 12 combinations, and each needs 5 fits, one per fold. Grids grow fast, which is why they can be slow.'],
        [
          ['12', 'That is the number of combinations. Cross-validation trains each combination 5 times.'],
          ['7', 'Combinations multiply (3 × 4), they do not add.'],
          ['5', 'That is the number of folds for a single combination.'],
        ],
      ),
      { goDeeper: [GS] },
    ),
    piece(
      'Do not tune on the test set',
      [
        P('If you try many settings and keep whichever scores best on the **test set**, the test set has become part of your training process, and its score is now optimistic. Tune with cross-validation on the **training** data only, then touch the test set **once**, at the end.'),
        TABLE(
          ['Step', 'Uses'],
          ['Choose settings (grid search)', 'Cross-validation on the training set'],
          ['Final honest check', 'The test set, once'],
        ),
      ],
      fixbug(
        'q5',
        'This code tunes a model but peeks at the test set while doing it. Find the line, then pick the fix.',
        [
          [0, 'X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)'],
          [0, 'grid = GridSearchCV(model, params, cv=5)'],
          [0, 'grid.fit(X_test, y_test)'],
          [0, 'print(grid.best_params_)'],
        ],
        3,
        'grid.fit(X_train, y_train)',
        [
          ['grid.fit(X, y)', 'The full data includes the test rows, which would leak them into tuning just the same.'],
          ['grid.fit(X_test, y_train)', 'The rows and answers would not match, and the test set is still used for tuning.'],
          ['grid.predict(X_test)', '`predict` makes predictions. It does not run the search.'],
        ],
        {
          lineWhy: { 1: 'Splitting first is correct.', 2: 'Building the search with cross-validation is correct.', 4: 'Printing the best settings is fine, once they come from the training data.' },
          correct: 'Tune on the training data. Cross-validation inside the grid search already provides the validation scores, so the test set stays untouched for one final check.',
        },
      ),
    ),
    piece(
      'Cost matters too',
      [
        P('Cross-validation and grid search multiply the training work. A small grid is a good start. For bigger searches, **RandomizedSearchCV** samples a fixed number of random combinations instead of trying them all, which often finds a good setting much faster.'),
        NOTE('More tuning is not always better. A model that is slightly less tuned but much cheaper to train is often the right choice.'),
      ],
      mc(
        'q6',
        'Your grid has 6 settings with 5 values each, which means 15,625 combinations, and each fit takes a minute. What is a sensible way to proceed?',
        ['Use a randomized search over a limited number of combinations, and refine the promising region', 'Sampling a few dozen combinations gets close to the best result at a tiny fraction of the cost.'],
        [
          ['Run the full grid and wait about 11 days', 'The cost grows with every setting you add. A random sample is usually enough.'],
          ['Skip tuning and use the first values you can think of', 'A little tuning usually helps. Just keep its cost under control.'],
          ['Tune on the test set to save time', 'That makes the final score optimistic and meaningless.'],
        ],
      ),
    ),
  ],
  summary: [
    'Cross-validation averages scores across k different train/test splits, giving a steadier estimate than one split.',
    '`cross_val_score(model, X, y, cv=5)` returns one score per fold. Report the mean and the spread.',
    '`GridSearchCV` tries every combination of settings with cross-validation. Its cost multiplies fast.',
    'Tune on the training data only, and use the test set once at the end. Use randomized search for big grids.',
  ],
  goDeeper: [CV, GS],
})
