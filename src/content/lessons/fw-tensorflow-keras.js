import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict } from '../kit.js'

const KERAS = { label: 'Keras documentation: getting started', url: 'https://keras.io/getting_started/' }
const TF_GUIDE = { label: 'TensorFlow guide: Keras overview', url: 'https://www.tensorflow.org/guide/keras' }
const D2L = { label: 'Dive into Deep Learning, covers PyTorch, TensorFlow and JAX (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'fw-tensorflow-keras',
  title: 'The same model in TensorFlow and Keras',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 6,
  pieces: [
    piece(
      'Keras: the friendly layer on top',
      [
        P('**TensorFlow** is Google\'s deep learning framework. You normally use it through **Keras**, a high-level interface that lets you build and train a model in a few lines. (Recent versions of Keras can also run on other back ends, such as JAX and PyTorch.) Keras handles the training loop for you, while PyTorch makes you write it.'),
        TABLE(
          ['', 'PyTorch', 'Keras'],
          ['Defining the model', 'nn.Module class or nn.Sequential', 'keras.Sequential or the functional API'],
          ['Training', 'You write the loop', 'model.fit() does it'],
          ['Style', 'Explicit, Pythonic', 'Concise, configuration-driven'],
        ),
      ],
      mc(
        'q1',
        'What is the main difference in who writes the training loop?',
        ['In Keras, `model.fit()` runs it for you. In PyTorch, you write the loop yourself', 'Keras trades some control for brevity, while PyTorch exposes every step.'],
        [
          ['Neither framework has a training loop', 'Both have one. The difference is who writes it.'],
          ['PyTorch runs it for you, and Keras does not', 'It is the other way round.'],
          ['Both frameworks require you to write it', 'Keras provides `fit()`, so you normally do not write it.'],
        ],
      ),
      { goDeeper: [KERAS, TF_GUIDE, D2L] },
    ),
    piece(
      'The same network in Keras',
      [
        P('Here is the 784 → 128 → 10 network from earlier, written with Keras. Notice that you do not give the input size of the first `Dense` layer. Keras works it out from the `input_shape` of the first layer or from the data.'),
        CODE('from tensorflow import keras\n\nmodel = keras.Sequential([\n    keras.layers.Input(shape=(784,)),\n    keras.layers.Dense(128, activation="relu"),\n    keras.layers.Dense(10),\n])'),
        P('`Dense` is Keras\'s name for the fully connected layer that PyTorch calls `nn.Linear`. The activation is part of the layer here, rather than a separate step.'),
      ],
      predict(
        'q2',
        'How many parameters does `Dense(128)` have when it receives 784 inputs?',
        'print(784 * 128 + 128)',
        ['100480', '784 × 128 = 100,352 weights, plus 128 biases.'],
        [
          ['100352', 'That is the weights only. Each of the 128 neurons also has a bias.'],
          ['912', 'That adds the layer sizes. Parameters are counted per connection.'],
          ['128', 'That is the number of neurons only.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'compile and fit',
      [
        P('Keras splits training into two steps. **compile** chooses the optimizer, the loss and the metrics. **fit** runs the training loop.'),
        CODE('model.compile(\n    optimizer="adam",\n    loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),\n    metrics=["accuracy"],\n)\n\nmodel.fit(x_train, y_train, epochs=5, batch_size=64, validation_split=0.1)'),
        NOTE('`from_logits=True` tells the loss that the last layer outputs raw scores, with no softmax. This is the same lesson as with PyTorch\'s CrossEntropyLoss: do not apply softmax twice.'),
      ],
      blank(
        'q3',
        'Fill in the blank: the Keras method that runs the whole training loop.',
        'model.___(x_train, y_train, epochs=5, batch_size=64)',
        ['fit'],
        'Yes. `fit` loops over epochs and batches, computes the loss, backpropagates and updates the weights.',
        'The method that trains the model is named fit.',
      ),
    ),
    piece(
      'Evaluating and predicting',
      [
        P('After training, `model.evaluate(x_test, y_test)` returns the loss and metrics on test data, and `model.predict(x_new)` returns the model\'s outputs. Because the last layer returns raw scores, apply softmax yourself if you want probabilities.'),
        CODE('loss, acc = model.evaluate(x_test, y_test)\nscores = model.predict(x_new)\nprobs = keras.ops.softmax(scores)   # or tf.nn.softmax(scores)'),
        P('Keras can save the whole model (architecture and weights) in a single file with `model.save("model.keras")`, and `keras.models.load_model` reads it back.'),
      ],
      mc(
        'q4',
        'You want class probabilities from a Keras model whose last layer is `Dense(10)` with no activation. What do you need to do?',
        ['Apply softmax to the output scores yourself', 'The last layer returns raw logits, so you convert them to probabilities.'],
        [
          ['Nothing: the outputs are already probabilities', 'Without an activation, the outputs are unbounded logits.'],
          ['Call `model.compile` again', 'Compiling sets up training, and does not change outputs.'],
          ['Divide the scores by 10', 'That does not make them sum to 1.'],
        ],
      ),
    ),
    piece(
      'Under the hood: GradientTape',
      [
        P('When you need full control, Keras lets you write your own training step using TensorFlow\'s automatic differentiation tool, `tf.GradientTape`. It records operations inside its block, so you can ask for gradients afterwards. It plays the same role as PyTorch\'s autograd.'),
        CODE('with tf.GradientTape() as tape:\n    pred = model(x)\n    loss = loss_fn(y, pred)\ngrads = tape.gradient(loss, model.trainable_variables)\noptimizer.apply_gradients(zip(grads, model.trainable_variables))'),
        P('The steps are the same five you know, only spelled differently: record, loss, gradients, update.'),
      ],
      mc(
        'q5',
        'Which PyTorch idea does `tf.GradientTape` most resemble?',
        ['Autograd: it records operations so gradients can be computed from the loss', 'Both build a record of operations and then walk it backwards with the chain rule.'],
        [
          ['DataLoader', 'DataLoader produces batches. It does not compute gradients.'],
          ['nn.Linear', 'That is a layer, not a gradient mechanism.'],
          ['torch.save', 'That is for saving models.'],
        ],
      ),
    ),
    piece(
      'Same ideas, different spelling',
      [
        P('The concepts you learned are identical across frameworks. Only the names change:'),
        TABLE(
          ['Idea', 'PyTorch', 'Keras / TensorFlow'],
          ['Fully connected layer', 'nn.Linear', 'keras.layers.Dense'],
          ['Training loop', 'Written by you', 'model.fit'],
          ['Gradient tracking', 'autograd', 'tf.GradientTape'],
          ['Image layout', 'Channels first', 'Channels last'],
          ['Save weights', 'state_dict', 'model.save'],
        ),
      ],
      mc(
        'q6',
        'What should you do when moving from PyTorch to Keras?',
        ['Reuse the concepts, and only learn the new names', 'Layers, loss, optimizer, batches and gradients all work the same way.'],
        [
          ['Relearn deep learning from the beginning', 'The concepts transfer completely.'],
          ['Avoid using validation data', 'Validation data is as important in Keras as anywhere.'],
          ['Switch off backpropagation', 'It still runs, inside fit.'],
        ],
      ),
    ),
  ],
  summary: [
    'Keras is the high-level interface of TensorFlow. model.fit() runs the training loop, where PyTorch needs one written by you.',
    'Build with keras.Sequential and Dense layers, then compile (optimizer, loss, metrics), then fit.',
    'Use from_logits=True when the last layer outputs raw scores, and apply softmax yourself to get probabilities.',
    'tf.GradientTape is Keras\'s equivalent of autograd. The concepts transfer, only the names change.',
  ],
  goDeeper: [KERAS, TF_GUIDE, D2L],
})
