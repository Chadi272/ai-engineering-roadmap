import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ONNX = { label: 'ONNX Runtime documentation', url: 'https://onnxruntime.ai/docs/' }
const PT_QUANT = { label: 'PyTorch documentation: quantization', url: 'https://docs.pytorch.org/docs/stable/quantization.html' }
const D2L = { label: 'Dive into Deep Learning, computer vision chapters (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'cv-production',
  title: 'Vision models in production',
  module: 'dl',
  topic: 'computer-vision',
  minutes: 6,
  pieces: [
    piece(
      'A model in a notebook is not a product',
      [
        P('A vision model that scores well in a notebook still has to meet real-world demands: it must be **fast enough**, **small enough**, produce **the same results** on live data as in testing, and keep working as the world changes. Production work is mostly about those four things.'),
        TABLE(
          ['Concern', 'Question'],
          ['Latency and throughput', 'How long does one image take? How many per second?'],
          ['Size and cost', 'Does it fit on the device? What does the hardware cost?'],
          ['Consistency', 'Is the live preprocessing identical to training?'],
          ['Monitoring', 'Will it still be right in six months?'],
        ),
      ],
      mc(
        'q1',
        'A vision model reaches 95% accuracy in a notebook. Which of these is NOT a production concern to check before launch?',
        ['The colour of the notebook\'s theme', 'Everything else on the list (speed, size, matching preprocessing and monitoring) matters in production.'],
        [
          ['How many milliseconds one prediction takes', 'Latency decides whether the product feels responsive.'],
          ['Whether live images are preprocessed as in training', 'A mismatch can silently reduce accuracy.'],
          ['How the model will be monitored after launch', 'Models degrade as data changes.'],
        ],
      ),
      { goDeeper: [D2L] },
    ),
    piece(
      'Latency and throughput',
      [
        P('**Latency** is the time to process one image. **Throughput** is how many images you handle per second. They are related but not the same: **batching** several images together raises throughput (GPUs love big batches) but can increase the wait for each individual image.'),
        CODE('throughput (single images) = 1000 ms / latency in ms'),
      ],
      predict(
        'q2',
        'A model takes 25 ms per image, processed one at a time. What does this print for the images per second?',
        'latency_ms = 25\nprint(1000 / latency_ms)',
        ['40.0', 'There are 1,000 ms in a second, so 1000 ÷ 25 = 40 images per second.'],
        [
          ['25.0', 'That is the latency in milliseconds. Throughput is the number per second.'],
          ['0.025', 'That converts the latency to seconds. Throughput is the inverse.'],
          ['400.0', 'That would need a latency of 2.5 ms.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Making the model smaller and faster',
      [
        P('Several standard tricks cut size and speed cost, usually with small accuracy loss:'),
        TABLE(
          ['Technique', 'Idea'],
          ['Quantization', 'Store weights as 8-bit integers instead of 32-bit floats: about 4 times smaller, and faster on suitable hardware'],
          ['Pruning', 'Remove weights or channels that contribute little'],
          ['Distillation', 'Train a small "student" to copy a large "teacher"'],
          ['Smaller architecture', 'Use MobileNet or EfficientNet-style models'],
          ['Optimised runtime', 'Export to ONNX or TensorRT and use a runtime tuned for the hardware'],
        ),
      ],
      predict(
        'q3',
        'A model has 25 million parameters. What does this print for its size in megabytes at 32-bit (4 bytes) versus 8-bit (1 byte) precision?',
        'params = 25_000_000\nprint(params * 4 / 1_000_000, params * 1 / 1_000_000)',
        ['100.0 25.0', '25 million × 4 bytes is 100 MB, and 25 million × 1 byte is 25 MB. Quantizing to 8 bits cuts the size by a factor of four.'],
        [
          ['25.0 100.0', 'The order is reversed. The 32-bit version is the larger one.'],
          ['25.0 6.25', 'That assumes 1 byte versus a quarter of a byte.'],
          ['100.0 100.0', 'Lower precision stores each weight in fewer bytes.'],
        ],
        { py: true },
      ),
      { goDeeper: [PT_QUANT, ONNX] },
    ),
    piece(
      'Keep preprocessing identical',
      [
        P('The most common production bug is a **mismatch between training and serving**: a different resize method, a different crop, RGB versus BGR, a missing normalisation, or a different image decoder or compression. The model does not crash. It simply becomes worse. The safest fix is to **put the preprocessing in one shared function**, or inside the exported model, and to test the deployed system on a fixed set of images with known expected outputs.'),
        FLOW(['Shared preprocess function'], ['Used by training'], ['Used by serving'], ['Regression test on saved images']),
      ],
      mc(
        'q4',
        'Which practice best prevents training/serving preprocessing mismatches?',
        ['Use one shared preprocessing function for both, and test the deployed model on saved images with known outputs', 'Reusing the same code and checking against known results catches silent drift between the two environments.'],
        [
          ['Write the serving preprocessing again from memory', 'A rewrite from memory invites small, silent differences.'],
          ['Skip the preprocessing in production', 'The model needs correctly prepared inputs.'],
          ['Trust that it will be fine', 'Mismatches rarely announce themselves.'],
        ],
      ),
    ),
    piece(
      'When the world changes',
      [
        P('Models are trained on a snapshot of the world. Then a new camera is installed, the lighting in the factory changes, a new product appears, or seasons change the scenery. This is **data drift**: the live images no longer resemble the training images, and accuracy quietly falls. Plan to monitor for it: track the **distribution of confidence scores**, the **share of each predicted class**, and sample live images for human labelling to measure real accuracy over time.'),
        NOTE('A sudden drop in average confidence, or one class suddenly dominating, is often the first sign of drift.'),
      ],
      mc(
        'q5',
        'Three months after launch, a factory\'s defect detector reports far fewer defects than usual, with lower average confidence. The production line has had a new lighting setup installed. What is the most likely explanation and next step?',
        ['Data drift: the new lighting changed what the images look like. Sample recent images, label them, and measure real accuracy, then retrain or augment as needed', 'The model faces conditions it was not trained on, and only fresh labelled data will confirm it.'],
        [
          ['The factory suddenly makes perfect products', 'Lower confidence together with a lighting change points to drift, not to perfection.'],
          ['The model has learned by itself and improved', 'Deployed models do not learn on their own.'],
          ['Nothing needs checking', 'A shift like this deserves investigation before trusting the results.'],
        ],
      ),
    ),
    piece(
      'Handle the uncertain cases',
      [
        P('No model is always right, so design for **uncertainty**. Use a confidence threshold, and send low-confidence cases to a **human reviewer** rather than acting on them automatically. Log the hard cases, and feed them back, correctly labelled, into the next round of training. Also consider **privacy and fairness**: images of people are personal data, and models can perform unevenly across groups, so test on a diverse sample.'),
        TABLE(
          ['Confidence', 'Action'],
          ['High', 'Act automatically'],
          ['Medium', 'Act but log it for review'],
          ['Low', 'Send to a person'],
        ),
      ],
      mc(
        'q6',
        'A model that screens medical scans is very accurate on average, but sometimes returns low confidence. What is a sound design?',
        ['Route low-confidence cases to a clinician, and collect those cases to improve the model', 'Human review for uncertain cases keeps the system safe, and the cases make good training data.'],
        [
          ['Always accept the prediction whatever the confidence', 'Acting on uncertain predictions can cause harm in a medical setting.'],
          ['Discard every scan with low confidence', 'That would leave those patients without a result.'],
          ['Hide the confidence from users and developers', 'The confidence score is valuable information.'],
        ],
      ),
    ),
  ],
  summary: [
    'Production needs speed (latency and throughput), small size, consistent preprocessing and monitoring, not only high accuracy.',
    'Quantization, pruning, distillation, smaller architectures and optimised runtimes (ONNX, TensorRT) make models cheaper to run.',
    'Use one shared preprocessing function, and test the deployed system on saved images, because mismatches degrade accuracy silently.',
    'Monitor for data drift, send low-confidence cases to humans, and feed the hard cases back into training.',
  ],
  goDeeper: [ONNX, PT_QUANT, D2L],
})
