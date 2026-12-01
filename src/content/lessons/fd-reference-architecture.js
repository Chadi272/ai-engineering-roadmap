import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece } from '../kit.js'

const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }
const BASELINE = { label: 'Azure security baseline for Microsoft Foundry', url: 'https://learn.microsoft.com/en-us/security/benchmark/azure/baselines/azure-ai-foundry-security-baseline' }

export default lesson({
  id: 'fd-reference-architecture',
  title: 'A reference architecture',
  module: 'cloud',
  topic: 'foundry',
  minutes: 8,
  pieces: [
    piece(
      'The whole system, once',
      [
        P('This lesson assembles everything in the course into one picture: an enterprise RAG application with an agent, deployed properly. Nothing here is new. The value is seeing how the pieces connect, and which lesson each piece came from.'),
        FLOW(['User, authenticated'], ['Your application', 'web or API'], ['Retrieval', 'search index, filtered by identity'], ['Model or agent', 'Foundry deployment'], ['Response with citations'], ['Logs, traces, evaluation']),
        TABLE(
          ['Layer', 'Component', 'From which lesson'],
          ['Identity', 'User sign-in, and group membership', 'Identity and access'],
          ['Application', 'Your API or web app, holding prompts and policy', 'Prompt engineering, workflows'],
          ['Retrieval', 'A search index with per-chunk access metadata', 'RAG, hybrid search, filtering'],
          ['Inference', 'Model deployments, or a hosted agent', 'Deployments, agents'],
          ['Safety', 'Content filtering, guardrails, your own checks', 'Content filtering, injection'],
          ['Data', 'Documents in storage, with an indexing pipeline', 'Chunking, ingestion'],
          ['Operations', 'Tracing, metrics, cost attribution, evaluation', 'Observability, RAG evaluation'],
        ),
      ],
      mc(
        'q1',
        'What is the purpose of a reference architecture?',
        ['To show how the pieces connect in a complete system, so each decision can be seen in context rather than in isolation', 'Integration is what a reference architecture teaches.'],
        [
          ['To prescribe the only valid design', 'It is a starting point to adapt.'],
          ['To replace the need to understand the components', 'It assumes you understand them.'],
          ['To list every Azure service available', 'It shows a coherent subset.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
    piece(
      'The request path, step by step',
      [
        P('Follow one question through the system. Every step is a decision you have studied, and the order matters: notice that **authentication and filtering come before retrieval**, and that nothing irreversible happens without a gate.'),
      ],
      arrange(
        'q2',
        'Put the steps of a request in the correct order.',
        [
          [0, 'The user is authenticated, and their groups are resolved'],
          [0, 'The question is rewritten into a standalone query'],
          [0, 'The search index is queried, filtered by the user\'s groups'],
          [0, 'Candidates are reranked and the best few are selected'],
          [0, 'The prompt is assembled from a template with the context'],
          [0, 'The model answers, grounded, with citations'],
          [0, 'The answer is validated, then returned and logged'],
        ],
        {
          solution: 'Authenticate, rewrite, filtered search, rerank, assemble prompt, generate, validate and log',
          correct: 'Yes. Identity is resolved before retrieval so the filter can be applied, and validation and logging happen before the answer is trusted and after it is produced.',
          wrong: 'Identity must be known before the filtered search, the query must be rewritten before searching, and the prompt can only be assembled once the context is chosen.',
        },
      ),
    ),
    piece(
      'The ingestion path, which runs separately',
      [
        P('The second, slower loop. Documents arrive, are parsed, chunked, embedded and indexed, with their **access metadata attached at indexing time**. It runs on a schedule or on change, and it is where most of the quality of the whole system is decided.'),
        FLOW(['Documents in storage'], ['Parse: layout, OCR, tables'], ['Chunk: structure-aware, with headers'], ['Embed, with the chosen model'], ['Index, with access metadata'], ['Monitor freshness and failures']),
        TABLE(
          ['Ingestion decision', 'Consequence if wrong'],
          ['Parsing quality', 'Content that cannot be retrieved at all'],
          ['Chunking strategy', 'Precise matching, or none'],
          ['Access metadata per chunk', 'Permission filtering is impossible without it'],
          ['Embedding model and version', 'Changing it means re-indexing everything'],
          ['Deletion propagation', 'The assistant quotes deleted documents'],
          ['Schedule and monitoring', 'Silent staleness'],
        ),
      ],
      mc(
        'q3',
        'Why must access metadata be attached during ingestion rather than at query time?',
        ['The filter at query time can only use metadata that is already on the chunk, so if it was never indexed, permission filtering is impossible', 'You cannot filter on information the index does not hold.'],
        [
          ['Query time is too slow for metadata', 'Speed is not the constraint.'],
          ['Metadata cannot be added at query time for any reason', 'The filter is applied then: the data must exist by then.'],
          ['It is only needed for cost reporting', 'It is the basis of access control.'],
        ],
      ),
      { goDeeper: [DEMO] },
    ),
    piece(
      'The surrounding platform concerns',
      [
        P('Around both paths sit the concerns that make it an enterprise system rather than a demo. Each is a platform-level decision from the earlier lessons.'),
        TABLE(
          ['Concern', 'Implementation'],
          ['Identity', 'Managed identity for services, user sign-in for people, no keys'],
          ['Networking', 'Private endpoints, restricted access, no public exposure'],
          ['Secrets', 'A secret store, injected at run time, never in source or images'],
          ['Environments', 'Separate resources for dev, test and production'],
          ['Infrastructure', 'Defined as code, reviewed and reproducible'],
          ['Cost', 'Tagged per-request token logging, budgets, alerts'],
          ['Safety', 'Content filtering, plus your own input and output checks'],
          ['Evaluation', 'A versioned set, run before every release'],
        ),
        NOTE('None of these is optional in a regulated organisation, and all of them are far cheaper to establish at the start than to retrofit after a launch.'),
      ],
      mc(
        'q4',
        'Which of these is cheapest to establish at the beginning and most painful to retrofit?',
        ['Identity, networking and environment separation, because retrofitting them touches every component and every credential', 'Foundations are expensive to change later.'],
        [
          ['The wording of the system prompt', 'That can be changed any time.'],
          ['The choice of reranker', 'A configuration change.'],
          ['The number of retrieved chunks', 'A parameter.'],
        ],
      ),
      { goDeeper: [BASELINE] },
    ),
    piece(
      'Where an agent fits, if you need one',
      [
        P('If the application needs an agent, it belongs **inside one step** of an otherwise fixed flow, as the workflows lesson argued. The authentication, retrieval filtering, validation and logging stay in your code, and the agent gets a bounded budget to investigate.'),
        CODE('def answer(question, user):\n    q       = rewrite(question, history)                 # fixed\n    chunks  = search(q, groups=user.groups, k=8)         # fixed, filtered\n    chunks  = rerank(q, chunks)[:4]                      # fixed\n    result  = investigate_agent(q, chunks, max_steps=5)  # bounded agent\n    answer  = validate(result)                           # fixed\n    log(user, q, chunks, answer)                         # fixed\n    return answer'),
        TABLE(
          ['Stays in your code', 'Inside the agent'],
          ['Authentication and access filtering', 'Choosing which tool to use next'],
          ['Query rewriting and reranking', 'Deciding when it has enough'],
          ['Validation and logging', 'Composing the findings'],
          ['Limits and approval gates', 'Nothing irreversible'],
        ),
      ],
      mc(
        'q5',
        'Why keep access filtering outside the agent rather than giving the agent a search tool that takes a group parameter?',
        ['The agent could then be persuaded to pass different groups, so filtering must be bound to the authenticated session outside the loop', 'A parameter is something an injected instruction can change.'],
        [
          ['Agents cannot call search tools', 'They can.'],
          ['Filtering is slower inside an agent', 'Speed is not the issue.'],
          ['Group names are secret', 'The problem is who chooses them.'],
        ],
      ),
    ),
    piece(
      'What makes it production rather than a demo',
      [
        P('A final checklist. A demo and a production system can look identical in a screenshot, and differ in all of these. Each line is a lesson from this course.'),
        TABLE(
          ['Production requires', 'Lesson'],
          ['An evaluation set, run before every release', 'RAG evaluation, evaluation gates'],
          ['Per-request traces with model and prompt versions', 'Observability'],
          ['Cost attribution and budgets with alerts', 'Cost control'],
          ['Access filtering enforced in the data layer', 'Hybrid search and filtering'],
          ['Honest refusal when the answer is absent', 'Hallucination, grounding'],
          ['Approval for irreversible actions', 'Human-in-the-loop'],
          ['Infrastructure and prompts in version control', 'Deployment and versioning'],
          ['A tested path for document deletion', 'Operating a vector store'],
          ['Alerts on index freshness', 'Evaluating in production'],
        ),
        NOTE('If you can only do three of these, do the evaluation set, the per-request traces and the access filtering. The first two make every other problem findable, and the third is the one whose failure is unforgivable.'),
      ],
      mc(
        'q6',
        'Of the production requirements, which three would you establish first?',
        ['An evaluation set, per-request tracing, and access filtering in the data layer', 'The first two make problems findable, and the third prevents the worst failure.'],
        [
          ['A larger model, streaming, and a nicer interface', 'None of those makes the system operable or safe.'],
          ['Fine-tuning, a vector database upgrade, and caching', 'All optimisations, none foundational.'],
          ['Multi-agent orchestration, GraphRAG, and distillation', 'Advanced techniques before the basics are in place.'],
        ],
      ),
    ),
  ],
  summary: [
    'A complete system has two paths: the request path (authenticate, rewrite, filtered search, rerank, prompt, generate, validate, log) and the ingestion path (parse, chunk, embed, index with access metadata, monitor).',
    'Access metadata must be attached at ingestion, because a query-time filter can only use metadata the index already holds.',
    'Platform concerns around both paths are identity, networking, secrets, environment separation, infrastructure as code, cost control, safety and evaluation, all cheaper to establish early.',
    'An agent belongs inside one bounded step, with authentication, filtering, validation and limits staying in your code. Establish an evaluation set, tracing and access filtering before anything else.',
  ],
  goDeeper: [ARCH, DEMO, BASELINE],
})
