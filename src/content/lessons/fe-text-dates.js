import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }
const SK = { label: 'scikit-learn: text feature extraction', url: 'https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction' }

export default lesson({
  id: 'fe-text-dates',
  title: 'Features from text and dates',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 7,
  pieces: [
    piece(
      'A date is more than a number',
      [
        P('A raw timestamp such as `2026-12-02` is hard for a model to use. But it contains useful pieces: the **year**, **month**, **day of the week**, whether it is a **weekend** or a **holiday**, and **how long ago** something happened. Pulling these out turns one opaque value into several informative ones.'),
        CODE('from datetime import date\n\nd = date(2026, 12, 2)\nd.year, d.month, d.weekday()   # Monday is 0'),
      ],
      predict(
        'q1',
        'What does this print? (Days of the week are numbered from Monday = 0.)',
        'from datetime import date\n\nd = date(2026, 12, 2)\nprint(d.year, d.month, d.weekday())',
        ['2026 12 2', 'The year is 2026 and the month is 12. 2 December 2026 is a Wednesday, which is day 2 when Monday is 0.'],
        [
          ['2026 12 3', 'Wednesday is day 2 when counting from Monday as 0. Thursday would be 3.'],
          ['2026 2 12', 'The month comes before the day: this date is in month 12.'],
          ['12 2 2026', 'The order of the printed values is year, month, then weekday.'],
        ],
        { py: true },
      ),
      { goDeeper: [FEAT] },
    ),
    piece(
      'Time since an event',
      [
        P('Often the most useful date feature is a **duration**: days since the last purchase, account age, time until a deadline. Subtract two dates and read the number of days. For churn prediction, "days since last login" is usually far more telling than the login date itself.'),
      ],
      predict(
        'q2',
        'What does this print for the number of days since the customer\'s last purchase?',
        'from datetime import date\n\nlast_purchase = date(2026, 11, 20)\ntoday = date(2026, 12, 2)\nprint((today - last_purchase).days)',
        ['12', 'From 20 November to 2 December is 10 days to reach 30 November plus 2 more, giving 12 days. November has 30 days, so 20 to 30 is 10, then 1 to 2 December adds 2.'],
        [
          ['42', 'That would be about a month and 12 days. The two dates are only 12 days apart.'],
          ['2', 'That is only the day of the month today. The difference includes the days in November.'],
          ['1', 'The dates are in different months, so the difference is larger.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Cyclical features',
      [
        P('Months, hours and weekdays go round in a **circle**: December (12) is right next to January (1), yet as numbers they are as far apart as possible. A linear model would treat them as distant. Encoding the value as a **sine and cosine** pair places it on a circle, so that neighbours stay close.'),
        CODE('angle = 2 * math.pi * month / 12\nfeatures = (math.sin(angle), math.cos(angle))'),
      ],
      mc(
        'q3',
        'Why encode "hour of the day" as a sine and cosine, instead of the numbers 0 to 23?',
        ['Because 23:00 and 00:00 are one hour apart, but the numbers 23 and 0 look far apart to a model', 'Sine and cosine put the hours on a circle, so neighbouring times across midnight remain close.'],
        [
          ['It makes the data use less memory', 'It adds a column. It is about meaning, not memory.'],
          ['Models cannot read integers', 'Models read integers fine. The issue is the wrap-around at midnight.'],
          ['Because hours are measured in decimals', 'Hours are whole numbers. The circular structure is the reason.'],
        ],
      ),
    ),
    piece(
      'Text as counts',
      [
        P('Models need numbers, so text must be turned into numbers too. The simplest approach is a **bag of words**: ignore the order, and count how often each word appears. Each distinct word becomes a feature.'),
      ],
      predict(
        'q4',
        'What does this print for the word counts of a sentence?',
        'from collections import Counter\n\ntext = "the cat saw the dog"\ncounts = Counter(text.split())\nprint(sorted(counts.items()))',
        ["[('cat', 1), ('dog', 1), ('saw', 1), ('the', 2)]", 'Splitting the sentence gives five words, with "the" appearing twice. Sorted alphabetically, the counts are cat 1, dog 1, saw 1 and the 2.'],
        [
          ["[('the', 2), ('cat', 1), ('saw', 1), ('dog', 1)]", '`sorted` puts the words in alphabetical order, not by frequency.'],
          ["[('the', 1), ('cat', 1), ('saw', 1), ('dog', 1)]", 'The word "the" appears twice, so its count is 2.'],
          ['{"the": 2}', 'Every word is counted, not only the repeated one.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'TF-IDF: counts that know which words matter',
      [
        P('Raw counts overweight words that appear **everywhere** ("the", "is"). **TF-IDF** multiplies a word\'s count in a document (term frequency) by a factor that is **larger for rarer words** across the whole collection (inverse document frequency). Words that distinguish a document score high, and common filler scores low. scikit-learn\'s `TfidfVectorizer` does it in one step.'),
        TABLE(
          ['Word', 'Appears in', 'TF-IDF weight'],
          ['"the"', 'almost every document', 'Low'],
          ['"refund"', 'only a few documents', 'High where it appears'],
        ),
      ],
      mc(
        'q5',
        'Why does TF-IDF often work better than plain word counts for finding what a document is about?',
        ['It down-weights words common to every document, and boosts rare, distinctive words', 'A word like "the" tells you nothing about the topic. A rare term such as "refund" does.'],
        [
          ['It counts every word equally', 'That is what raw counts do. TF-IDF adjusts the weights.'],
          ['It removes all the numbers from the text', 'It changes how words are weighted, not whether numbers are removed.'],
          ['It translates text into English', 'It does no translation.'],
        ],
      ),
    ),
    piece(
      'Fixing a text-feature bug',
      [
        P('When you build text features, the **vocabulary** must come from the training data only, and the **same** vectoriser must transform new text. Fitting a new vectoriser on the test text would create different columns.'),
      ],
      fixbug(
        'q6',
        'The test text gets a vectoriser fitted on itself, so its columns do not match the training columns. Find the line, then pick the fix.',
        [
          [0, 'vec = TfidfVectorizer()'],
          [0, 'X_train_v = vec.fit_transform(texts_train)'],
          [0, 'X_test_v = vec.fit_transform(texts_test)'],
        ],
        3,
        'X_test_v = vec.transform(texts_test)',
        [
          ['X_test_v = TfidfVectorizer().fit_transform(texts_test)', 'A brand-new vectoriser learns a different vocabulary, so the columns would not line up with training.'],
          ['X_test_v = vec.fit(texts_test)', '`fit` returns the vectoriser itself, not the transformed text.'],
          ['X_test_v = texts_test', 'This leaves the text as text, which the model cannot use.'],
        ],
        {
          lineWhy: { 1: 'Creating the vectoriser is fine.', 2: 'Fitting on the training text is exactly right.' },
          correct: 'Learn the vocabulary from training text only, then apply it to the test text with `transform`. Then each column means the same word in both.',
        },
      ),
    ),
  ],
  summary: [
    'Break dates into year, month, weekday and weekend, and compute durations such as days since the last event.',
    'Cyclical values such as months and hours are best encoded with sine and cosine, so that December sits next to January.',
    'A bag of words counts word occurrences. TF-IDF down-weights common words and boosts distinctive ones.',
    'Learn the vocabulary from training text only, and reuse the same vectoriser on new text.',
  ],
  goDeeper: [FEAT, SK],
})
