import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ROBINSON = { label: 'Robinson et al. 2020: Contrastive Learning with Hard Negative Samples (PDF in your folder)', local: '02_Machine_Learning/pdfs/Robinson_2020_Hard_Negative_Samples.pdf' }

export default lesson({
  id: 'ns-hard-negatives',
  title: 'Hard negatives',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 7,
  pieces: [
    piece(
      'Easy and hard negatives',
      [
        P('Not all negatives teach equally. An **easy negative** is obviously different from the anchor: a question about passwords paired with a document about office hours. The model separates them with little effort, so there is almost nothing to learn. A **hard negative** is **similar but still wrong**: a question about resetting a password paired with a document about changing a password. Telling these apart forces the model to learn fine distinctions.'),
        TABLE(
          ['Anchor: "How do I reset my password?"', 'Type'],
          ['"Our office opening hours"', 'Easy negative'],
          ['"How to change your email address"', 'Harder negative'],
          ['"How to change a password you already know"', 'Hard negative'],
        ),
      ],
      mc(
        'q1',
        'Why are hard negatives more useful for training than easy ones?',
        ['They are close to the anchor, so separating them forces the model to learn finer distinctions', 'Easy negatives are already far away, so they give almost no gradient. Hard ones carry the learning signal.'],
        [
          ['Hard negatives are easier to compute', 'They are not cheaper. They are more informative.'],
          ['Easy negatives are always wrong', 'They are correctly negative. They are simply not informative once the model is past the basics.'],
          ['Hard negatives make the model forget', 'Used well, they sharpen the model.'],
        ],
      ),
      { goDeeper: [ROBINSON] },
    ),
    piece(
      'The challenge without labels',
      [
        P('In **supervised** learning you know the true classes, so you can pick negatives from other classes. In **unsupervised** contrastive learning, there are no labels, so you cannot know whether a similar-looking item is truly a different thing. The paper tackles exactly that: choosing hard negatives **without labels**, while staying unsupervised.'),
        P('Its idea is to sample negatives with **more probability for those that are currently close to the anchor** in the embedding space, using the model\'s own similarity scores as a guide.'),
      ],
      mc(
        'q2',
        'What is the main difficulty in finding hard negatives for unsupervised contrastive learning?',
        ['Without labels, you cannot be sure which similar-looking items are really different from the anchor', 'An item that looks similar might be a true match, so picking it as a negative can be a mistake.'],
        [
          ['There are too few negatives available', 'Negatives are plentiful. Choosing informative ones is the issue.'],
          ['Negatives cannot be stored in memory', 'Storage is not the main obstacle.'],
          ['Hard negatives are always too easy to find', 'The opposite: they are hard to identify reliably without labels.'],
        ],
      ),
    ),
    piece(
      'Tilting the sampling toward similar items',
      [
        P('The paper defines a **tilted** distribution: the probability of drawing a negative is proportional to `exp(β × similarity)`, where `β` controls how strongly to favour similar items. With `β = 0` every negative is equally likely, which is ordinary uniform sampling. As `β` grows, the sampler concentrates on the negatives most similar to the anchor.'),
        P('The paper shows how to apply this as a re-weighting (importance sampling) of the usual negatives, at **no extra computational cost**.'),
      ],
      predict(
        'q3',
        'Three candidate negatives have similarities of 0.9, 0.5 and 0.1 to the anchor. What does this print for their sampling probabilities with β = 0 and with β = 2?',
        'import math\n\nsims = [0.9, 0.5, 0.1]\nfor beta in (0, 2):\n    w = [math.exp(beta * s) for s in sims]\n    print([round(x / sum(w), 3) for x in w])',
        ['[0.333, 0.333, 0.333] then [0.606, 0.272, 0.122]', 'With β = 0 all three are equally likely. With β = 2 the sampler favours the most similar candidate, which gets about 60.6% of the draws, against 12.2% for the least similar.'],
        [
          ['[0.9, 0.5, 0.1] then [0.9, 0.5, 0.1]', 'These are the similarities, not probabilities. Probabilities add up to 1.'],
          ['[0.122, 0.272, 0.606] then [0.333, 0.333, 0.333]', 'The values and the β settings are reversed. β = 0 is the uniform case.'],
          ['[0.5, 0.3, 0.2] then [0.5, 0.3, 0.2]', 'The probabilities differ between β = 0 and β = 2, since β changes how strongly similarity matters.'],
        ],
        { py: true, expect: '[0.333, 0.333, 0.333]\n[0.606, 0.272, 0.122]' },
      ),
    ),
    piece(
      'Writing the weight',
      [
        P('The unnormalised weight of a candidate is the exponential of β times its similarity.'),
      ],
      snippet(
        'q4',
        'The similarity of a candidate negative is `sim`, and the strength is `beta`. Write the expression for its sampling weight (assume `math` is imported).',
        {
          placeholder: 'math. ...',
          accept: ['math.exp(beta * sim)', 'math.exp(sim * beta)'],
          hint: 'Take the exponential of beta times the similarity.',
          near: [[/^beta\*sim$/, 'Without the exponential, a negative similarity would give a negative weight. The weight is `exp(beta * sim)`.']],
          correct: 'Yes. A larger beta makes the weights differ more, so similar negatives are strongly favoured.',
          wrong: 'Not quite. Use `math.exp` of beta multiplied by sim.',
          verify: [{ py: 'import math\nbeta, sim = 2, 0.5\nprint(round(math.exp(beta * sim), 3))', expect: '2.718' }],
        },
      ),
    ),
    piece(
      'The false-negative risk',
      [
        P('The better hard negatives look like the anchor, the more likely it is that a "hard negative" is **actually a match**. Push too far and you start telling the model to separate things that belong together, which damages the embeddings. The paper\'s method also tries to reduce the effect of such false negatives. In practice, the strength `β` is a trade-off, tuned on validation data.'),
        TABLE(
          ['β too low', 'β too high'],
          ['Negatives are mostly easy, so little is learned', 'Many "negatives" are really positives, which confuses the model'],
        ),
      ],
      mc(
        'q5',
        'You set the hard-negative strength very high and the quality of your embeddings drops. What is the most likely reason?',
        ['Many of the "hard negatives" are actually true matches, so the model is pushed to separate things that belong together', 'The more similar a negative is, the more likely it is a false negative.'],
        [
          ['The batch became too small', 'The batch size is unrelated to the strength of the tilt.'],
          ['The model ran out of memory', 'A drop in quality is the symptom, not memory.'],
          ['Hard negatives are always harmful', 'They usually help. The problem is an extreme setting.'],
        ],
      ),
    ),
    piece(
      'Hard negatives in practice',
      [
        P('In real retrieval systems, hard negatives are often **mined** rather than sampled: take the top results returned by a simple search (such as keyword search) or by an earlier version of the model, and **remove the true answers**. The remaining top results are similar to the query but wrong, so they make excellent hard negatives. The risk of false negatives remains, so a human or a stronger model sometimes checks them.'),
        NOTE('The same idea, practised on your own documents, is one of the most effective ways to improve a retrieval model.'),
      ],
      mc(
        'q6',
        'You train a document retriever. For each query, you take the top 10 results from a keyword search and remove the correct document. How do you use the rest?',
        ['As hard negatives: they look relevant to the query, but are not the answer', 'They resemble the query closely, which makes them demanding examples that sharpen the model.'],
        [
          ['As positives, because the keyword search found them', 'They are not the labelled answer, and treating them as positives would teach the model wrong matches.'],
          ['Throw them away because they are wrong', 'Their wrongness is what makes them useful as negatives.'],
          ['Use them only at test time', 'They are valuable during training.'],
        ],
      ),
    ),
  ],
  summary: [
    'Easy negatives are obviously different and teach little. Hard negatives are similar but wrong, and carry the learning signal.',
    'Without labels, hard negatives are hard to identify. The paper samples negatives with probability proportional to exp(β × similarity), at no extra cost.',
    'β = 0 is uniform sampling, and larger β focuses on the most similar negatives.',
    'Too hard means false negatives that damage the model. In practice, hard negatives are often mined from a first-pass search and checked.',
  ],
  goDeeper: [ROBINSON],
})
