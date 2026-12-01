import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 7: bias, variance and model assessment (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'reg-bias-variance',
  title: 'Bias and variance',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'Underfitting and overfitting',
      [
        P('A model can fail in two opposite ways. An **underfit** model is too simple to capture the pattern: it does badly even on its **training** data. An **overfit** model is so flexible that it memorises noise in the training data: it does well there, but badly on **new** data.'),
        TABLE(
          ['', 'Training error', 'Error on new data'],
          ['Underfit', 'high', 'high'],
          ['About right', 'low', 'low'],
          ['Overfit', 'very low', 'high'],
        ),
      ],
      mc(
        'q1',
        'A model has a very low error on its training data but a high error on new data. What is happening?',
        ['It is overfitting: it memorised the training examples, including their noise.', 'A big gap between training and new-data error is the classic sign of overfitting.'],
        [
          ['It is underfitting: it is too simple.', 'An underfit model would be poor on the training data as well.'],
          ['It is perfect, because the training error is low.', 'Performance on new data is what matters, and that is poor.'],
          ['The test data is broken.', 'The pattern fits overfitting far better than a broken test set.'],
        ],
      ),
      { goDeeper: [ESL] },
    ),
    piece(
      'Two kinds of error',
      [
        P('Statisticians split a model\'s error into two sources. **Bias** is error from assumptions that are too simple, so the model is wrong in a consistent way. **Variance** is error from being too sensitive to the particular training sample, so the model would change a lot if you trained it on different data.'),
        FLOW(['Too simple', 'high bias, low variance → underfits'], ['Just right', 'balanced'], ['Too flexible', 'low bias, high variance → overfits']),
      ],
      mc(
        'q2',
        'A straight line is used to fit data that clearly follows a curve. Which problem does this model have?',
        ['High bias: the line is too simple to follow the curve, however much data you give it.', 'The model\'s assumption (a straight line) is wrong for this data, so more data does not fix it.'],
        [
          ['High variance: it changes wildly with each sample.', 'A straight line barely changes between samples. Its problem is being too rigid.'],
          ['No problem, because lines are always right.', 'A line cannot represent a curve, so it systematically misses.'],
          ['Too many features.', 'A line with one feature has very few. The issue is its rigidity.'],
        ],
      ),
    ),
    piece(
      'Choosing complexity with validation',
      [
        P('As a model becomes more flexible (a higher-degree polynomial, a deeper tree), the **training error** keeps falling. The **validation error** falls at first, then **rises** as the model starts to overfit. The best complexity is where validation error is lowest.'),
      ],
      predict(
        'q3',
        'The validation error of polynomial models of three different degrees is below. What does this print?',
        'val_error = {1: 9.0, 3: 4.0, 9: 12.0}\nprint(min(val_error, key=val_error.get))',
        ['3', 'The lowest validation error is 4.0, which belongs to degree 3. Degree 1 is too simple and degree 9 overfits.'],
        [
          ['1', 'Degree 1 has a validation error of 9.0, which is higher than degree 3.'],
          ['9', 'Degree 9 has the highest error here, 12.0. It overfits.'],
          ['4.0', '4.0 is the lowest error. The question prints the degree that achieved it.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Picking on the wrong data',
      [
        P('It is tempting to pick the model with the lowest **training** error. But training error always favours the most flexible model, since it can bend to fit the noise. The choice must be made on **validation** data.'),
      ],
      fixbug(
        'q4',
        'This code picks the polynomial degree with the lowest training error, which will always choose the most complex model. Find the line, then pick the fix.',
        [
          [0, 'train_error = {1: 9.5, 3: 2.0, 9: 0.1}'],
          [0, 'val_error = {1: 9.0, 3: 4.0, 9: 12.0}'],
          [0, 'best = min(train_error, key=train_error.get)'],
        ],
        3,
        'best = min(val_error, key=val_error.get)',
        [
          ['best = max(train_error, key=train_error.get)', 'That picks the **worst** training fit, which makes no sense.'],
          ['best = max(val_error, key=val_error.get)', 'That picks the model with the highest validation error, the worst one.'],
          ['best = 9', 'This hard-codes the most complex model, the one that overfits.'],
        ],
        {
          lineWhy: { 1: 'Recording the training errors is fine.', 2: 'Recording the validation errors is fine. These are the numbers to choose with.' },
          correct: 'Training error keeps shrinking as complexity grows, so it cannot tell you when to stop. The validation error shows how the model does on data it has not seen.',
          verify: [{ py: 'val_error = {1: 9.0, 3: 4.0, 9: 12.0}\nbest = min(val_error, key=val_error.get)\nprint(best)', expect: '3' }],
        },
      ),
    ),
    piece(
      'More data, or a different model?',
      [
        P('What helps depends on the diagnosis. **High variance** (overfitting) usually improves with **more data**, a **simpler** model or **regularisation**. **High bias** (underfitting) will not be fixed by more data of the same kind. It needs a **more flexible** model or better features.'),
        TABLE(
          ['Diagnosis', 'Things to try'],
          ['High bias (underfit)', 'More flexible model, better features, less regularisation'],
          ['High variance (overfit)', 'More data, simpler model, regularisation, fewer features'],
        ),
      ],
      mc(
        'q5',
        'Your model scores poorly on both training and validation data. Which change is most likely to help?',
        ['A more flexible model, or better features', 'Poor training performance means the model is too simple to capture the pattern, which is high bias.'],
        [
          ['Collect ten times more data and keep the model the same', 'A model that cannot fit the pattern will not improve with more of the same data.'],
          ['Add stronger regularisation', 'Regularisation makes the model simpler still, which worsens an underfit.'],
          ['Stop looking at the validation score', 'Hiding a poor score does not improve the model.'],
        ],
      ),
    ),
    piece(
      'A trade-off, not a switch',
      [
        P('Bias and variance usually trade off: lowering one tends to raise the other. The goal is the **sweet spot** with the lowest total error on new data. Techniques you will meet next, regularisation, ensembles and cross-validation, are all tools for managing this trade-off.'),
        NOTE('In very large neural networks, the picture is more nuanced, but the habit of comparing training and validation error remains the most useful first diagnostic.'),
      ],
      mc(
        'q6',
        'Training error is 2% and validation error is 15%. What should you do first?',
        ['Reduce overfitting: try regularisation, a simpler model, fewer features or more data', 'The large gap says the model has learned details that do not generalise, so it needs to be constrained or given more varied examples.'],
        [
          ['Make the model more complex', 'It is already too flexible. More complexity would widen the gap.'],
          ['Ignore the training error', 'The gap between the two numbers is the key evidence.'],
          ['Celebrate the 2%', 'The validation score is what predicts real-world performance.'],
        ],
      ),
    ),
  ],
  summary: [
    'Underfit models are poor even on training data. Overfit models are great on training data and poor on new data.',
    'Bias is error from too-simple assumptions. Variance is error from sensitivity to the training sample.',
    'Pick model complexity by validation error, not training error, which always favours the most flexible model.',
    'High bias needs a more flexible model or better features. High variance needs more data, simplicity or regularisation.',
  ],
  goDeeper: [ESL],
})
