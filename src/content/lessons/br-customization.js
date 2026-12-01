import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const BEDROCK = { label: 'Amazon Bedrock documentation', url: 'https://docs.aws.amazon.com/bedrock/' }
const SAMPLES = { label: 'amazon-bedrock-samples (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/amazon-bedrock-samples' }
const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }

export default lesson({
  id: 'br-customization',
  title: 'Customizing models',
  module: 'cloud',
  topic: 'bedrock',
  minutes: 7,
  pieces: [
    piece(
      'Three kinds of customisation',
      [
        P('A managed service offers the customisation options you met in the fine-tuning topic, with the infrastructure handled. The three to know, in increasing cost and commitment:'),
        TABLE(
          ['Option', 'What it does', 'Data needed'],
          ['Fine-tuning', 'Continues training on labelled examples of the behaviour you want', 'Hundreds to thousands of prompt-and-response pairs'],
          ['Continued pretraining', 'Continues the unsupervised training on your unlabelled domain text', 'Large amounts of in-domain text'],
          ['Distillation', 'Trains a smaller model to imitate a larger one on your tasks', 'Prompts, with the teacher generating the responses'],
        ),
        NOTE('The decision rules from the fine-tuning topic have not changed: fix behaviour with fine-tuning, supply knowledge with retrieval. A managed service makes customisation easier to run, not more appropriate.'),
      ],
      mc(
        'q1',
        'Which customisation option is aimed at making a small model match a larger one on your specific tasks?',
        ['Distillation, where a smaller student model is trained to imitate a larger teacher', 'It targets cost and latency while keeping task quality.'],
        [
          ['Continued pretraining', 'That absorbs domain text, rather than copying another model.'],
          ['Fine-tuning on labelled pairs', 'Related, and distillation specifically uses a teacher model to produce the responses.'],
          ['A knowledge base', 'That supplies knowledge at query time, not a customised model.'],
        ],
      ),
      { goDeeper: [BEDROCK] },
    ),
    piece(
      'The managed workflow',
      [
        P('All three follow the same operational shape, which is worth knowing because each stage has a cost and a decision in it.'),
        FLOW(['Prepare data in the required format, in storage'], ['Create a customisation job'], ['A custom model is produced'], ['Buy provisioned throughput to serve it'], ['Evaluate before switching traffic']),
        TABLE(
          ['Stage', 'What to watch'],
          ['Data preparation', 'Format, quality, deduplication, and a held-back test set'],
          ['The training job', 'A one-off cost, and hyperparameters to choose'],
          ['The resulting model', 'It is yours, in your account, and it does not change under you'],
          ['Serving', 'Custom models typically need provisioned throughput, charged by the hour'],
          ['Evaluation', 'Against the base model with your best prompt, on the same test set'],
        ),
        P('That fourth row is the one that surprises people: **a custom model usually cannot be called on demand**. You buy dedicated capacity to serve it, which turns a per-token cost into an hourly one.'),
      ],
      mc(
        'q2',
        'Why can a custom model be much more expensive to serve than an on-demand base model at low volume?',
        ['It typically requires provisioned throughput, charged by the hour whether you use it or not', 'An hourly commitment is poor value for sparse traffic.'],
        [
          ['Custom models use more tokens per answer', 'Token use depends on the prompt and answer, not on customisation.'],
          ['Training is charged again on every call', 'Training is a one-off job cost.'],
          ['Custom models are priced at a penalty rate per token', 'The difference is the capacity model, not a penalty.'],
        ],
      ),
    ),
    piece(
      'Do the arithmetic before committing',
      [
        P('Because serving shifts from per-token to per-hour, the break-even depends entirely on volume. This is a calculation to do **before** starting a customisation project, not after.'),
      ],
      predict(
        'q3',
        'Provisioned capacity costs $25 an hour. On-demand calls cost $0.02 each. What does this print for the daily provisioned cost, and the number of daily calls at which on-demand becomes more expensive?',
        'hourly, per_call = 25, 0.02\ndaily = hourly * 24\nprint(daily, round(daily / per_call))',
        ['600 30000', 'Six hundred a day for dedicated capacity, which only beats on-demand above about 30,000 calls a day. Below that, the base model on demand is cheaper, however good the custom model is.'],
        [
          ['25 1250', 'The daily cost is 24 hours of capacity.'],
          ['600 12000', 'Divide the daily capacity cost by the per-call price.'],
          ['600 600', 'The break-even is a call count, not a cost.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Data preparation is still the work',
      [
        P('The managed service runs the training. It does not write your data, and that remains where the quality and the effort live. Everything from the fine-tuning data lesson applies unchanged: consistency, diversity, a format matching production, deduplication, a held-back test set, and no personal data you are not allowed to train on.'),
        TABLE(
          ['Requirement', 'Why'],
          ['One consistent output specification', 'The model copies the pattern you supply, inconsistencies included'],
          ['Diversity over volume', 'Near-duplicates teach less than varied examples'],
          ['The production prompt format', 'A mismatch at serving time wastes the whole exercise'],
          ['Deduplication before splitting', 'Otherwise the test set leaks into training'],
          ['No data you may not train on', 'What enters the weights cannot be deleted later'],
        ),
        NOTE('That last point has a sharper edge on a cloud platform: the custom model is an artefact in your account. If it absorbed data it should not have, deleting the source does not undo it, and the model itself must be destroyed.'),
      ],
      mc(
        'q4',
        'Personal data that should not have been used appears in a fine-tuning dataset. What must happen?',
        ['Delete the custom model as well as the data, because what entered the weights cannot be removed from them', 'The model is itself a copy of the training signal.'],
        [
          ['Delete the source data only', 'The weights would still carry what they learned.'],
          ['Add an instruction telling the model not to reveal it', 'An instruction does not remove information from the weights.'],
          ['Retrain with a lower learning rate', 'That would still train on the same data.'],
        ],
      ),
    ),
    piece(
      'Evaluate against the honest baseline',
      [
        P('The comparison that matters is not "is the custom model good?" but **"is it better than the base model with a good prompt, and better than retrieval, by enough to justify the cost?"**. That means the same test set, the same scoring, and the baselines run properly rather than carelessly.'),
        FLOW(['Base model + best prompt'], ['Base model + few-shot examples'], ['Base model + retrieval'], ['Custom model'], ['Compare on one test set, with cost']),
        TABLE(
          ['Result', 'Decision'],
          ['Custom model clearly better, volume high', 'Adopt it, and keep the pipeline to retrain'],
          ['Marginally better, volume low', 'Stay on the base model: the serving cost outweighs it'],
          ['Better on target tasks, worse elsewhere', 'Check for catastrophic forgetting with a regression set'],
          ['No better', 'The data, not the service, is the problem'],
        ),
      ],
      mc(
        'q5',
        'A custom model scores 0.88 against the base model\'s 0.86 with a good prompt, at 2,000 calls a day. What is the sensible decision?',
        ['Stay with the base model: two points of quality does not justify hourly provisioned capacity at that volume', 'The economics decide when the quality difference is small.'],
        [
          ['Adopt the custom model, since it scores higher', 'The serving cost at 2,000 calls a day would dominate the benefit.'],
          ['Retrain with ten times more data immediately', 'Not without evidence that data volume is the limiting factor.'],
          ['Serve both and alternate', 'That pays for the capacity and adds inconsistency.'],
        ],
      ),
    ),
    piece(
      'Maintenance: a custom model is an asset',
      [
        P('Finally, remember that a custom model is something you now **own and maintain**. It does not improve when the provider releases a better base model, and it will eventually be built on a base that is deprecated. Record what produced it, and expect to repeat the process.'),
        TABLE(
          ['Record', 'Why'],
          ['The base model and version', 'The custom model is tied to it'],
          ['The dataset version and build script', 'To reproduce or extend it'],
          ['Hyperparameters and the job configuration', 'To repeat a good run'],
          ['Evaluation results, target and regression', 'To judge whether the next run is better'],
          ['The serving configuration', 'Because quality and cost depend on it'],
        ),
        NOTE('The trap to avoid: a custom model that outperformed its base model two years ago, still in production, now beaten by the current base model with a good prompt. Re-run the comparison periodically.'),
      ],
      mc(
        'q6',
        'Why re-run the base-versus-custom comparison periodically?',
        ['Base models improve, so a custom model that once won may now be beaten by the current base model with a good prompt', 'The baseline moves even when your model does not.'],
        [
          ['Custom models degrade over time', 'The weights do not change by themselves.'],
          ['Evaluation sets expire', 'They should be maintained, which is a different matter.'],
          ['The provider retrains your model automatically', 'It does not.'],
        ],
      ),
      { goDeeper: [SAMPLES, PEFT] },
    ),
  ],
  summary: [
    'Managed customisation offers fine-tuning (labelled examples), continued pretraining (domain text) and distillation (a small model imitating a larger one).',
    'The workflow is prepare data, run a job, get a custom model, buy provisioned throughput to serve it, and evaluate, which shifts serving cost from per-token to per-hour.',
    'Do the break-even arithmetic before starting, and remember that data preparation remains the real work, with personal data impossible to remove from weights.',
    'Compare against the base model with a good prompt and with retrieval, keep a regression set, and re-run the comparison periodically because base models improve.',
  ],
  goDeeper: [BEDROCK, SAMPLES, PEFT],
})
