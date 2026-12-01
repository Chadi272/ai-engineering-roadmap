import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const QT = { label: 'RAG_Techniques: query transformations (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/query_transformations.ipynb' }
const HYDE = { label: 'RAG_Techniques: HyDE, hypothetical document embeddings (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/HyDe_Hypothetical_Document_Embedding.ipynb' }
const HYPE = { label: 'RAG_Techniques: HyPE, hypothetical prompt embeddings (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/HyPE_Hypothetical_Prompt_Embeddings.ipynb' }
const SURVEY = { label: 'Gao et al. 2023: RAG survey (PDF in your folder)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' }

export default lesson({
  id: 'rag-query-transform',
  title: 'Query transformation and HyDE',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'The question is often the weak link',
      [
        P('Simple RAG embeds the user\'s question exactly as typed. But real questions are short, vague, full of pronouns, or written in words that never appear in the documents. A user types "and the EU one?", or "is it covered?", or "cheapest plan" when the documents say "lowest monthly subscription fee". The chunks are there, but the **query vector points at the wrong place**.'),
        P('**Query transformation** means rewriting the question before searching. The user still sees their own question. Your pipeline searches with something better.'),
        FLOW(['User question'], ['Rewrite or expand it'], ['Search with the new query (or queries)'], ['Retrieve'], ['Answer the original question']),
      ],
      mc(
        'q1',
        'A user asks "is it covered?" as a follow-up. Why does embedding that text alone retrieve badly?',
        ['The question carries no subject: "it" refers to something earlier in the conversation, so the vector describes almost nothing', 'The query has to be made self-contained before it can match the right chunks.'],
        [
          ['The question is grammatically wrong', 'It is fine English. The problem is the missing referent.'],
          ['Short questions cannot be embedded', 'They can. This one simply lacks the needed information.'],
          ['The embedding model needs at least 50 words', 'There is no such requirement.'],
        ],
      ),
      { goDeeper: [QT, SURVEY] },
    ),
    piece(
      'Rewriting: make it standalone',
      [
        P('The most valuable transformation in a chat product is **contextual rewriting** (also called query condensation): give a small, cheap model the recent conversation plus the new message, and ask it for a **single self-contained question**. "And the EU one?" becomes "What is the refund policy for EU customers?"'),
        CODE('Rewrite the user\'s latest message as a standalone search query.\nUse the conversation only to fill in what the message leaves out.\nReturn the query and nothing else.\n\n<conversation>\n{history}\n</conversation>\n\nLatest message: {message}'),
        NOTE('Do this with a small fast model, and keep the original question for the final answering prompt. Rewriting is for retrieval, not for replacing what the user said.'),
      ],
      mc(
        'q2',
        'Which part of your pipeline should use the rewritten query?',
        ['Only the retrieval step. The answering prompt still shows the user\'s real question and the conversation', 'Rewriting fixes search. The answer should respond to what the user actually asked.'],
        [
          ['Everything, and the original question can be discarded', 'A rewrite can drift from the user\'s intent, so keep the original for answering.'],
          ['Only the answering step', 'The problem being solved is retrieval.'],
          ['Neither: the rewrite is only for logging', 'It is used to search.'],
        ],
      ),
    ),
    piece(
      'Expansion: search several ways at once',
      [
        P('A second family generates **multiple queries** from one question, searches with all of them, and merges the results. **Multi-query** writes several paraphrases. **Decomposition** splits a multi-part question into sub-questions ("Compare the refund and warranty rules" becomes two searches). **Step-back prompting** asks a more general question first ("What governs returns at all?"), which is useful when the specific wording is too narrow to match anything.'),
        TABLE(
          ['Technique', 'From one question you get', 'Good for'],
          ['Multi-query', '3-5 paraphrases', 'Wording mismatch'],
          ['Decomposition', 'One search per part', 'Questions with several parts'],
          ['Step-back', 'A broader question', 'Very specific wording with no direct match'],
        ),
      ],
      predict(
        'q3',
        'Three generated queries each return 5 chunk ids. After merging, duplicates are removed. What does this print for the number of unique candidates?',
        'results = [\n    [1, 2, 3, 4, 5],\n    [3, 4, 6, 7, 8],\n    [1, 6, 9, 10, 11],\n]\nunique = set()\nfor r in results:\n    unique.update(r)\nprint(len(unique))',
        ['11', 'The three lists hold 15 ids, but 1, 3, 4 and 6 repeat, so 11 distinct chunks go forward to reranking.'],
        [
          ['15', 'Duplicates are removed by the set, and four ids appear more than once.'],
          ['5', 'That is the size of a single result list.'],
          ['3', 'That is the number of queries, not of candidates.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'HyDE: search with a fake answer',
      [
        P('**HyDE** (hypothetical document embeddings) inverts the problem. Questions and documents are written differently: a question is short and interrogative, a document is a long statement. So instead of embedding the question, you ask a language model to **write the answer it imagines**, even if that answer is partly wrong, and **embed that**. The fake answer looks like a document, so it lands much closer to the real documents in the embedding space.'),
        FLOW(['Question'], ['Model writes a hypothetical answer'], ['Embed the hypothetical answer'], ['Search with that vector'], ['Retrieve real chunks']),
        P('The invented facts do not matter. Only the **shape and vocabulary** of the text are used, and the retrieved chunks are the real ones.'),
      ],
      mc(
        'q4',
        'Why does HyDE work, even when the hypothetical answer contains invented facts?',
        ['The hypothetical text is only used as a search vector, and it resembles a document far more than a question does, so it retrieves real documents better', 'Nothing from the hypothetical answer reaches the user.'],
        [
          ['Because the invented facts are usually correct', 'They often are not, and HyDE does not rely on them.'],
          ['Because it skips the embedding model', 'It uses the embedding model on the hypothetical text.'],
          ['Because it adds the fake answer to the knowledge base', 'It is never stored. It is a throwaway query vector.'],
        ],
      ),
      { goDeeper: [HYDE] },
    ),
    piece(
      'HyPE: move the work to indexing time',
      [
        P('HyDE costs an extra model call on **every query**, which adds latency. **HyPE** (hypothetical prompt embeddings) does the mirror trick at **indexing time**: for each chunk, generate the **questions that chunk would answer**, and embed those. Now you are matching question against question, which is a fair comparison, and query time stays fast.'),
        TABLE(
          ['', 'HyDE', 'HyPE'],
          ['Extra model calls', 'One per query', 'Several per chunk, once at indexing'],
          ['Query latency', 'Higher', 'Unchanged'],
          ['Indexing cost', 'Unchanged', 'Higher'],
          ['Matches', 'Fake document against real documents', 'Real question against generated questions'],
        ),
      ],
      mc(
        'q5',
        'Your corpus is stable, but query latency must stay low. Which approach fits better?',
        ['HyPE, because the extra generation happens once at indexing time and queries stay fast', 'Pay once at indexing when documents rarely change.'],
        [
          ['HyDE, because it adds a model call to every query', 'That is exactly the latency you want to avoid.'],
          ['Neither can work on a stable corpus', 'A stable corpus is the ideal case for HyPE.'],
          ['Both add the same query latency', 'HyPE adds none at query time.'],
        ],
      ),
      { goDeeper: [HYPE] },
    ),
    piece(
      'Cost, risk and when to use them',
      [
        P('Every transformation costs something: extra model calls, extra searches, extra latency, and a new way to fail. A bad rewrite can **lose** the user\'s intent, and multi-query can flood the reranker with near-duplicates. Sensible order of adoption:'),
        TABLE(
          ['Symptom', 'Try first'],
          ['Follow-up questions retrieve nothing', 'Contextual rewriting (almost always worth it in chat)'],
          ['Users and documents use different vocabulary', 'Multi-query, or HyDE/HyPE'],
          ['Questions have several parts', 'Decomposition'],
          ['Very specific queries match nothing', 'Step-back'],
        ),
        NOTE('Log the original question, every generated query, and what each retrieved. Without that, a retrieval bug in a transformed pipeline is almost impossible to diagnose.'),
      ],
      mc(
        'q6',
        'After adding multi-query expansion, retrieval quality drops slightly and cost triples. What is the right response?',
        ['Measure it on your evaluation set, and remove or narrow the transformation if it does not pay for itself', 'A technique is only worth its cost if the measurements say so.'],
        [
          ['Keep it because it is a recommended technique', 'Recommendations are a starting point, not a result on your data.'],
          ['Add two more transformations on top', 'That compounds the cost without diagnosing the problem.'],
          ['Stop measuring, since the pipeline is now advanced', 'Measurement matters more as a pipeline grows.'],
        ],
      ),
    ),
  ],
  summary: [
    'Query transformation rewrites or expands the question before searching, while the user still sees their own question.',
    'Contextual rewriting makes follow-up questions standalone, and is the highest-value transformation in a chat product.',
    'Multi-query, decomposition and step-back search several ways and merge the unique results.',
    'HyDE embeds a hypothetical answer so the query looks like a document. HyPE generates questions per chunk at indexing time, keeping queries fast.',
  ],
  goDeeper: [QT, HYDE, HYPE, SURVEY],
})
