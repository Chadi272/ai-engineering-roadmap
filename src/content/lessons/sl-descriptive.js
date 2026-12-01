import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }
const STATS = { label: 'Python docs: the statistics module', url: 'https://docs.python.org/3/library/statistics.html' }

export default lesson({
  id: 'sl-descriptive',
  title: 'Describing data: mean, variance and distributions',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'Mean and median',
      [
        P('The **mean** is the sum divided by the count. The **median** is the middle value once the data is sorted. Both describe the "centre" of the data, but they react differently to extreme values.'),
        CODE('import statistics as st\ndata = [2, 3, 3, 4, 18]\nprint(st.mean(data), st.median(data))'),
      ],
      predict(
        'q1',
        'What does this print?',
        'import statistics as st\n\ndata = [2, 3, 3, 4, 18]\nprint(st.mean(data), st.median(data))',
        ['6 3', 'The sum is 30 over 5 values, so the mean is 6. The sorted middle value is 3. The single large value, 18, pulls the mean up but barely moves the median.'],
        [
          ['3 6', 'The values are swapped. The mean is the larger one here because of the 18.'],
          ['6 4', 'The middle of [2, 3, 3, 4, 18] is the third value, which is 3.'],
          ['5 3', 'The sum is 30, so the mean is 30 ÷ 5 = 6.'],
        ],
        { py: true },
      ),
      { goDeeper: [STATS, MML] },
    ),
    piece(
      'Outliers',
      [
        P('An **outlier** is a value far from the rest. The mean is sensitive to outliers, because every value feeds into the sum. The median depends only on the middle, so it is **robust**.'),
        NOTE('Salaries, house prices and response times are classic cases where a few huge values distort the mean.'),
      ],
      mc(
        'q2',
        'Ten people in a pub earn about 30,000 a year. A billionaire walks in. Which number still describes a typical person there?',
        ['The median', 'It depends on the middle value, so one extreme earner barely moves it. The mean would jump to many millions.'],
        [
          ['The mean', 'The billionaire\'s income would drag the mean far above what anyone else earns.'],
          ['The maximum', 'The maximum would simply be the billionaire\'s income.'],
          ['The sum', 'The sum grows with the extra person and says nothing about a typical one.'],
        ],
      ),
    ),
    piece(
      'Spread: variance and standard deviation',
      [
        P('Two datasets can share the same mean and still look very different, depending on how **spread out** they are. The **variance** is the average squared distance from the mean. The **standard deviation** is its square root, which brings the units back to those of the data.'),
        TABLE(
          ['Measure', 'In words'],
          ['Mean', 'The centre'],
          ['Variance', 'The average of (value − mean)²'],
          ['Standard deviation', 'The square root of the variance: a typical distance from the mean'],
        ),
      ],
      predict(
        'q3',
        'What does this print? (`pvariance` and `pstdev` treat the list as the whole population.)',
        'import statistics as st\n\ndata = [2, 4, 4, 4, 5, 5, 7, 9]\nprint(st.pvariance(data), st.pstdev(data))',
        ['4 2.0', 'The mean is 5. The squared distances are 9, 1, 1, 1, 0, 0, 4 and 16, which add up to 32. Divided by 8 values, that is a variance of 4, and its square root is 2.'],
        [
          ['5 2.0', '5 is the mean of the data, not its variance.'],
          ['2 4', 'The two are swapped. The standard deviation is the square root of the variance, so it is the smaller number here.'],
          ['32 5.66', '32 is the total of the squared distances. The variance divides it by the number of values.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing the mean yourself',
      [
        P('The standard library handles this for you, but the definition is short enough to write in one line: the sum divided by the count.'),
      ],
      snippet(
        'q4',
        'Write the expression for the mean of the list `xs`, using `sum` and `len`.',
        {
          placeholder: 'sum(...) ...',
          accept: ['sum(xs) / len(xs)', 'sum(xs)/len(xs)'],
          hint: 'The mean is the total divided by how many values there are.',
          near: [[/^sum\(xs\)\/\(?len\(xs\)\)?\s*$/, ''], [/^sum\(xs\)\*len/, 'The mean divides by the count. Multiplying would make the result far too large.']].slice(1),
          correct: 'Yes. For a non-empty list that is exactly the mean.',
          wrong: 'Not quite. Divide the total, `sum(xs)`, by the number of values, `len(xs)`.',
          verify: [{ py: 'xs = [2, 3, 3, 4, 18]\nprint(sum(xs) / len(xs))', expect: '6.0' }],
        },
      ),
    ),
    piece(
      'Distributions',
      [
        P('A **distribution** describes how often each value occurs. Many natural measurements follow the **normal** (bell-shaped) distribution: most values sit near the mean, and few lie far away. For a normal distribution, about **68%** of values fall within one standard deviation of the mean and about **95%** within two.'),
        NOTE('Not everything is normal. Word frequencies and incomes are heavily skewed, with a long tail of rare large values.'),
      ],
      mc(
        'q5',
        'Adult heights are roughly normal with a mean of 170 cm and a standard deviation of 10 cm. About what share of adults are between 160 cm and 180 cm?',
        ['About 68%', '160 to 180 cm is one standard deviation either side of the mean, which covers about 68% of a normal distribution.'],
        [
          ['About 50%', 'Half of the values lie below the mean, not within one standard deviation of it.'],
          ['About 95%', 'That share lies within two standard deviations, which would be 150 to 190 cm.'],
          ['About 10%', 'The standard deviation of 10 cm is a distance, not a percentage.'],
        ],
      ),
    ),
    piece(
      'Latency: why averages mislead',
      [
        P('Response times from a server or a language model usually are **not** normal. Most requests are quick, and a few are very slow, a long tail. Reporting only the mean hides what unlucky users experience, which is why teams quote **percentiles** such as p95 and p99.'),
      ],
      mc(
        'q6',
        'A chatbot\'s response times are mostly around 1 second, with a few at 30 seconds. Which summary tells you best what a slow request feels like?',
        ['The 99th percentile (p99)', 'It shows how slow the slowest 1% of requests are, which is the tail that the mean hides.'],
        [
          ['The mean alone', 'A few 30-second requests barely change the mean, so it can look fine while some users wait very long.'],
          ['The minimum', 'The fastest request says nothing about the slow ones.'],
          ['The number of requests', 'A count says nothing about how long each one took.'],
        ],
      ),
    ),
  ],
  summary: [
    'The mean is the sum over the count. The median is the middle value and is robust to outliers.',
    'Variance is the average squared distance from the mean, and the standard deviation is its square root.',
    'In a normal distribution, about 68% of values lie within one standard deviation of the mean, and 95% within two.',
    'For skewed data such as latencies, use the median and percentiles rather than the mean alone.',
  ],
  goDeeper: [MML, STATS, { label: 'Think Bayes 2e (online book)', url: 'https://greenteapress.com/wp/think-bayes/' }],
})
