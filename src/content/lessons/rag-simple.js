import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const SURVEY = { label: 'Gao et al. 2023: Retrieval-Augmented Generation for LLMs, a survey (PDF in your folder)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' }
const NOTEBOOK = { label: 'RAG_Techniques: simple RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/simple_rag.ipynb' }
const LEWIS = { label: 'Lewis et al. 2020: Retrieval-Augmented Generation (original paper)', url: 'https://arxiv.org/abs/2005.11401' }

export default lesson({
  id: 'rag-simple',
  title: 'Simple RAG, end to end',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'The problem RAG solves',
      [
        P('A language model does not know your company\'s documents, yesterday\'s news, or a private database, and it will confidently guess if you ask. **Retrieval-augmented generation (RAG)** fixes this without retraining: at question time, your system **searches your own documents**, pastes the **most relevant passages** into the prompt, and asks the model to answer **from them**.'),
        TABLE(
          ['Without RAG', 'With RAG'],
          ['Answers from memory, so it may hallucinate', 'Answers from supplied passages, which can be cited'],
          ['Knowledge frozen at the training cutoff', 'Knowledge as fresh as your index'],
          ['No knowledge of private data', 'Works over your own documents'],
          ['Updating means retraining', 'Updating means re-indexing a document'],
        ),
      ],
      mc(
        'q1',
        'Why is RAG often preferred over retraining a model when the knowledge base changes weekly?',
        ['Updating means re-indexing the changed documents, which is far cheaper and faster than retraining a model', 'The knowledge lives in the index, not in the weights.'],
        [
          ['RAG makes the model larger', 'It does not change the model.'],
          ['RAG removes the need for documents', 'RAG is built on documents.'],
          ['RAG makes the model immune to mistakes', 'It reduces hallucinations, but does not remove them.'],
        ],
      ),
      { goDeeper: [LEWIS, SURVEY, NOTEBOOK] },
    ),
    piece(
      'Two phases: indexing and answering',
      [
        P('A RAG system has two phases that run at different times:'),
        FLOW(['Indexing (offline)', 'load, split into chunks, embed, store'], ['Answering (online)', 'embed the question, retrieve, build the prompt, generate']),
        TABLE(
          ['Phase', 'Steps'],
          ['Indexing', '1. Load documents. 2. Split them into chunks. 3. Embed each chunk. 4. Store the vectors with the text and metadata.'],
          ['Answering', '1. Embed the question. 2. Find the nearest chunks. 3. Put them in a prompt. 4. The model answers from them.'],
        ),
      ],
      arrange(
        'q2',
        'Put the answering phase of a simple RAG system in order.',
        [
          [0, 'Embed the user\'s question'],
          [0, 'Search the vector store for the nearest chunks'],
          [0, 'Build a prompt with the chunks and the question'],
          [0, 'Ask the language model to answer using only that context'],
          [0, 'Return the answer (with sources)'],
        ],
        {
          solution: 'Embed the question, search, build the prompt, generate, return',
          correct: 'Yes. The question must be embedded before it can be searched, and the prompt can only be built once the chunks are found.',
          wrong: 'Work from the question towards the answer. You need a vector before you can search, and chunks before you can fill the prompt.',
        },
      ),
    ),
    piece(
      'The prompt template',
      [
        P('The final step is just a prompt. A reliable template tells the model to use **only** the context, to say when the answer is missing, and to cite the sources. The retrieved chunks go in labelled blocks.'),
        CODE('Answer the question using only the context below.\nIf the context does not contain the answer, say "I could not find that in the documents."\nCite the source ids you used, like [2].\n\n<context>\n[1] (policy.pdf, p.3) Refunds are available within 14 days...\n[2] (faq.md) Opened items cannot be returned...\n</context>\n\nQuestion: {question}'),
      ],
      predict(
        'q3',
        'What does this print for the context block built from two retrieved chunks?',
        'chunks = [("policy.pdf", "Refunds within 14 days."), ("faq.md", "Opened items are excluded.")]\nblock = "\\n".join(f"[{i}] ({src}) {text}" for i, (src, text) in enumerate(chunks, start=1))\nprint(block)',
        ['[1] (policy.pdf) Refunds within 14 days.\n[2] (faq.md) Opened items are excluded.', 'Each chunk gets a number starting at 1, its source and its text, so the model can cite [1] or [2].'],
        [
          ['[0] (policy.pdf) Refunds within 14 days.\n[1] (faq.md) Opened items are excluded.', 'The numbering starts at 1 because of `start=1`.'],
          ['Refunds within 14 days. Opened items are excluded.', 'This has no ids or sources, so nothing can be cited.'],
          ['policy.pdf\nfaq.md', 'The text of the chunks is part of each line.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A tiny retriever in code',
      [
        P('To see the idea in the smallest form, here retrieval is just finding the chunk whose vector is most similar to the question\'s vector. Real systems do exactly this, with high-dimensional vectors and an index.'),
      ],
      predict(
        'q4',
        'These are toy 2-D vectors. Which chunk is retrieved for the question? What does this print?',
        'chunks = {"refund policy": (1.0, 0.1), "office hours": (0.0, 1.0), "shipping times": (0.3, 0.7)}\nquestion = (0.9, 0.2)\ndot = lambda a, b: a[0] * b[0] + a[1] * b[1]\nprint(max(chunks, key=lambda k: dot(chunks[k], question)))',
        ['refund policy', 'The dot products are 0.92 for refund policy, 0.2 for office hours and 0.41 for shipping times. The refund policy chunk is the closest.'],
        [
          ['office hours', 'That chunk has the lowest score (0.2).'],
          ['shipping times', 'That scores 0.41, which is below the refund policy chunk.'],
          ['question', 'The question is the thing being searched with, not a stored chunk.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where simple RAG fails',
      [
        P('Simple RAG works surprisingly well, and fails in predictable ways. Knowing them tells you what the next lessons fix:'),
        TABLE(
          ['Failure', 'Cause', 'Fix covered later'],
          ['The answer is in the corpus but was not retrieved', 'Poor chunks, a weak query, or a weak ranking', 'Chunking, query transformation, hybrid search, reranking'],
          ['The right chunk is retrieved but buried among noise', 'Too many or too long chunks', 'Reranking, compression'],
          ['The model ignores the context and guesses', 'Weak instructions or a conflict with its memory', 'Better prompts, citations, checks'],
          ['The question needs several documents or a whole-corpus view', 'One-shot top-k cannot do it', 'GraphRAG, multi-step and agentic RAG'],
          ['You cannot tell if it works', 'No evaluation', 'The RAG evaluation topic'],
        ),
      ],
      mc(
        'q5',
        'Users report that the assistant says "I could not find that", though the answer is in a document. Which part should you investigate first?',
        ['Retrieval: check whether the right chunk was returned at all for that question', 'If the chunk was never retrieved, the model cannot use it.'],
        [
          ['The model\'s temperature', 'A "not found" reply points at what was retrieved, not at randomness.'],
          ['The colour of the user interface', 'That does not affect retrieval.'],
          ['The number of users', 'This is a quality problem for a single question.'],
        ],
      ),
    ),
    piece(
      'Return the sources',
      [
        P('Always return the **sources** with the answer: document, page or section, and a link where possible. Citations let users verify, build trust, and give you a way to **debug**: when an answer is wrong, you can see which chunks the model was given. Store the chunk id and the retrieval score in your logs for every answer.'),
        NOTE('If the chunks shown to the model and the citations shown to the user can differ, you will have confusing bugs. Build both from the same list.'),
      ],
      mc(
        'q6',
        'Why should a RAG answer include the sources it used?',
        ['Users can verify the answer, and developers can see which chunks led to a wrong answer', 'Traceability builds trust and speeds up debugging.'],
        [
          ['Sources make the model answer faster', 'They do not change speed.'],
          ['Sources remove the need for retrieval', 'They are the result of retrieval.'],
          ['Sources guarantee that the answer is correct', 'They make mistakes easier to find, but do not guarantee correctness.'],
        ],
      ),
    ),
  ],
  summary: [
    'RAG searches your own documents at question time and gives the best passages to the model, so it answers from them instead of from memory.',
    'Indexing (offline): load, chunk, embed, store. Answering (online): embed the question, retrieve, build the prompt, generate.',
    'The prompt tells the model to use only the context, to say when the answer is missing, and to cite sources.',
    'Simple RAG fails in known ways (missed retrieval, noisy context, ignored context, multi-document questions), which the next lessons address.',
  ],
  goDeeper: [LEWIS, SURVEY, NOTEBOOK],
})
