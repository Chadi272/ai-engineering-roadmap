import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning, chapters 5 and 7: vector calculus and optimization (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }

export default lesson({
  id: 'sl-gradients',
  title: 'Derivatives and gradients',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'The derivative is a slope',
      [
        P('The **derivative** of a function at a point tells you how fast the output changes when you nudge the input: the **slope** of the curve there. A positive slope means the output rises as the input rises, and a negative slope means it falls. At a smooth minimum or maximum, the slope is zero.'),
      ],
      mc(
        'q1',
        'At some point, the derivative of a loss function is a large positive number. What does that tell you?',
        ['The loss is rising steeply as the input increases there.', 'A positive derivative means the output goes up as the input goes up, and a large value means it goes up quickly.'],
        [
          ['The loss is at its minimum.', 'At a minimum the slope is about zero, not large.'],
          ['The loss is constant.', 'A constant function has a derivative of zero.'],
          ['The input must be negative.', 'The sign of the slope says nothing about the sign of the input.'],
        ],
      ),
      { goDeeper: [MML] },
    ),
    piece(
      'Measuring a slope numerically',
      [
        P('You can estimate a derivative without any calculus by nudging the input by a tiny amount `h` and seeing how much the output changes: `(f(x + h) − f(x)) / h`. For `f(x) = x²` at `x = 3`, the true slope is 6.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'f = lambda x: x * x\nh = 0.001\nprint(round((f(3 + h) - f(3)) / h, 3))',
        ['6.001', 'f(3.001) is about 9.006001 and f(3) is 9, so the change is 0.006001. Dividing by 0.001 gives 6.001, very close to the true slope of 6.'],
        [
          ['9.0', '9 is the value of f(3), not its slope.'],
          ['0.006', 'That is the change in output before dividing by the step size.'],
          ['3.0', 'The slope of x² at 3 is 6, twice the input.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The gradient',
      [
        P('A model\'s loss depends on **many** numbers (its weights) at once. The **gradient** collects the slope with respect to each of them into one vector. It points in the direction in which the loss **rises fastest**, so stepping the **opposite** way lowers the loss.'),
        TABLE(
          ['Function', 'Derivative'],
          ['`x²`', '`2x`'],
          ['`3x`', '`3`'],
          ['a constant', '`0`'],
        ),
      ],
      mc(
        'q3',
        'To make a model\'s loss smaller, in which direction should you change its weights?',
        ['Opposite to the gradient, because the gradient points toward increasing loss.', 'The gradient shows the steepest uphill direction. Going the other way goes downhill, which reduces the loss.'],
        [
          ['Along the gradient.', 'That is uphill: the loss would increase.'],
          ['At random.', 'Random changes are not guided by the slope and usually do not help.'],
          ['Perpendicular to the gradient.', 'Moving sideways leaves the loss about the same.'],
        ],
      ),
    ),
    piece(
      'Gradient descent',
      [
        P('**Gradient descent** repeats one small step: move each value a little **against** its gradient. The step size is the **learning rate**. For `f(x) = x²` the gradient is `2x`, and the minimum is at `x = 0`.'),
        CODE('x = x - lr * grad'),
      ],
      predict(
        'q4',
        'What does this print?',
        'x = 4.0\nfor _ in range(2):\n    x = x - 0.25 * (2 * x)\nprint(x)',
        ['1.0', 'The first step gives 4 − 0.25 × 8 = 2. The second gives 2 − 0.25 × 4 = 1. The value is heading toward the minimum at 0.'],
        [
          ['0.0', 'Two steps are not enough to reach the minimum. The value halves each step.'],
          ['4.0', 'The loop updates x, so it changes.'],
          ['3.0', 'Each step moves x by 0.25 times the gradient, which is bigger than 1 here.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A sign error',
      [
        P('Getting the sign wrong is a classic bug. If you **add** the gradient instead of subtracting it, you climb the hill and the loss grows.'),
      ],
      fixbug(
        'q5',
        'This loop should reduce x toward 0, but x gets bigger. Find the line, then pick the fix.',
        [
          [0, 'x = 4.0'],
          [0, 'for _ in range(2):'],
          [1, 'grad = 2 * x'],
          [1, 'x = x + 0.25 * grad'],
          [0, 'print(x)'],
        ],
        4,
        'x = x - 0.25 * grad',
        [
          ['x = x * 0.25 * grad', 'Multiplying scales x by a number. It does not take a step against the gradient.'],
          ['x = 0.25 * grad', 'This throws away the old x instead of nudging it.'],
          ['x = x + grad', 'This also moves uphill, and by an even larger step.'],
        ],
        {
          lineWhy: { 1: 'Starting at 4 is fine.', 2: 'Two steps is fine for this example.', 3: 'The gradient of x² is 2x, which is correct.', 5: 'Printing is fine.' },
          correct: 'Gradient descent moves **against** the gradient. Subtracting `lr * grad` lowers the loss, while adding it raises the loss.',
          verify: [{ py: 'x = 4.0\nfor _ in range(2):\n    grad = 2 * x\n    x = x - 0.25 * grad\nprint(x)', expect: '1.0' }],
        },
      ),
    ),
    piece(
      'The learning rate',
      [
        P('The learning rate controls the step size. Too **small** and training crawls. Too **large** and each step overshoots the minimum, so the values bounce further and further away and training **diverges**.'),
        NOTE('You will meet this again in deep learning, where picking the learning rate is one of the most important choices.'),
      ],
      predict(
        'q6',
        'The learning rate is now 1.1, which is too large. What does this print?',
        'x = 4.0\nfor _ in range(3):\n    x = x - 1.1 * (2 * x)\nprint(round(x, 3))',
        ['-6.912', 'Each step multiplies x by −1.2: 4 becomes −4.8, then 5.76, then −6.912. The value flips sign and grows each time, so it is moving away from the minimum at 0.'],
        [
          ['0.0', 'A step this large overshoots the minimum, so x does not settle at 0.'],
          ['1.0', 'That happened with the smaller learning rate of 0.25.'],
          ['-0.512', 'That would be the result if x shrank by 0.2 each step. Here it grows by 1.2 each time.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'The derivative is the slope of a function at a point. At a smooth minimum, the slope is zero.',
    'The gradient collects the slopes for many weights into a vector pointing uphill.',
    'Gradient descent repeatedly steps against the gradient: x = x − learning_rate × gradient.',
    'A learning rate that is too large overshoots and diverges. One that is too small crawls.',
  ],
  goDeeper: [MML, { label: 'nn-zero-to-hero: micrograd (notebooks in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }],
})
