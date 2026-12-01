import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }
const SK = { label: 'scikit-learn: preprocessing data', url: 'https://scikit-learn.org/stable/modules/preprocessing.html' }

export default lesson({
  id: 'fe-numeric',
  title: 'Scaling and transforming numeric features',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Why features matter',
      [
        P('A model can only learn from what you show it. **Feature engineering** is the craft of turning raw data into inputs that make the pattern easier to see. Good features often help more than a fancier model.'),
        P('Numeric columns need care in two ways: their **scale** (is one column in thousands and another in fractions?) and their **shape** (are they skewed, with a few enormous values?).'),
      ],
      mc(
        'q1',
        'A model has poor accuracy. Which is generally the best investment of time?',
        ['Improve the features that the model sees', 'Better inputs make the pattern easier to learn, and often matter more than the choice of algorithm.'],
        [
          ['Always switch to a more complicated algorithm', 'A complex model on weak features is still limited by those features.'],
          ['Delete half the rows at random', 'Throwing away data rarely helps.'],
          ['Rename the columns', 'Names do not change what the model learns.'],
        ],
      ),
      { goDeeper: [FEAT] },
    ),
    piece(
      'Min-max scaling',
      [
        P('**Min-max scaling** squeezes a feature into the range 0 to 1: `(x − min) ÷ (max − min)`. The smallest value becomes 0, the largest becomes 1, and everything else falls in between in proportion.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'xs = [10, 20, 30]\nlo, hi = min(xs), max(xs)\nprint([(x - lo) / (hi - lo) for x in xs])',
        ['[0.0, 0.5, 1.0]', 'The minimum 10 maps to 0 and the maximum 30 maps to 1. The middle value 20 is halfway, so it becomes 0.5.'],
        [
          ['[0.0, 1.0, 2.0]', 'That subtracts the minimum without dividing by the range. The range here is 20.'],
          ['[10, 20, 30]', 'The values are rescaled, so they change.'],
          ['[0.33, 0.67, 1.0]', 'That divides by the maximum only. Min-max scaling subtracts the minimum first.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Standardising',
      [
        P('**Standardising** (z-scores) centres a feature on 0 with a spread of 1: `(x − mean) ÷ std`. It is less sensitive to a single extreme value than min-max scaling, since the maximum does not control the scale.'),
      ],
      snippet(
        'q3',
        'Write the expression that standardises `x` given the feature\'s `mean` and standard deviation `std`.',
        {
          placeholder: '...',
          accept: ['(x - mean) / std'],
          hint: 'Subtract the mean first, then divide by the spread.',
          near: [[/^x\/std-mean$/, 'Operator order matters. Subtract the mean from x first, in brackets, then divide by the standard deviation.']],
          correct: 'Yes. The result says how many standard deviations `x` is from the average.',
          wrong: 'Not quite. Put `x - mean` in brackets, and divide that by `std`.',
          verify: [{ py: 'x, mean, std = 7, 5, 2\nprint((x - mean) / std)', expect: '1.0' }],
        },
      ),
    ),
    piece(
      'Who needs scaling?',
      [
        TABLE(
          ['Model family', 'Needs scaled features?'],
          ['k-nearest neighbours, SVMs', 'Yes: they use distances'],
          ['Linear and logistic regression, especially regularised', 'Yes: comparable scales make weights and penalties fair'],
          ['Neural networks', 'Yes: it makes training much more stable'],
          ['Decision trees, random forests, boosting', 'No: they only compare each feature to thresholds'],
        ),
      ],
      mc(
        'q4',
        'You train a random forest on features with wildly different scales. Do you need to scale them first?',
        ['No: trees compare each feature with thresholds, so scale does not matter to them', 'Only the order of the values matters to a tree, not their size.'],
        [
          ['Yes: random forests fail without scaling', 'They work perfectly well on unscaled features.'],
          ['Yes: otherwise the trees cannot be built', 'Trees can always be built. Scale affects distance-based models.'],
          ['Only if the dataset has more than 1,000 rows', 'Size has nothing to do with it.'],
        ],
      ),
    ),
    piece(
      'Skewed features and the log transform',
      [
        P('Many real features are **skewed**: most values are small and a few are huge (income, prices, counts, response times). A **logarithm** squeezes the long tail and makes such features far more symmetric, so a linear model or distance can treat the differences sensibly. Use `log1p` (log of 1 + x), which handles zeros safely.'),
      ],
      predict(
        'q5',
        'What does this print?',
        'import math\n\nxs = [1, 10, 100, 1000]\nprint([round(math.log10(x), 1) for x in xs])',
        ['[0.0, 1.0, 2.0, 3.0]', 'Each factor of 10 in the original value adds exactly 1 to the logarithm. A range from 1 to 1,000 becomes a compact range from 0 to 3.'],
        [
          ['[1, 10, 100, 1000]', 'The logarithm changes the values. It compresses them.'],
          ['[0.0, 0.5, 1.0, 1.5]', 'Each factor of 10 adds 1, not 0.5, for a base-10 logarithm.'],
          ['[10, 100, 1000, 10000]', 'That would multiply by 10. A logarithm does the opposite.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A scaling slip',
      [
        P('Rescaling code is short, which makes small mistakes easy. Here min-max scaling forgets to subtract the minimum.'),
      ],
      fixbug(
        'q6',
        'This min-max scaler should map the smallest value to 0 and the largest to 1, but it does not. Find the line, then pick the fix.',
        [
          [0, 'def min_max(xs):'],
          [1, 'lo, hi = min(xs), max(xs)'],
          [1, 'return [x / (hi - lo) for x in xs]'],
        ],
        3,
        'return [(x - lo) / (hi - lo) for x in xs]',
        [
          ['return [(x - hi) / (hi - lo) for x in xs]', 'Subtracting the maximum would put the largest value at 0 and the rest below it, not between 0 and 1.'],
          ['return [x / hi for x in xs]', 'This divides by the maximum only. The smallest value would not become 0.'],
          ['return [(x - lo) for x in xs]', 'This shifts the values but does not divide by the range, so the largest is not 1.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.', 2: 'Finding the minimum and maximum is correct.' },
          correct: 'Min-max scaling needs both steps: subtract the minimum so the smallest becomes 0, then divide by the range so the largest becomes 1.',
          verify: [{ py: 'def min_max(xs):\n    lo, hi = min(xs), max(xs)\n    return [(x - lo) / (hi - lo) for x in xs]\n\nprint(min_max([10, 20, 30]))', expect: '[0.0, 0.5, 1.0]' }],
        },
      ),
    ),
  ],
  summary: [
    'Good features often help more than a fancier model. Numeric features need the right scale and shape.',
    'Min-max scaling maps to 0–1, and standardising gives mean 0 and spread 1. Fit scalers on the training data only.',
    'Distance-based, linear and neural models need scaling. Tree-based models do not.',
    'A log transform tames skewed features with a long tail. `log1p` handles zeros safely.',
  ],
  goDeeper: [FEAT, SK],
})
