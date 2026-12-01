// DL boss level (Detective): great in training, wrong in production.
export default {
  id: 'preprocessing-mismatch',
  title: 'Case: great in training, wrong in production',
  module: 'dl',
  minutes: 8,
  brief:
    'A team built an image classifier that recognises 12 kinds of tools. It scored 94% on its validation set. After launch, the accuracy measured on real photos from the app is only about 61%. The service has no errors, the image sizes are right, and the model file is the one that was tested. Find out what differs between training and production, and fix it.',
  evidence: [
    {
      id: 'scores',
      title: 'Accuracy in different places',
      sub: 'Same model file everywhere',
      kind: 'table',
      columns: ['Where it was measured', 'Preprocessing used', 'Accuracy'],
      rows: [
        { id: 's-val', cells: ['Validation set', 'Training code', '94%'] },
        { id: 's-saved', cells: ['Saved live photos, offline', 'Training code', '92%'] },
        { id: 's-live', cells: ['Live photos, in production', 'Production code', '61%'], key: true },
        { id: 's-replay', cells: ['Validation set, run through production', 'Production code', '62%'], key: true },
      ],
    },
    {
      id: 'train-code',
      title: 'Training pipeline',
      sub: 'training/data.py',
      kind: 'code',
      lines: [
        { id: 't1', text: 'img = Image.open(path).convert("RGB")' },
        { id: 't2', text: 'img = T.Resize(256)(img)' },
        { id: 't3', text: 'img = T.CenterCrop(224)(img)' },
        { id: 't4', text: 'x = T.ToTensor()(img)' },
        { id: 't5', text: 'x = T.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])(x)', key: true },
      ],
    },
    {
      id: 'serve-code',
      title: 'Production pipeline',
      sub: 'service/predict.py',
      kind: 'code',
      lines: [
        { id: 'p1', text: 'img = cv2.imread(path)', key: true },
        { id: 'p2', text: 'img = cv2.resize(img, (224, 224))' },
        { id: 'p3', text: 'x = torch.from_numpy(img).permute(2, 0, 1).float() / 255.0' },
        { id: 'p4', text: 'pred = model(x.unsqueeze(0))' },
      ],
    },
    {
      id: 'colours',
      title: 'Average pixel values',
      sub: 'Per channel, 0 to 1',
      kind: 'table',
      columns: ['', 'Red', 'Green', 'Blue'],
      rows: [
        { id: 'col-train', cells: ['As seen in training', '0.48', '0.46', '0.41'] },
        { id: 'col-live', cells: ['As seen by the model in production', '0.41', '0.46', '0.48'], key: true },
      ],
    },
    {
      id: 'checks',
      title: 'Other checks',
      sub: 'Ruling things out',
      kind: 'rows',
      rows: [
        { id: 'k-model', k: 'Model file checksum', v: 'Same as the tested model' },
        { id: 'k-shape', k: 'Input tensor shape in production', v: '(1, 3, 224, 224), as expected' },
        { id: 'k-camera', k: 'Photo sources', v: 'Same phones and lighting as the saved test photos' },
        { id: 'k-gap', k: 'Train accuracy versus validation accuracy', v: '97% versus 94% (a normal gap)' },
      ],
    },
  ],
  keyClues: [
    { id: 's-replay', why: 'The same validation images fall from 94% to 62% when they are run through the production code. The images and the model are fine. The production pipeline changes the input.' },
    { id: 'p1', why: 'OpenCV loads images in BGR order, while the model was trained on RGB.' },
    { id: 'col-live', why: 'Red and blue averages are swapped compared with training, which confirms the channels arrive in the wrong order.' },
    { id: 't5', why: 'Training normalised with the ImageNet mean and std. The production code has no normalisation step, and also resizes differently (no centre crop).' },
  ],
  hints: [
    'Compare the "validation" row with the "validation, run through production" row. What does that tell you about the data and the model?',
    'Put the two code listings side by side and list every step that differs.',
    'Look at the average colour values. Which two channels look swapped?',
  ],
  verdict: {
    cause: {
      prompt: 'Why does the model do so much worse in production?',
      options: [
        { id: 'a', text: 'The production code prepares images differently from training: OpenCV gives BGR instead of RGB, there is no mean/std normalisation, and the resize differs. The model sees inputs it was never trained on.' },
        { id: 'b', text: 'The live photos come from a different distribution, so data drift has happened.' },
        { id: 'c', text: 'The model overfitted the training data.' },
        { id: 'd', text: 'The model file was corrupted during deployment.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Three differences: the colour order, the missing normalisation and a different resize. They do not cause errors, but they make every production input look different from what the model learned, so accuracy falls.',
        wrong: {
          b: 'The same live photos score 92% when run through the training pipeline offline, so the photos are fine. The loss is caused by the production code.',
          c: 'Training and validation accuracy are 97% and 94%, a normal gap. Overfitting would not explain why the same images do worse through a different pipeline.',
          d: 'The checksum matches the tested model, and the model gives 92% on saved photos with the training preprocessing.',
        },
      },
    },
    fix: {
      prompt: 'What is the best fix?',
      options: [
        { id: 'a', text: 'Use one shared preprocessing function (RGB conversion, the same resize and crop, and the same normalisation) for both training and serving, and add a regression test on saved images with known outputs.' },
        { id: 'b', text: 'Retrain the model on the production images.' },
        { id: 'c', text: 'Lower the confidence threshold so more predictions are accepted.' },
        { id: 'd', text: 'Add stronger data augmentation to training.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The model is fine. Making training and serving use the very same code removes the mismatch, and a regression test on saved images stops it from creeping back.',
        wrong: {
          b: 'Retraining would teach the model to work with a broken pipeline instead of fixing the pipeline, and the real fault would stay.',
          c: 'A lower threshold only accepts more of the wrong predictions.',
          d: 'Augmentation is a training-time tool. It does not change what production feeds the model.',
        },
      },
    },
  },
  lesson:
    'When a model does well offline and badly in production, run the offline images through the production code. If the score drops, the pipeline is the culprit, not the data or the model. Share one preprocessing function between training and serving, and test it on saved inputs.',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'torchvision transforms', url: 'https://docs.pytorch.org/vision/stable/transforms.html' },
    { label: 'Your lessons: images as numbers, vision models in production', local: '03_Deep_Learning' },
  ],
}
