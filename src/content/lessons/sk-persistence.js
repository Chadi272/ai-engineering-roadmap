import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const PERSIST = { label: 'scikit-learn: model persistence', url: 'https://scikit-learn.org/stable/model_persistence.html' }

export default lesson({
  id: 'sk-persistence',
  title: 'Saving and loading models',
  module: 'ml',
  topic: 'sklearn',
  minutes: 6,
  pieces: [
    piece(
      'Train once, use many times',
      [
        P('Training can take minutes or hours, but predicting is quick. In real systems you **train once**, **save** the fitted model to a file, and **load** it in the service that makes predictions, so every restart does not repeat the training.'),
        P('The standard tool for scikit-learn models is **joblib**: `joblib.dump(model, "model.joblib")` to save and `joblib.load("model.joblib")` to load.'),
      ],
      mc(
        'q1',
        'Why save a trained model to a file instead of training it again each time your service starts?',
        ['Training is slow and the result can be reused, so you train once and load the saved model quickly.', 'Loading takes a moment. Training could take hours, and would give slightly different results each time.'],
        [
          ['Saved models are always more accurate than fresh ones.', 'The saved model is exactly the one you trained. It is not more accurate, just reusable.'],
          ['Python cannot train models while a service is running.', 'It can, but doing so on every start wastes time and resources.'],
          ['It saves the training data too, so you can delete it.', 'A saved model holds what it learned, not the original data. Keep your data separate.'],
        ],
      ),
      { goDeeper: [PERSIST] },
    ),
    piece(
      'A round trip',
      [
        P('A loaded model gives exactly the same predictions as the one that was saved, because all the learned values are stored in the file.'),
      ],
      predict(
        'q2',
        'What does this print? (The file is an in-memory buffer here.)',
        'import io, joblib\nfrom sklearn.linear_model import LinearRegression\n\nmodel = LinearRegression().fit([[1], [2], [3]], [2, 4, 6])\nbuf = io.BytesIO()\njoblib.dump(model, buf)\nbuf.seek(0)\nloaded = joblib.load(buf)\nprint(round(float(loaded.predict([[10]])[0]), 1))',
        ['20.0', 'The loaded model has the same learned slope of 2 as the original, so for the input 10 it predicts 20.'],
        [
          ['10.0', 'The model predicts the answer for the input, which follows y = 2x.'],
          ['0.0', 'A loaded model is not blank. It keeps everything it learned.'],
          ['An error, because it was not trained again', 'It does not need retraining. The learned values are saved with it.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Save the whole pipeline',
      [
        P('Save the **entire pipeline**, not just the final model. The preprocessing, such as scaler means and category lists, was learned from the training data and is needed to prepare new data in exactly the same way. A model saved without its preprocessing is useless on raw input.'),
        CODE('joblib.dump(pipeline, "model.joblib")   # scaler + encoder + model together'),
      ],
      mc(
        'q3',
        'You saved only the final classifier, and not the scaler that was fitted before it. In production, raw features go straight in. What happens?',
        ['The model gets unscaled data it was never trained on, so its predictions are unreliable.', 'The classifier expects scaled values. Without the matching scaler, its inputs are on the wrong scale.'],
        [
          ['It works perfectly, since models do not care about scale.', 'Many models care a lot about the scale of features.'],
          ['The file refuses to load.', 'It loads fine. The problem appears in the predictions.'],
          ['Python rescales the data automatically.', 'Python does not know what scaling the model needed. The pipeline does.'],
        ],
      ),
    ),
    piece(
      'Security: only load what you trust',
      [
        P('joblib and pickle files can run **arbitrary code** when they are loaded. Loading a model file from an untrusted source is as dangerous as running an unknown program. Only load files you produced, or got from a source you trust, and treat model files like executables.'),
        NOTE('For sharing models with others, safer formats such as ONNX store only the model\'s structure and numbers, not runnable code.'),
      ],
      mc(
        'q4',
        'A website offers a free "pre-trained model" as a `.joblib` file. What is the main risk of loading it?',
        ['The file can contain code that runs on your machine the moment it is loaded.', 'Pickle-based formats can execute arbitrary code when loaded, so an unknown file is a security risk.'],
        [
          ['The model will be too accurate.', 'Accuracy is not a risk.'],
          ['The file will use up your internet connection.', 'Loading a downloaded file does not use the network.'],
          ['There is no risk, because models are only numbers.', 'The file format can include code. Numbers alone would be safe, but pickled objects are not.'],
        ],
      ),
    ),
    piece(
      'Versions must match',
      [
        P('A saved model depends on the library versions that created it. Loading it with a different scikit-learn version may fail or, worse, silently behave differently. Record the versions you trained with, and pin them in your service.'),
        TABLE(
          ['Record with the model', 'Why'],
          ['scikit-learn and Python versions', 'The file may not load across versions'],
          ['Training data date or version', 'To know what the model learned from'],
          ['The score it achieved', 'To compare with future models'],
        ),
      ],
      snippet(
        'q5',
        'Write the line that saves the fitted `pipeline` to the file `model.joblib` with joblib.',
        {
          placeholder: 'joblib. ...',
          accept: ['joblib.dump(pipeline, "model.joblib")', "joblib.dump(pipeline, 'model.joblib')"],
          hint: 'The function is `dump`, and it takes the object first, then the file name.',
          near: [[/^joblib\.load\(/, '`load` reads a saved model. To save one, use `dump`.']],
          correct: 'Yes. `dump(object, filename)` saves it, and `load(filename)` brings it back.',
          wrong: 'Not quite. Use `joblib.dump`, with the pipeline first and the file name second.',
        },
      ),
    ),
    piece(
      'A model is part of a system',
      [
        P('A saved file is the start of the story, not the end. In production you also need to know **which version** of the model is running, be able to **roll back** if it misbehaves, and watch its quality over time as the world changes. You will meet those ideas again in the deployment and monitoring lessons.'),
      ],
      mc(
        'q6',
        'A new model version performs worse in production than the old one. What do you most need to have prepared?',
        ['A versioned copy of the old model, so you can roll back quickly', 'Keeping earlier versions lets you restore known-good behaviour in minutes while you investigate.'],
        [
          ['Nothing: old models can be deleted once a new one exists', 'Then there is nothing to go back to when the new one fails.'],
          ['A faster server', 'Speed does not fix worse predictions.'],
          ['More training data for the old model', 'The old model is already trained. You want to be able to restore it.'],
        ],
      ),
    ),
  ],
  summary: [
    'Train once, save the fitted model with `joblib.dump`, and load it with `joblib.load` in the service that predicts.',
    'Save the whole pipeline, so preprocessing learned from the training data travels with the model.',
    'Pickle-style files can run code when loaded, so only load files you trust.',
    'Record library versions, and keep old model versions so you can roll back.',
  ],
  goDeeper: [PERSIST, { label: 'ONNX: open model format', url: 'https://onnx.ai/' }],
})
