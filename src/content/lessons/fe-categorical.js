import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection: encoding categorical predictors', url: 'https://feat.engineering/05-Encoding_Categorical_Predictors.html' }
const SK = { label: 'scikit-learn: encoding categorical features', url: 'https://scikit-learn.org/stable/modules/preprocessing.html#encoding-categorical-features' }

export default lesson({
  id: 'fe-categorical',
  title: 'Encoding categories',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 7,
  pieces: [
    piece(
      'Models need numbers',
      [
        P('Most models only understand numbers, so a column such as `city` or `size` must be **encoded**. The right encoding depends on whether the categories have a **natural order**.'),
        TABLE(
          ['Kind', 'Example', 'Usual encoding'],
          ['**Nominal** (no order)', 'city, colour, country', 'One-hot'],
          ['**Ordinal** (a real order)', 'small < medium < large', 'Ordinal (numbers that respect the order)'],
          ['**High cardinality**', 'zip code, user id, product id', 'Frequency, target encoding or embeddings'],
        ),
      ],
      mc(
        'q1',
        'Which column should be encoded with an ordinal mapping (1, 2, 3) rather than one-hot?',
        ['T-shirt size: small, medium, large', 'These categories have a genuine order, so numbers that increase with size keep that information.'],
        [
          ['Favourite colour', 'Colours have no natural order, so numbering them would invent a false ranking.'],
          ['City of residence', 'Cities are not ordered. One-hot encoding fits better.'],
          ['Customer id', 'An id has no meaningful order, and has very many values.'],
        ],
      ),
      { goDeeper: [FEAT, SK] },
    ),
    piece(
      'The false-order trap',
      [
        P('If you number nominal categories (Paris = 1, Oslo = 2, Rome = 3), a linear model will treat Rome as "three times Paris" and Oslo as sitting between them. That is nonsense. One-hot encoding avoids it by giving each category its own yes/no column.'),
      ],
      fixbug(
        'q2',
        'A linear model is given the cities as numbers, which invents a false order. Find the line, then pick the fix.',
        [
          [0, 'cities = ["Paris", "Oslo", "Rome", "Oslo"]'],
          [0, 'codes = {"Paris": 1, "Oslo": 2, "Rome": 3}'],
          [0, 'X = [[codes[c]] for c in cities]'],
        ],
        3,
        'X = [[int(c == city) for city in codes] for c in cities]',
        [
          ['X = [[codes[c] * 2] for c in cities]', 'Multiplying keeps the same false order, just on a bigger scale.'],
          ['X = [[len(c)] for c in cities]', 'The length of a name is unrelated to the city, and still a single made-up number.'],
          ['X = [[codes[c]] for c in cities if c != "Rome"]', 'This drops rows instead of fixing how the cities are represented.'],
        ],
        {
          lineWhy: { 1: 'The list of cities is fine.', 2: 'A lookup table is fine. The problem is how it is used.' },
          correct: 'Give each city its own 0/1 column. Then no city is "greater" than another, and the model can learn a separate effect for each.',
          verify: [{ py: 'cities = ["Paris", "Oslo", "Rome", "Oslo"]\ncodes = {"Paris": 1, "Oslo": 2, "Rome": 3}\nX = [[int(c == city) for city in codes] for c in cities]\nprint(X)', expect: '[[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 1, 0]]' }],
        },
      ),
    ),
    piece(
      'Ordinal encoding done right',
      [
        P('For a true order, spell it out. `OrdinalEncoder` lets you give the categories in order, so that the numbers match.'),
        CODE('from sklearn.preprocessing import OrdinalEncoder\n\nenc = OrdinalEncoder(categories=[["small", "medium", "large"]])\nenc.fit_transform([["large"], ["small"]])   # [[2.], [0.]]'),
      ],
      predict(
        'q3',
        'What does this print?',
        'from sklearn.preprocessing import OrdinalEncoder\n\nenc = OrdinalEncoder(categories=[["small", "medium", "large"]])\nprint(enc.fit_transform([["large"], ["small"], ["medium"]]).tolist())',
        ['[[2.0], [0.0], [1.0]]', 'With the order small, medium, large, they are numbered 0, 1 and 2. So "large" is 2, "small" is 0 and "medium" is 1.'],
        [
          ['[[0.0], [1.0], [2.0]]', 'That numbers them in the order of the rows. The encoding follows the category order you gave.'],
          ['[[1.0], [0.0], [2.0]]', 'These numbers do not follow the stated order small, medium, large.'],
          ['[["large"], ["small"], ["medium"]]', 'The encoder converts the text to numbers.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'High cardinality',
      [
        P('One-hot encoding a column with 50,000 distinct values creates 50,000 columns, which is slow, memory-hungry and makes models overfit. For such columns, common options are **frequency encoding** (replace each value with how often it occurs), **target encoding** (replace it with the average outcome for that value), grouping rare values into "other", or learned **embeddings** in neural networks.'),
      ],
      mc(
        'q4',
        'A `product_id` column has 80,000 distinct values. Why is one-hot encoding a poor choice?',
        ['It creates 80,000 mostly-zero columns, which is expensive and invites overfitting', 'Most columns would be nearly empty, so the model has little data on any single one.'],
        [
          ['One-hot encoding cannot handle text', 'It handles text categories well. The trouble is the number of categories.'],
          ['Product ids are numbers, so they need no encoding at all', 'An id is a label, not a quantity. Treating it as a number invents an order.'],
          ['It makes the data too small', 'It makes the data far wider, not smaller.'],
        ],
      ),
    ),
    piece(
      'Target encoding and its leakage risk',
      [
        P('**Target encoding** replaces each category with the average outcome for that category. It is compact and powerful, but dangerous: if you compute the average using the row\'s **own** answer, the feature contains the label. Compute it **only from the training data**, ideally with cross-validation folds, and smooth rare categories toward the overall average.'),
      ],
      predict(
        'q5',
        'Customers from each city have a churn label of 1 (left) or 0 (stayed). What does this print for the churn rate of each city?',
        'rows = [("Paris", 1), ("Paris", 0), ("Oslo", 0), ("Oslo", 0), ("Paris", 1)]\nrates = {}\nfor city in {c for c, _ in rows}:\n    labels = [y for c, y in rows if c == city]\n    rates[city] = round(sum(labels) / len(labels), 2)\nprint(dict(sorted(rates.items())))',
        ["{'Oslo': 0.0, 'Paris': 0.67}", 'Paris has labels 1, 0, 1, so its mean is 2 ÷ 3, about 0.67. Oslo has labels 0, 0, so its mean is 0.0. Target encoding would replace each city name with these numbers.'],
        [
          ["{'Oslo': 0.67, 'Paris': 0.0}", 'The two cities are swapped. Paris has two churners out of three.'],
          ["{'Oslo': 0.5, 'Paris': 0.5}", 'The cities differ in their outcomes, so their rates differ.'],
          ["{'Oslo': 0, 'Paris': 2}", 'These are counts. The encoding uses the mean outcome, not the number of churners.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A safe default',
      [
        P('For a column with a handful of categories, use `OneHotEncoder(handle_unknown="ignore")`. It never invents an order, and does not crash when a new category appears in production.'),
      ],
      snippet(
        'q6',
        'Write the expression that creates a one-hot encoder that ignores categories it has never seen, instead of raising an error.',
        {
          placeholder: 'OneHotEncoder(...)',
          accept: ['OneHotEncoder(handle_unknown="ignore")', "OneHotEncoder(handle_unknown='ignore')"],
          hint: 'The setting is called `handle_unknown`.',
          near: [[/^OneHotEncoder\(\)$/, 'By default an unseen category raises an error at prediction time, which would crash a live service.']],
          correct: 'Yes. An unseen category is encoded as all zeros, so predictions still work.',
          wrong: 'Not quite. Pass `handle_unknown="ignore"` to `OneHotEncoder`.',
          verify: [{ py: 'from sklearn.preprocessing import OneHotEncoder\nenc = OneHotEncoder(handle_unknown="ignore").fit([["a"], ["b"]])\nprint(enc.transform([["z"]]).toarray().tolist())', expect: '[[0.0, 0.0]]' }],
        },
      ),
    ),
  ],
  summary: [
    'Nominal categories (no order) get one-hot encoding. Ordinal ones use numbers that respect the order.',
    'Numbering nominal categories invents a false order that linear models will believe.',
    'High-cardinality columns need frequency or target encoding, grouping, or embeddings, not thousands of one-hot columns.',
    'Compute target encodings from training data only, to avoid leakage. Use `handle_unknown="ignore"` so new categories do not crash production.',
  ],
  goDeeper: [FEAT, SK],
})
