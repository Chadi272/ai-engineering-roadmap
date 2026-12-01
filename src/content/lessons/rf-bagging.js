import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 15: random forests (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: ensembles, random forests', url: 'https://scikit-learn.org/stable/modules/ensemble.html#random-forests' }

export default lesson({
  id: 'rf-bagging',
  title: 'Bagging and random forests',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 7,
  pieces: [
    piece(
      'Wisdom of the crowd',
      [
        P('One tree is unstable, but the **average of many different trees** is stable. This is the idea behind an **ensemble**: combine many models, each a bit wrong in a different way, and their mistakes tend to cancel out. For classification they **vote**, and for regression they **average**.'),
        P('The catch is that the models must be **different** from each other. Ten identical trees would give ten identical votes.'),
      ],
      mc(
        'q1',
        'Why does averaging many different trees give a better model than a single tree?',
        ['Their individual errors differ, so many of them cancel out, reducing variance.', 'A crowd of varied, imperfect voters is more reliable than one voter, as long as their errors are not all the same.'],
        [
          ['Each tree is individually perfect.', 'Individual trees are imperfect. The benefit comes from combining them.'],
          ['More trees always means more overfitting.', 'Adding trees to a forest generally does not increase overfitting. It reduces variance.'],
          ['Averaging makes the training data larger.', 'The data is unchanged. The prediction becomes more stable.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Bagging: different data for each tree',
      [
        P('**Bagging** (bootstrap aggregating) makes trees different by giving each one a different training set. Each set is a **bootstrap sample**: rows drawn from the original data **with replacement**, to the same size. Some rows appear several times and others not at all.'),
        FLOW(['Original data: n rows'], ['Draw n rows with replacement (tree 1)'], ['Draw n rows with replacement (tree 2)'], ['...'], ['Vote or average the trees']),
      ],
      predict(
        'q2',
        'When n rows are drawn with replacement n times, about what share of the original rows never appear in a bootstrap sample? What does this print for n = 1,000?',
        'n = 1000\nprint(round((1 - 1 / n) ** n, 3))',
        ['0.368', 'Each draw misses a given row with probability 1 − 1/n, and there are n draws. For large n, that is about 36.8%. So each tree sees only about 63% of the distinct rows.'],
        [
          ['0.5', 'About 37% of rows are left out, not half of them.'],
          ['0.001', 'That is 1/n, the chance that a specific draw picks a specific row. The question asks for the share never picked in n draws.'],
          ['0.0', 'A sizeable fraction (about a third) of rows are never drawn.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Random forests: random features too',
      [
        P('A **random forest** adds one more twist. At every split, each tree may consider only a **random subset of the features**. This stops all the trees from picking the same strongest feature first, so they become more different, and the average gets better.'),
        TABLE(
          ['Source of difference', 'How'],
          ['Different rows', 'Each tree trains on a bootstrap sample'],
          ['Different features', 'Each split looks at a random subset of the features'],
        ),
      ],
      mc(
        'q3',
        'Why does a random forest restrict each split to a random subset of the features?',
        ['So the trees do not all pick the same dominant feature, which makes them more different from each other', 'More diverse trees make errors that cancel better, which lowers the variance of the average.'],
        [
          ['To make training slower', 'Speed is not the goal. Diversity is.'],
          ['Because trees cannot handle many features', 'Trees handle many features well. The restriction is deliberate.'],
          ['To reduce the number of trees needed to zero', 'You still need many trees. The subset makes them more varied.'],
        ],
      ),
    ),
    piece(
      'Voting',
      [
        P('For classification, each tree casts a vote and the forest returns the class with the most votes. For probabilities, it averages the trees\' predicted probabilities.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'from collections import Counter\n\nvotes = ["fraud", "ok", "fraud", "ok", "fraud"]\nprint(Counter(votes).most_common(1)[0][0])',
        ['fraud', 'Three of the five trees voted fraud and two voted ok. The majority wins.'],
        [
          ['ok', 'Only two trees voted ok. Fraud has three.'],
          ['3', 'That is the number of votes, not the class they were for.'],
          ["['fraud', 'ok']", 'The forest returns a single winning class.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'In scikit-learn',
      [
        P('`RandomForestClassifier` does all of this. The main settings are `n_estimators` (the number of trees) and `max_depth` and `min_samples_leaf` (as for a single tree). More trees give a more stable result, with diminishing returns after a hundred or a few hundred, and cost only time and memory, not overfitting.'),
        CODE('from sklearn.ensemble import RandomForestClassifier\n\nforest = RandomForestClassifier(n_estimators=200, random_state=42)\nforest.fit(X_train, y_train)'),
      ],
      snippet(
        'q5',
        'Write the expression that creates a random forest classifier with 200 trees and `random_state=42`.',
        {
          placeholder: 'RandomForestClassifier(...)',
          accept: ['RandomForestClassifier(n_estimators=200, random_state=42)', 'RandomForestClassifier(random_state=42, n_estimators=200)'],
          hint: 'The number of trees is set with `n_estimators`.',
          near: [[/^RandomForestClassifier\(trees=200/, 'The setting is not called `trees`. In scikit-learn it is `n_estimators`.']],
          correct: 'Yes. Fixing `random_state` makes the forest reproducible, since bootstrapping and feature sampling are random.',
          wrong: 'Not quite. Use `RandomForestClassifier` with `n_estimators=200` and `random_state=42`.',
          verify: [{ py: 'from sklearn.ensemble import RandomForestClassifier\nf = RandomForestClassifier(n_estimators=200, random_state=42)\nprint(f.n_estimators)', expect: '200' }],
        },
      ),
    ),
    piece(
      'Free validation: out-of-bag score',
      [
        P('Each tree never saw about 37% of the rows. Those left-out rows are a ready-made validation set for that tree. Averaging these predictions gives an **out-of-bag (OOB) score**, an honest estimate of performance with no separate validation split needed. Switch it on with `oob_score=True`.'),
        NOTE('OOB is a convenient check, but a proper held-out test set is still the final judge.'),
      ],
      mc(
        'q6',
        'How does a random forest get an out-of-bag score without a separate validation set?',
        ['It scores each row using only the trees that never saw that row during training.', 'Rows left out of a tree\'s bootstrap sample act as validation data for that tree, so the combined predictions are honest.'],
        [
          ['It tests every tree on the data it was trained on.', 'That would give an overly optimistic score. OOB uses only data a tree has not seen.'],
          ['It trains a separate extra model for validation.', 'No extra model is needed. The left-out rows already exist.'],
          ['It guesses the score from the number of trees.', 'The score is computed from real predictions on left-out rows.'],
        ],
      ),
    ),
  ],
  summary: [
    'An ensemble of different models averages out their individual errors, which reduces variance.',
    'Bagging trains each tree on a bootstrap sample (rows drawn with replacement), leaving out about 37% of the rows.',
    'A random forest also lets each split see only a random subset of the features, making the trees more diverse.',
    'Classification takes a majority vote. `n_estimators` sets the number of trees, and the out-of-bag score gives a free validation estimate.',
  ],
  goDeeper: [ESL, SK],
})
