import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const PURVIEW = { label: 'Microsoft Purview DSPM for AI', url: 'https://learn.microsoft.com/en-us/purview/dspm-for-ai' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }

export default lesson({
  id: 'sg-privacy-pii',
  title: 'Data privacy and personal data',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 8,
  pieces: [
    piece(
      'Where personal data accumulates',
      [
        P('An AI application touches personal data in more places than people expect, and most of them are **new stores you created without thinking of them as stores**. Before any privacy conversation, map them.'),
        TABLE(
          ['Store', 'What ends up there'],
          ['Prompts and conversation history', 'Whatever the user typed, including things you never asked for'],
          ['Retrieved context', 'Personal data from the documents you indexed'],
          ['The search index', 'A second copy of your documents, chunked'],
          ['Embeddings', 'Vectors derived from personal text'],
          ['Traces and logs', 'Prompts, answers, chunk content, user identifiers'],
          ['Evaluation datasets', 'Real user questions, kept deliberately and for a long time'],
          ['Fine-tuning data and the model weights', 'Training examples, irreversibly'],
          ['Caches', 'Questions and answers, often overlooked'],
        ),
        NOTE('The two most commonly forgotten are **traces** and **evaluation datasets**. Both are deliberately long-lived, and both are built from real user content.'),
      ],
      mc(
        'q1',
        'Which two stores of personal data do teams most often forget to account for?',
        ['Traces or logs, and evaluation datasets, because both deliberately keep real user content for a long time', 'They are created for engineering reasons and outlive the conversations.'],
        [
          ['The prompt and the answer', 'Those are obvious and usually considered.'],
          ['The model weights and the documents', 'Both are usually in scope from the start.'],
          ['The user interface and the network', 'Neither is a store of personal data.'],
        ],
      ),
      { goDeeper: [PURVIEW] },
    ),
    piece(
      'Data minimisation, applied concretely',
      [
        P('The strongest privacy control is not to have the data. In an AI system that translates into specific engineering choices, each of which reduces what exists to be leaked, subpoenaed or mishandled.'),
        TABLE(
          ['Choice', 'Effect'],
          ['Retrieve only the chunks needed for this question', 'Less personal data in the prompt'],
          ['Filter by the user\'s permissions at the query', 'Other people\'s data never enters'],
          ['Log chunk ids rather than chunk text', 'Debuggability without content retention'],
          ['Mask identifiers before the model sees them', 'The model processes a placeholder'],
          ['Exclude free-text fields you do not need from the index', 'Fewer surprises in retrieved content'],
          ['Short retention on traces', 'A smaller window of exposure'],
          ['Never train on data you cannot delete', 'No irreversible absorption'],
        ),
        CODE('# mask before the model, restore after, if the answer needs the real value\nmasked, mapping = mask_identifiers(text)      # EMP-004271 -> {ID_1}\nanswer = model(prompt_with(masked))\nanswer = restore(answer, mapping)             # only in your own process'),
      ],
      mc(
        'q2',
        'Why is masking identifiers before the model and restoring them afterwards useful?',
        ['The model and any platform-side storage never see the real values, while the user still gets a useful answer', 'The sensitive value stays inside your process.'],
        [
          ['It improves the model\'s accuracy', 'It may slightly complicate the task.'],
          ['It removes the need for access control', 'Access control is separate and still required.'],
          ['It makes the answer shorter', 'Length is unaffected.'],
        ],
      ),
    ),
    piece(
      'Deletion, and the thing you cannot delete',
      [
        P('A deletion request must reach **every** store you listed. Most are deletable: a document, its chunks, its vectors, a trace, a cache entry, an evaluation example. **Model weights are not.** Anything absorbed into a fine-tuned model cannot be removed from it, which makes training data a one-way decision.'),
        FLOW(['Deletion request'], ['Source documents'], ['Index chunks and vectors'], ['Traces, logs and caches'], ['Evaluation datasets'], ['Fine-tuned models: delete the model itself']),
        TABLE(
          ['Store', 'Deletable?'],
          ['Source documents', 'Yes'],
          ['Index chunks and embeddings', 'Yes, if you kept the source id'],
          ['Traces and caches', 'Yes, with a retention policy'],
          ['Evaluation datasets', 'Yes, if you tracked provenance'],
          ['Fine-tuned model weights', 'No: the model must be retrained or destroyed'],
        ),
        NOTE('This is the decisive argument for keeping personal data in **retrieval** rather than in weights: retrieved data can be deleted, and absorbed data cannot.'),
      ],
      mc(
        'q3',
        'Why does keeping personal data in retrieval rather than in fine-tuning matter for privacy?',
        ['Retrieved data can be deleted from the index and will not appear again, while data absorbed into weights cannot be removed', 'Deletability is the deciding property.'],
        [
          ['Retrieval is more accurate', 'True in general, and not the privacy argument.'],
          ['Fine-tuning is more expensive', 'Cost is not the privacy point.'],
          ['Retrieved data is not personal data', 'It certainly can be.'],
        ],
      ),
    ),
    piece(
      'Purpose, residency and transfer',
      [
        P('Three legal concepts that translate directly into architecture decisions. **Purpose limitation**: data collected for one purpose should not be quietly reused for another, which is exactly what happens when support tickets become training data. **Residency**: where data is processed and stored, which is a region choice, and a reason to read cross-region features carefully. **Transfer**: sending data to a third party, which includes sending prompts to a model provider.'),
        TABLE(
          ['Concept', 'Architecture decision'],
          ['Purpose limitation', 'Do not reuse production content for training or evaluation without a basis'],
          ['Residency', 'Region selection, and whether cross-region inference is allowed'],
          ['Transfer', 'Which provider processes prompts, under what terms'],
          ['Retention', 'How long traces, caches and threads live'],
          ['Access', 'Who in your organisation can read stored prompts'],
        ),
        P('Note the last row. A trace store containing prompts is a store of personal data that your engineers can read. Decide deliberately **who** may read it, and log that access.'),
      ],
      mc(
        'q4',
        'Your team wants to use last year\'s real support conversations as a fine-tuning dataset. What is the first question?',
        ['Whether there is a legal basis to use data collected for support in a new purpose, and whether it can be anonymised first', 'Purpose limitation applies before any technical work.'],
        [
          ['Whether the data is large enough', 'Volume is secondary to lawfulness.'],
          ['Which model to fine-tune', 'Premature.'],
          ['How long training will take', 'Irrelevant to the question.'],
        ],
      ),
      { goDeeper: [NIST] },
    ),
    piece(
      'Detection and classification, as a control',
      [
        P('You cannot protect what you have not found. Platform tooling can **detect and classify** sensitive data: scanning stores, labelling content, and reporting on where personal data is flowing, including into AI applications. Microsoft **Purview** provides this for Microsoft environments, including posture management specifically for AI usage.'),
        TABLE(
          ['Capability', 'Why it helps'],
          ['Discovery and classification of stores', 'Finding the personal data you did not know you indexed'],
          ['Sensitivity labelling', 'Carrying the classification with the content'],
          ['AI-specific posture reporting', 'Seeing which AI applications touch sensitive data'],
          ['Data loss prevention policies', 'Blocking sensitive content leaving by defined routes'],
          ['Audit of access to stored prompts', 'Who read what, and when'],
        ),
        NOTE('Run discovery against your **index and your traces**, not only against your original document stores. The copies are where the surprises are.'),
      ],
      mc(
        'q5',
        'Why run sensitive data discovery against your search index and traces as well as the source documents?',
        ['They are additional copies of the content, created by your pipeline, and often hold data nobody intended to store', 'The copies are stores in their own right.'],
        [
          ['Indexes cannot contain personal data', 'They contain chunks of your documents.'],
          ['Traces are automatically anonymised', 'Only if you made them so.'],
          ['Discovery only works on indexes', 'It applies across stores.'],
        ],
      ),
      { goDeeper: [SECURITY] },
    ),
    piece(
      'Count the exposure',
      [
        P('A closing piece of arithmetic, because privacy decisions are easier to make when the quantity is visible. Retention and sampling are not abstractions: they decide how many people\'s data you are holding.'),
      ],
      predict(
        'q6',
        'You trace 100% of 30,000 daily conversations and keep them for 90 days. What does this print for the stored conversations, and for a design that samples 5% and keeps them 14 days?',
        'daily = 30_000\nfull = daily * 90\nsampled = round(daily * 0.05) * 14\nprint(full, sampled, round(full / sampled, 1))',
        ['2700000 21000 128.6', '2.7 million stored conversations against 21,000: a 129-fold difference in exposure, for a sampled trace that still answers most debugging questions.'],
        [
          ['2700000 210000 12.9', 'Five percent of 30,000 is 1,500 a day, over 14 days.'],
          ['30000 1500 20.0', 'Those are daily figures, not the stored totals.'],
          ['2700000 2700000 1.0', 'Sampling and shorter retention both reduce the total.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'Personal data accumulates in prompts, retrieved context, the index, embeddings, traces, evaluation sets, fine-tuning data, weights and caches. Traces and evaluation sets are the most forgotten.',
    'Minimise: retrieve less, filter by permission, log chunk ids rather than text, mask identifiers, exclude unneeded fields, keep retention short, and never train on data you cannot delete.',
    'Deletion must reach every store, and model weights cannot be unlearned, which is the decisive argument for keeping personal data in retrieval.',
    'Purpose limitation, residency and transfer are architecture decisions; use discovery and classification tooling against your index and traces, and quantify exposure through sampling and retention.',
  ],
  goDeeper: [PURVIEW, SECURITY, NIST],
})
