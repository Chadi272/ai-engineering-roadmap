import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MIKOLOV = { label: 'Mikolov et al. 2013: Distributed Representations of Words and Phrases (PDF in your folder)', local: '02_Machine_Learning/pdfs/Mikolov_2013_Negative_Sampling.pdf' }

export default lesson({
  id: 'ns-why',
  title: 'Why negative examples matter',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 6,
  pieces: [
    piece(
      'Learning from contrast',
      [
        P('Many modern models learn by **comparing**: which items belong together, and which do not. Embedding models, search systems and recommenders are trained this way. To learn what "similar" means, a model needs examples of both **positive pairs** (things that belong together) and **negative examples** (things that do not).'),
        P('That is the subject of this topic: **negative sampling**, the art of choosing good negatives.'),
        TABLE(
          ['Pair', 'Label'],
          ['("how do I reset my password", "Steps to reset your password")', 'Positive'],
          ['("how do I reset my password", "Our office opening hours")', 'Negative'],
        ),
      ],
      mc(
        'q1',
        'Why does an embedding model need negative examples, and not only matching pairs?',
        ['Without negatives it has nothing to tell it what is different, so it can score everything as similar', 'Positives alone say "these go together". A negative says "these do not", which gives the model a reason to push different things apart.'],
        [
          ['Negatives make the training data larger, and nothing else', 'The point is not size. Negatives give the learning signal for what to separate.'],
          ['Models cannot read positive examples', 'Positives are essential. They are just not enough on their own.'],
          ['Negatives are only used to test the model', 'They are used during training, and shape what the model learns.'],
        ],
      ),
      { goDeeper: [MIKOLOV] },
    ),
    piece(
      'The lazy solution',
      [
        P('Imagine training a model to score whether two items match, using **only** positive pairs. The easiest way to get a perfect score is to say "yes, it matches" for **everything**, and the model would learn nothing useful. This is called **collapse**. Negatives make that trick expensive, because a model that says yes to everything is badly wrong on the negatives.'),
      ],
      mc(
        'q2',
        'A matching model is trained with only positive pairs and always outputs "match". What is the training loss on those pairs?',
        ['Very low, because every positive pair is scored correctly, even though the model is useless', 'Answering "match" to everything is right on all positives. Only negatives would expose the problem.'],
        [
          ['Very high, because the model never changes its answer', 'On positive pairs only, always answering "match" is always correct.'],
          ['Undefined, since there are no negatives', 'The loss can be computed, and is low, which is exactly the problem.'],
          ['Exactly 0.5', 'Nothing about the situation produces 0.5. The model is right every time on those pairs.'],
        ],
      ),
    ),
    piece(
      'Where negatives come from',
      [
        P('Real datasets rarely come with labelled negatives, since nobody writes down every pair that does not match. The usual trick is cheap: **take items that belong to other examples**. In a batch of query–document pairs, each query\'s own document is the positive, and **all the other documents in the batch** are negatives. With a batch of `B` pairs, that is `B − 1` negatives for each query, for free.'),
      ],
      predict(
        'q3',
        'A training batch holds 32 query–document pairs. How many in-batch negatives does each query get? What does this print?',
        'batch_size = 32\nprint(batch_size - 1)',
        ['31', 'Each query\'s own document is its one positive, and the other 31 documents in the batch are negatives.'],
        [
          ['32', 'One of the 32 documents is the query\'s own positive, so it cannot also count as a negative.'],
          ['1', 'That is the number of positives. Every other document in the batch is a negative.'],
          ['0', 'Training batches provide many negatives for free, without any labelling.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Counting negatives',
      [
        P('Bigger batches give more negatives per example, which makes the task harder and the learning signal richer. That is one reason large batches matter for contrastive training.'),
      ],
      snippet(
        'q4',
        'The batch size is `batch_size`. Write the expression for the number of in-batch negatives per example.',
        {
          placeholder: '...',
          accept: ['batch_size - 1'],
          hint: 'Every other item in the batch counts, but not the example\'s own positive.',
          near: [[/^batch_size$/, 'That counts the positive too. Subtract the example\'s own matching item.']],
          correct: 'Yes. With a batch of 256 each example is contrasted with 255 negatives.',
          wrong: 'Not quite. Take the batch size and remove the one positive.',
          verify: [{ py: 'batch_size = 256\nprint(batch_size - 1)', expect: '255' }],
        },
      ),
    ),
    piece(
      'A hidden assumption',
      [
        P('Treating "everything else in the batch" as negative assumes that other items really do **not** match. Usually that is true, but not always. If two documents in the batch are near-duplicates or both answer the question, one is wrongly punished as a **false negative**. You will come back to this when you meet hard negatives.'),
        NOTE('Cleaning duplicates out of the training data reduces this problem.'),
      ],
      mc(
        'q5',
        'In a batch, two different documents both correctly answer the same query. One of them is used as a negative for that query. What is this called?',
        ['A false negative: a good match labelled as not matching', 'The model is told to push apart two things that actually belong together, which confuses learning.'],
        [
          ['A true negative', 'A true negative genuinely does not match. This document does.'],
          ['A false positive', 'A false positive is a non-match wrongly called a match. Here a match is wrongly called a non-match.'],
          ['A collapsed embedding', 'Collapse is when everything is mapped to the same place. This is a labelling error.'],
        ],
      ),
    ),
    piece(
      'The cost of more negatives',
      [
        P('More negatives usually give better embeddings, but each one costs computation and memory, since the model must score it. There is a balance between quality and cost. In the next lessons you will see how clever sampling gets most of the benefit of many negatives from a **few well-chosen** ones.'),
      ],
      mc(
        'q6',
        'Why not just use every item in the dataset as a negative for every example?',
        ['It would be far too slow and memory-hungry, so we sample a manageable number of negatives', 'The cost grows with the number of negatives, so practical systems choose a few, and choose them carefully.'],
        [
          ['Using more negatives always makes training worse', 'More negatives generally help. The issue is cost, not harm.'],
          ['There is only ever one negative per example', 'Many negatives per example are used in practice.'],
          ['Negatives cannot be sampled from the data', 'Sampling from the data is exactly how they are usually obtained.'],
        ],
      ),
    ),
  ],
  summary: [
    'Contrastive learning needs negatives as well as positives, or the model can collapse to "everything matches".',
    'Negatives usually come for free: in a batch of B pairs, every other item is a negative, giving B − 1 per example.',
    'Treating other items as negatives can create false negatives when two items really do match.',
    'More negatives help, but cost computation, so we sample them carefully.',
  ],
  goDeeper: [MIKOLOV, { label: 'CPC / InfoNCE paper (PDF in your folder)', local: '02_Machine_Learning/pdfs/Oord_2018_CPC_InfoNCE.pdf' }],
})
