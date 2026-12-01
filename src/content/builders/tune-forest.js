// ML boss level (Builder): tune a random forest. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  trees: [
    { id: '10', label: '10 trees', desc: 'Fast, but the average of so few trees is noisy and unstable.' },
    { id: '100', label: '100 trees', desc: 'A good balance of stability and cost.' },
    { id: '500', label: '500 trees', desc: 'Slightly more stable still, but much slower, with diminishing returns.' },
  ],
  depth: [
    { id: '3', label: 'max_depth = 3', desc: 'Shallow trees are quick and stable, but too simple to capture the pattern.' },
    { id: '10', label: 'max_depth = 10', desc: 'Deep enough to capture the pattern without memorising every example.' },
    { id: 'none', label: 'No depth limit', desc: 'Trees grow until every leaf is pure, which memorises noise.' },
  ],
  leaf: [
    { id: '1', label: 'min_samples_leaf = 1', desc: 'A leaf may hold a single example, so tiny groups get their own rules.' },
    { id: '5', label: 'min_samples_leaf = 5', desc: 'Leaves must hold at least 5 examples, smoothing out noise.' },
    { id: '20', label: 'min_samples_leaf = 20', desc: 'Strong smoothing, which makes predictions steady but less detailed.' },
  ],
  features: [
    { id: 'all', label: 'max_features = all features', desc: 'Every split can use every feature, so the trees tend to look alike.' },
    { id: 'sqrt', label: 'max_features = square root of the feature count', desc: 'Each split sees a random subset, so the trees are more different from each other.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let acc = 60
  let speed = 90
  let stab = 40
  const lines = []
  const add = (slot, text, da, ds, dt) => {
    acc += da
    speed += ds
    stab += dt
    lines.push({ slot, text, d: { accuracy: fmt(da), speed: fmt(ds), stability: fmt(dt) } })
  }

  const t = { 10: [8, -2, 6, 'Few trees give a noisy average: results swing from run to run.'], 100: [16, -10, 22, 'A hundred trees average out most of the noise, at a moderate cost.'], 500: [18, -35, 28, 'Five hundred trees are only slightly better than a hundred, but several times slower.'] }[c.trees]
  add('Number of trees', t[3], t[0], t[1], t[2])

  const d = { 3: [0, 4, 10, 'Trees this shallow underfit: they miss most of the pattern, however many you average.'], 10: [14, -4, 6, 'Enough depth to capture the pattern, without memorising noise.'], none: [10, -12, -8, 'Unlimited trees memorise noise. Averaging helps, but each tree is slow and over-detailed.'] }[c.depth]
  add('Depth', d[3], d[0], d[1], d[2])

  const l = { 1: [-2, 0, -6, 'Leaves of a single example chase noise, which makes predictions less steady.'], 5: [4, 0, 8, 'Requiring 5 examples per leaf smooths out noise.'], 20: [1, 2, 12, 'Large leaves make predictions very steady, though they lose a little detail.'] }[c.leaf]
  add('Leaf size', l[3], l[0], l[1], l[2])

  const f = { all: [-3, -4, -6, 'With every feature available at every split, the trees all pick the same strong features, so their errors are correlated and averaging helps less.'], sqrt: [3, 6, 6, 'A random subset of features at each split makes the trees different, so averaging works better, and each split is cheaper.'] }[c.features]
  add('Features per split', f[3], f[0], f[1], f[2])

  return {
    scores: { accuracy: Math.round(CLAMP(acc)), speed: Math.round(CLAMP(speed)), stability: Math.round(CLAMP(stab)) },
    lines,
  }
}

export default {
  id: 'tune-forest',
  title: 'Build: tune a random forest',
  module: 'ml',
  minutes: 7,
  brief:
    'You have a random forest that predicts customer churn. Its settings were left at risky values, so it is either too simple, too slow or too unstable. Choose the settings so it is accurate on new data, quick enough to retrain every night, and steady from one run to the next.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on trees, forests and the bias-variance trade-off.',
  baseNote: 'Every score starts from a base (accuracy 60, speed 90, stability 40), and each setting adds or removes points.',
  metrics: [
    { id: 'accuracy', label: 'Accuracy on new data', goal: 92, short: 'Accuracy' },
    { id: 'speed', label: 'Training speed', goal: 65, short: 'Speed' },
    { id: 'stability', label: 'Stability between runs', goal: 75, short: 'Stability' },
  ],
  defaults: { trees: '10', depth: 'none', leaf: '1', features: 'all' },
  slots: [
    { id: 'trees', label: 'Number of trees', options: OPTIONS.trees },
    { id: 'depth', label: 'Tree depth', options: OPTIONS.depth },
    { id: 'leaf', label: 'Minimum leaf size', options: OPTIONS.leaf },
    { id: 'features', label: 'Features per split', options: OPTIONS.features },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    accuracy: 'Accuracy is below the goal. Is the model too simple (underfitting) or memorising noise (overfitting)? Look at depth and leaf size first.',
    speed: 'Training speed is below the goal. Which settings add the most work for the smallest gain?',
    stability: 'Stability is below the goal. What reduces the variance of the average, and what makes the trees too similar or too noisy?',
  },
  reflections: [
    {
      when: (c) => c.trees === '100',
      prompt: 'Going from 100 to 500 trees barely changes the result but costs a lot of time. Why?',
      options: [
        { id: 'a', text: 'The average of many trees stabilises quickly, so extra trees give diminishing returns while the cost keeps growing.' },
        { id: 'b', text: 'More trees make each tree less accurate.' },
        { id: 'c', text: 'Random forests cannot use more than 100 trees.' },
        { id: 'd', text: 'More trees always cause overfitting.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Averaging reduces variance fast at first, then levels off. Training time grows in step with the number of trees, so beyond a point you pay a lot for a tiny gain.',
        wrong: {
          b: 'Each tree is unchanged. The forest simply averages more of them.',
          c: 'There is no such cap. Beyond a few hundred, more trees rarely help.',
          d: 'Adding trees to a forest does not cause overfitting. It lowers variance, with diminishing returns.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why does letting each split see only a random subset of the features make the forest better?',
      options: [
        { id: 'a', text: 'The trees become more different from one another, so averaging them cancels more of their individual errors.' },
        { id: 'b', text: 'It makes each tree perfect.' },
        { id: 'c', text: 'It removes the need for training data.' },
        { id: 'd', text: 'It gives every feature the same importance.' },
      ],
      answer: 'a',
      explain: {
        correct: 'If every split could use the strongest feature, all the trees would start alike. Restricting the choice forces variety, and the average of varied trees is more stable than the average of near-copies.',
        wrong: {
          b: 'Individual trees become slightly weaker. The benefit is in the diversity of the ensemble.',
          c: 'The forest is still trained on data.',
          d: 'Feature importances still differ. The restriction only affects which features a split may consider.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'scikit-learn: random forests', url: 'https://scikit-learn.org/stable/modules/ensemble.html#random-forests' },
    { label: 'The Elements of Statistical Learning, chapter 15 (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' },
  ],
}
