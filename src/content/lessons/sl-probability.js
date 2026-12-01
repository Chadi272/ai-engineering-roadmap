import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning, chapter 6: probability (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }

export default lesson({
  id: 'sl-probability',
  title: 'Probability and conditional probability',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'What probability measures',
      [
        P('A **probability** is a number from 0 (impossible) to 1 (certain) saying how likely an event is. The probabilities of all the possible outcomes add up to 1, so the probability that something does **not** happen is `1 − p`.'),
        P('Two events are **independent** when one tells you nothing about the other, such as two separate coin flips. The chance that both happen is the **product** of their chances.'),
      ],
      predict(
        'q1',
        'A fair coin is flipped twice. What does this print for the chance of two heads?',
        'p_head = 0.5\nprint(p_head * p_head)',
        ['0.25', 'The flips are independent, so the chance of two heads is 0.5 × 0.5 = 0.25, one in four.'],
        [
          ['1.0', 'That would mean two heads is certain. Each flip is only a 50% chance.'],
          ['0.5', 'That is the chance of one head. Two in a row is less likely.'],
          ['0.0', 'Two heads is possible, so the probability is above zero.'],
        ],
        { py: true },
      ),
      { goDeeper: [MML] },
    ),
    piece(
      'At least one',
      [
        P('"At least one success" is easiest to find through its opposite: **no successes at all**. The chance of at least one is `1 − (chance of none)`.'),
        NOTE('This trick matters for anything that repeats: retries, many users, many documents.'),
      ],
      predict(
        'q2',
        'Each request to a flaky API fails with probability 0.5, independently. You try 3 times. What does this print for the chance that **at least one** attempt succeeds?',
        'p_fail = 0.5\nprint(1 - p_fail ** 3)',
        ['0.875', 'All three attempts failing has probability 0.5³ = 0.125. So at least one succeeds with probability 1 − 0.125 = 0.875.'],
        [
          ['0.125', 'That is the chance that all three fail. The question asks for the opposite.'],
          ['1.5', 'A probability can never exceed 1. Three halves added up is not a probability.'],
          ['0.5', 'That is the chance for a single attempt. Retrying improves the odds.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Conditional probability',
      [
        P('`P(A | B)` means "the probability of A **given that** B happened". It narrows the world to cases where B is true, and asks how often A is true within them. Count only inside that group.'),
        P('Example: of 100 emails, 40 are spam. Of the 40 spam emails, 30 contain the word "free". Of the 60 non-spam emails, 6 contain it.'),
        TABLE(
          ['', 'Contains "free"', 'No "free"'],
          ['Spam (40)', '30', '10'],
          ['Not spam (60)', '6', '54'],
        ),
      ],
      predict(
        'q3',
        'Of all the emails containing "free", what share are spam? What does this print?',
        'spam_with_free = 30\nnot_spam_with_free = 6\nprint(round(spam_with_free / (spam_with_free + not_spam_with_free), 3))',
        ['0.833', 'There are 30 + 6 = 36 emails containing "free", and 30 of them are spam. 30 ÷ 36 is about 0.833.'],
        [
          ['0.75', 'That is 30 out of 40, the share of spam emails that contain "free". The question asks the other way round: given "free", how many are spam.'],
          ['0.3', 'That is 30 out of the 100 emails in total, not out of those containing "free".'],
          ['0.5', 'The numbers are not equal. There are far more spam emails among those containing "free".'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Independent or not?',
      [
        P('Events are **dependent** when one changes the chances of the other. Drawing cards **without putting them back** is the standard example: after you draw one ace, there are fewer aces left.'),
      ],
      mc(
        'q4',
        'A deck has 4 aces in 52 cards. You draw two cards without replacing the first. Are "first card is an ace" and "second card is an ace" independent?',
        ['No: after one ace is gone, the chance that the next card is an ace is lower.', 'The first draw changes what is left in the deck, so the second event depends on it.'],
        [
          ['Yes: each card is random, so nothing is connected.', 'Randomness does not make events independent. Removing a card changes the remaining chances.'],
          ['Yes: both have a probability of 4/52.', 'Only the first card has 4/52. After an ace is removed, it is 3/51.'],
          ['It depends on the colour of the cards.', 'The change comes from removing a card, not from colour.'],
        ],
      ),
    ),
    piece(
      'Multiplying independent chances',
      [
        P('For independent events A and B, `P(A and B) = P(A) × P(B)`.'),
      ],
      snippet(
        'q5',
        'Two independent events have probabilities `pa` and `pb`. Write the expression for the probability that **both** happen.',
        {
          placeholder: 'pa ...',
          accept: ['pa * pb', 'pb * pa'],
          hint: 'For independent events, multiply the two probabilities.',
          near: [[/^pa\+pb$/, 'Adding would give a number that can exceed 1. For "both", multiply the probabilities.']],
          correct: 'Yes. For example, 0.5 × 0.5 = 0.25 for two heads.',
          wrong: 'Not quite. For "both" of two independent events, multiply the probabilities.',
          verify: [{ py: 'pa, pb = 0.5, 0.2\nprint(pa * pb)', expect: '0.1' }],
        },
      ),
    ),
    piece(
      'Expected value',
      [
        P('The **expected value** is the average outcome you would get over very many repetitions: each outcome times its probability, added up. It need not be a value that can actually occur.'),
        CODE('outcomes = [1, 2, 3, 4, 5, 6]   # a fair die\nexpected = sum(o * (1 / 6) for o in outcomes)'),
      ],
      predict(
        'q6',
        'What does this print for the average roll of a fair six-sided die?',
        'print(sum(range(1, 7)) / 6)',
        ['3.5', 'The faces 1 to 6 add up to 21, and 21 ÷ 6 = 3.5. You can never roll 3.5, but it is the long-run average.'],
        [
          ['3', 'The faces are 1 to 6, so the middle is 3.5, not 3.'],
          ['6', '6 is the largest face. The average is lower.'],
          ['21', '21 is the sum of the faces. Divide by 6 to get the average.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'A probability is between 0 and 1. The chance something does not happen is 1 minus the chance it does.',
    'For independent events, multiply the probabilities to get the chance of both.',
    '"At least one" is easiest as 1 minus the chance of none.',
    '`P(A | B)` is found by counting only inside the cases where B is true. Expected value is the long-run average outcome.',
  ],
  goDeeper: [MML, { label: 'MIT OpenCourseWare: probability and statistics', url: 'https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/' }],
})
