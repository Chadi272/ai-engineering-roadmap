import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }
const SK = { label: 'scikit-learn: polynomial features', url: 'https://scikit-learn.org/stable/modules/preprocessing.html#polynomial-features' }

export default lesson({
  id: 'fe-interactions',
  title: 'Interactions and domain features',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 6,
  pieces: [
    piece(
      'When features work together',
      [
        P('Sometimes the signal lies in how features **combine**, and not in any one of them. A house\'s price depends on its area **and** its neighbourhood together. A linear model adds features, so it cannot see a combination unless you provide it. An **interaction feature** is a new column made from two or more existing ones, such as their product.'),
      ],
      mc(
        'q1',
        'A linear model predicts delivery time from "distance" and "is_rush_hour". The real effect is that rush hour slows long trips much more than short ones. What helps the linear model capture that?',
        ['An interaction feature such as distance × is_rush_hour', 'A linear model adds the effects of each feature. The product lets it represent an effect that depends on both together.'],
        [
          ['Removing the distance feature', 'Distance is an important part of the effect.'],
          ['Making the learning rate smaller', 'The limitation is in the features the model can see, not in the training speed.'],
          ['Nothing: linear models capture all interactions', 'They only add separate effects, unless you create interaction features.'],
        ],
      ),
      { goDeeper: [FEAT] },
    ),
    piece(
      'Polynomial features',
      [
        P('`PolynomialFeatures(degree=2)` creates all the squares and pairwise products automatically. For two features `a` and `b`, you get: `1, a, b, a², a·b, b²`. A linear model on these can fit curves and interactions.'),
        CODE('from sklearn.preprocessing import PolynomialFeatures\n\nPolynomialFeatures(degree=2).fit_transform([[2, 3]])'),
      ],
      predict(
        'q2',
        'What does this print?',
        'from sklearn.preprocessing import PolynomialFeatures\n\nout = PolynomialFeatures(degree=2).fit_transform([[2, 3]])\nprint(out.tolist())',
        ['[[1.0, 2.0, 3.0, 4.0, 6.0, 9.0]]', 'For a = 2 and b = 3, the features are 1, a = 2, b = 3, a² = 4, a·b = 6 and b² = 9.'],
        [
          ['[[2.0, 3.0, 6.0]]', 'That has only the originals and one product. Degree 2 also adds the squares and the constant 1.'],
          ['[[1.0, 2.0, 3.0, 5.0, 6.0, 9.0]]', 'The squared term a² is 4, not 5.'],
          ['[[4.0, 6.0, 9.0]]', 'These are only the squares and the product. The result also includes the constant and the originals.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The cost of many features',
      [
        P('The number of polynomial features **explodes**: 10 features at degree 3 give 286 columns, and 100 features at degree 3 give over 176,000. More columns mean slower training and a bigger chance of overfitting. Use polynomial features sparingly, with regularisation, or let a tree-based model find the interactions on its own.'),
      ],
      mc(
        'q3',
        'You have 100 features and add all degree-3 polynomial terms, creating well over 100,000 columns. What is the likely consequence?',
        ['Training becomes slow and heavy, and the model is very likely to overfit', 'Far more columns than useful signal gives the model huge freedom to memorise noise.'],
        [
          ['Accuracy is guaranteed to improve', 'Many extra columns often hurt generalisation.'],
          ['Nothing changes, because the extra columns are ignored', 'Every column is used, which increases cost and the risk of overfitting.'],
          ['The data shrinks', 'The data becomes much wider.'],
        ],
      ),
    ),
    piece(
      'Ratios and domain features',
      [
        P('The most valuable features often come from **knowing the problem**. A ratio can express something that the raw columns hide.'),
        TABLE(
          ['Problem', 'Raw columns', 'Engineered feature'],
          ['House price', 'price, area_m2', 'price per square metre'],
          ['Credit risk', 'debt, income', 'debt-to-income ratio'],
          ['Churn', 'last_login, today', 'days since last login'],
          ['Fraud', 'amount, usual_amount', 'amount relative to usual'],
        ),
      ],
      snippet(
        'q4',
        'The columns are `debt` and `income`. Write the expression for the debt-to-income ratio.',
        {
          placeholder: '...',
          accept: ['debt / income'],
          hint: 'It is debt divided by income.',
          near: [[/^income\/debt$/, 'That is income to debt, the inverse. The usual measure is debt divided by income.']],
          correct: 'Yes. Lenders watch this ratio closely, and a model can use it directly instead of working it out from two raw columns.',
          wrong: 'Not quite. Divide the debt by the income.',
          verify: [{ py: 'debt, income = 20000, 80000\nprint(debt / income)', expect: '0.25' }],
        },
      ),
    ),
    piece(
      'Aggregations over history',
      [
        P('When each row is an event (a purchase, a login, a transaction), summarise the history per customer: **how many** events in the last 30 days, the **average** amount, the **maximum**, the **time since the last** one. Such aggregates summarise behaviour in a way a single row cannot.'),
      ],
      predict(
        'q5',
        'What does this print for the number of purchases and the average amount per customer?',
        'purchases = [("ada", 10), ("bo", 5), ("ada", 30), ("ada", 20)]\nstats = {}\nfor who, amount in purchases:\n    stats.setdefault(who, []).append(amount)\nprint({who: (len(v), sum(v) / len(v)) for who, v in sorted(stats.items())})',
        ["{'ada': (3, 20.0), 'bo': (1, 5.0)}", 'Ada made 3 purchases of 10, 30 and 20, which average 20. Bo made one purchase of 5.'],
        [
          ["{'ada': (3, 60), 'bo': (1, 5)}", '60 is Ada\'s total. The second number in each pair is the average amount.'],
          ["{'ada': (2, 20.0), 'bo': (1, 5.0)}", 'Ada appears three times in the list, so her count is 3.'],
          ["{'ada': (3, 10.0), 'bo': (1, 5.0)}", 'The average of 10, 30 and 20 is 20, not 10.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Mind the time window',
      [
        P('Aggregates must only use information **before** the moment of prediction. "Total purchases this year" computed at the end of the year leaks the future into earlier rows. Always compute history features **as of the prediction date**, which is a common source of leakage.'),
        NOTE('Feature engineering is where domain knowledge pays most. Talk to the people who understand the process that produced the data.'),
      ],
      mc(
        'q6',
        'You predict churn for each customer as of 1 March. One feature is "number of support tickets in 2026", computed from data through December. What is wrong?',
        ['It counts tickets after 1 March, so it leaks the future into the prediction', 'On 1 March you could not know about later tickets, and tickets near the end often follow the customer\'s decision to leave.'],
        [
          ['Nothing: more tickets are always more information', 'Information from after the prediction date is not available in real use.'],
          ['The feature is too small', 'Its size is not the problem. Its timing is.'],
          ['Support tickets cannot predict churn', 'They can, if counted only up to the prediction date.'],
        ],
      ),
    ),
  ],
  summary: [
    'Interaction features such as products let simple models represent effects that depend on several features together.',
    '`PolynomialFeatures` adds squares and products automatically, but the number of columns explodes. Use sparingly.',
    'Domain features, such as ratios and durations, often beat anything automatic.',
    'Aggregate history per entity, and compute it only from information available before the prediction date.',
  ],
  goDeeper: [FEAT, SK],
})
