import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: gradient tree boosting', url: 'https://scikit-learn.org/stable/modules/ensemble.html#gradient-boosting' }
const ESL = { label: 'The Elements of Statistical Learning, chapter 10: boosting and additive trees (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'boosting',
  title: 'Boosting and gradient-boosted trees',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 7,
  pieces: [
    piece(
      'Learning from mistakes',
      [
        P('A random forest trains its trees **independently**, in parallel, and averages them. **Boosting** works in the opposite way: it trains trees **one after another**, and each new tree focuses on the **mistakes of the ones before it**. A small, simple tree is added at a time, gradually improving the combined model.'),
        FLOW(['Start with a simple prediction'], ['Find where it is wrong (the residuals)'], ['Train a small tree to predict those errors'], ['Add it, scaled by a learning rate'], ['Repeat']),
      ],
      mc(
        'q1',
        'How does a boosted model differ from a random forest?',
        ['Its trees are built one after another, each correcting the errors of the earlier ones, instead of independently.', 'A forest averages independent trees. Boosting builds a chain in which each step fixes what is still wrong.'],
        [
          ['It uses only one tree.', 'Boosting uses many trees, combined in sequence.'],
          ['It trains all trees at the same time on the same data and averages them.', 'That describes a random forest.'],
          ['It never uses decision trees.', 'The most popular boosting methods are built from small trees.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'One boosting step',
      [
        P('Here is the idea in numbers. The first prediction for everything is the **average** of the answers. The **residual** is the amount by which each answer is above or below it. The next tree learns to predict those residuals, and we add a **fraction** of its prediction (the learning rate) to the model.'),
      ],
      predict(
        'q2',
        'The answers are [3, 5, 8], and the first model predicts the mean, 5, for every example. A perfect next tree predicts the residuals, and a learning rate of 0.5 is used. What does this print?',
        'y = [3, 5, 8]\nbase = 5\nresiduals = [a - base for a in y]\nnew_pred = [base + 0.5 * r for r in residuals]\nprint(new_pred)',
        ['[4.0, 5.0, 6.5]', 'The residuals are [-2, 0, 3]. Adding half of each moves the predictions from 5 to 4.0, 5.0 and 6.5, closer to the true answers of 3, 5 and 8.'],
        [
          ['[3, 5, 8]', 'With a learning rate of 0.5, the model takes only half of each correction, and gets closer in steps.'],
          ['[5, 5, 5]', 'The corrections are added, so the predictions change.'],
          ['[-2, 0, 3]', 'These are the residuals. The new predictions add a share of them to the base.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The learning rate',
      [
        P('Each new tree is added with a small weight, the **learning rate**. Small steps need **more trees** to reach the same accuracy, but give a smoother, more accurate result and are less prone to overfitting. It is the trade-off between `learning_rate` and `n_estimators`: a lower rate needs more trees.'),
        TABLE(
          ['Learning rate', 'Trees needed', 'Risk'],
          ['High (e.g. 1.0)', 'Few', 'Overfits quickly'],
          ['Low (e.g. 0.05)', 'Many', 'Slower to train, usually more accurate'],
        ),
      ],
      mc(
        'q3',
        'You halve the learning rate of a gradient-boosted model. What should you usually do with the number of trees?',
        ['Increase it, because smaller steps need more trees to reach the same fit', 'Each tree contributes less, so you need more of them to cover the same ground.'],
        [
          ['Decrease it to keep the total the same', 'Fewer trees with smaller steps would leave the model underfit.'],
          ['Set it to one', 'A single small step would barely change the prediction.'],
          ['Nothing: they are unrelated', 'The two settings work together. A smaller rate calls for more trees.'],
        ],
      ),
    ),
    piece(
      'In scikit-learn',
      [
        P('`GradientBoostingClassifier` and `GradientBoostingRegressor` implement this. Most real projects use faster libraries built on the same idea, **XGBoost**, **LightGBM** and **CatBoost**, or scikit-learn\'s `HistGradientBoostingClassifier`. They work the same way from the outside: `fit` and `predict`.'),
        CODE('from sklearn.ensemble import GradientBoostingClassifier\n\nmodel = GradientBoostingClassifier(n_estimators=300, learning_rate=0.05, max_depth=3)'),
      ],
      snippet(
        'q4',
        'Write the expression that creates a gradient-boosted classifier with 300 trees and a learning rate of 0.05.',
        {
          placeholder: 'GradientBoostingClassifier(...)',
          accept: ['GradientBoostingClassifier(n_estimators=300, learning_rate=0.05)', 'GradientBoostingClassifier(learning_rate=0.05, n_estimators=300)'],
          hint: 'The settings are `n_estimators` and `learning_rate`.',
          near: [[/^GradientBoostingClassifier\(trees=300/, 'The number of trees is `n_estimators`, as with random forests.']],
          correct: 'Yes. The trees are built in sequence, each added with a weight of 0.05.',
          wrong: 'Not quite. Use `GradientBoostingClassifier` with `n_estimators=300` and `learning_rate=0.05`.',
          verify: [{ py: 'from sklearn.ensemble import GradientBoostingClassifier\nm = GradientBoostingClassifier(n_estimators=300, learning_rate=0.05)\nprint(m.n_estimators, m.learning_rate)', expect: '300 0.05' }],
        },
      ),
    ),
    piece(
      'Forest or boosting?',
      [
        TABLE(
          ['', 'Random forest', 'Gradient boosting'],
          ['Trees built', 'Independently, in parallel', 'In sequence'],
          ['Tree size', 'Deep', 'Shallow (often depth 3 to 6)'],
          ['Main benefit', 'Lowers variance', 'Lowers bias'],
          ['Tuning', 'Forgiving, works well by default', 'More settings, and can overfit if over-trained'],
        ),
        NOTE('On tabular data, well-tuned gradient boosting is often the most accurate classic method, and is a standard choice in competitions and industry.'),
      ],
      mc(
        'q5',
        'You want a strong model for tabular data quickly, with little tuning. Which is the safer first choice?',
        ['A random forest, because it works well with default settings and is hard to overfit', 'Forests are forgiving. Boosting often wins with careful tuning, but needs more care.'],
        [
          ['A boosted model with a very high learning rate and thousands of trees', 'That combination overfits easily.'],
          ['A single unpruned tree', 'A single deep tree overfits and is unstable.'],
          ['No model: tabular data cannot be predicted', 'Tree ensembles are among the best tools for tabular data.'],
        ],
      ),
    ),
    piece(
      'Knowing when to stop',
      [
        P('Because each tree fits the remaining errors, a boosted model will eventually start fitting **noise**. Training accuracy keeps rising, while validation accuracy peaks and then falls. **Early stopping** watches the validation score and stops adding trees when it stops improving for a few rounds.'),
      ],
      mc(
        'q6',
        'Your boosted model\'s training loss keeps falling as you add trees, but its validation loss started to rise after tree 180. What should you do?',
        ['Stop at around 180 trees, which early stopping does automatically', 'Past that point, new trees are fitting noise, so validation performance worsens.'],
        [
          ['Keep adding trees until training loss reaches zero', 'That would overfit badly. Validation loss is the signal to watch.'],
          ['Ignore the validation loss', 'It is the honest measure of how the model will perform on new data.'],
          ['Delete the validation data', 'Without it you could not detect the overfitting at all.'],
        ],
      ),
    ),
  ],
  summary: [
    'Boosting builds small trees in sequence, each correcting the errors of the model so far, scaled by a learning rate.',
    'A smaller learning rate needs more trees but is usually more accurate and less prone to overfitting.',
    'Random forests lower variance with independent deep trees. Boosting lowers bias with sequential shallow ones.',
    'Use early stopping on a validation set to stop adding trees before the model fits noise.',
  ],
  goDeeper: [ESL, SK, { label: 'XGBoost documentation', url: 'https://xgboost.readthedocs.io/en/stable/' }],
})
