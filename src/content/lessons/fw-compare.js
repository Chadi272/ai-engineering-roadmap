import { NOTE, P, TABLE, lesson, mc, piece } from '../kit.js'

const ONNX = { label: 'ONNX: an open format for machine learning models', url: 'https://onnx.ai/' }
const HF = { label: 'Hugging Face documentation', url: 'https://huggingface.co/docs' }
const D2L = { label: 'Dive into Deep Learning: one book, several frameworks (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'fw-compare',
  title: 'PyTorch versus TensorFlow: choosing',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 5,
  pieces: [
    piece(
      'The honest comparison',
      [
        P('Both frameworks can build, train and serve almost any model, and they have grown similar over time. The choice is mostly about **ecosystem and habit**, not about what is possible.'),
        TABLE(
          ['', 'PyTorch', 'TensorFlow and Keras'],
          ['Style', 'Pythonic, easy to debug step by step', 'High-level, with fit() doing the loop'],
          ['Research and open models', 'Dominant: most papers and open-source models', 'Less common in new research'],
          ['Hugging Face and LLM tooling', 'First-class support', 'Supported, but PyTorch is the default'],
          ['Production and mobile', 'TorchScript, ExecuTorch, ONNX', 'TF Serving, TensorFlow Lite, a mature mobile story'],
          ['Learning curve', 'Write your loop, so you see everything', 'Quicker to a first result'],
        ),
        NOTE('This table describes the general picture at the time of writing. Check each project\'s documentation for the current state of a feature.'),
      ],
      mc(
        'q1',
        'A team wants to fine-tune an open-source language model from the Hugging Face hub. Which framework will they most likely use?',
        ['PyTorch, because most open models and the tooling around them are built on it', 'The ecosystem, rather than a technical limit, drives the choice.'],
        [
          ['Neither: such models cannot be fine-tuned', 'Open models are routinely fine-tuned.'],
          ['TensorFlow only, because PyTorch cannot fine-tune', 'PyTorch is the usual choice for fine-tuning.'],
          ['A spreadsheet', 'A spreadsheet cannot train neural networks.'],
        ],
      ),
      { goDeeper: [HF, D2L] },
    ),
    piece(
      'Moving models between frameworks: ONNX',
      [
        P('You are not locked in forever. **ONNX** (Open Neural Network Exchange) is a standard file format for trained models. You can train in one framework, export to ONNX, and run it with a fast, framework-neutral engine such as ONNX Runtime. This is a popular way to deploy models without shipping the whole training framework.'),
      ],
      mc(
        'q2',
        'A model was trained in PyTorch, but the serving system wants a lightweight, framework-neutral runtime. What is a common approach?',
        ['Export the model to ONNX and run it with ONNX Runtime', 'ONNX is designed for exactly this hand-over between training and serving.'],
        [
          ['Retrain from scratch in a different language', 'Exporting is far cheaper than retraining.'],
          ['Convert the weights to a spreadsheet', 'A spreadsheet is not a model format.'],
          ['Ship the training dataset instead of the model', 'The dataset is not what serves predictions.'],
        ],
      ),
    ),
    piece(
      'Other names you will meet',
      [
        P('Beyond the two big frameworks, you will hear:'),
        TABLE(
          ['Name', 'What it is'],
          ['JAX', 'A fast numerical library from Google, popular in research for its function transformations and GPU/TPU performance'],
          ['Hugging Face Transformers', 'A library of pretrained models, built mainly on PyTorch (and supporting others)'],
          ['PyTorch Lightning, Keras', 'Higher-level tools that handle the training loop for you'],
          ['scikit-learn', 'Not deep learning, but still the right tool for classical machine learning on tables'],
        ),
      ],
      mc(
        'q3',
        'You have a small table of customer data with 5,000 rows and want to predict churn. Which tool is most sensible to start with?',
        ['scikit-learn, with a simple model such as logistic regression or a random forest', 'Classical machine learning is usually best for small tabular data, and a deep network brings extra cost for no gain.'],
        [
          ['A very deep PyTorch network with millions of parameters', 'It is far more than the problem needs and likely to overfit.'],
          ['A GPU cluster', 'Hardware is not the issue for a small table.'],
          ['No tool at all', 'You still need some model to learn the pattern.'],
        ],
      ),
    ),
    piece(
      'How to choose',
      [
        P('A simple decision guide:'),
        TABLE(
          ['Situation', 'Reasonable choice'],
          ['Learning, research, or working with open-source LLMs', 'PyTorch'],
          ['A company already running TensorFlow in production', 'Stay with TensorFlow, and do not rewrite without a good reason'],
          ['Quick prototype of a standard network', 'Keras'],
          ['Deploying to phones or the browser', 'Check TensorFlow Lite, ExecuTorch or ONNX for your target'],
          ['Small tabular data', 'scikit-learn first'],
        ),
        P('This course uses PyTorch for most deep learning code, because that is what most of the modern AI ecosystem builds on, and the concepts carry over completely if you meet TensorFlow.'),
      ],
      mc(
        'q4',
        'Your employer\'s production system is built on TensorFlow and works well. A colleague proposes rewriting everything in PyTorch "because it is more popular". What is a sensible response?',
        ['Keep TensorFlow unless there is a concrete reason to switch, because rewriting a working system is costly and risky', 'The framework is rarely the bottleneck. Switching has real costs and needs a real benefit.'],
        [
          ['Rewrite immediately: popularity is the only thing that matters', 'Popularity alone is a weak reason to take on a rewrite.'],
          ['Delete the production system', 'That would remove a working product for no reason.'],
          ['Convert it to a spreadsheet', 'That would not be a sensible deployment target.'],
        ],
      ),
    ),
  ],
  summary: [
    'PyTorch and TensorFlow can both do almost everything. The choice is mostly about ecosystem and habit.',
    'PyTorch dominates research and open-source LLM tooling. TensorFlow and Keras have a mature production and mobile story.',
    'ONNX moves trained models between frameworks, so you can train in one and serve with another.',
    'Match the tool to the problem. Small tabular data usually calls for scikit-learn, and a working production system rarely needs a rewrite.',
  ],
  goDeeper: [ONNX, HF, D2L],
})
