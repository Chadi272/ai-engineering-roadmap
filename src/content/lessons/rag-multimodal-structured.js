import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const CAPTION = { label: 'RAG_Techniques: multimodal RAG with captioning (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/multi_model_rag_with_captioning.ipynb' }
const COLPALI = { label: 'RAG_Techniques: multimodal RAG with ColPali (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/multi_model_rag_with_colpali.ipynb' }
const CSV_RAG = { label: 'RAG_Techniques: simple CSV RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/simple_csv_rag.ipynb' }
const JSON_RAG = { label: 'RAG_Techniques: JSON RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/json_rag.ipynb' }
const OCR = { label: 'RAG_Techniques: document parsing with OCR (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/document_parsing_with_mistral_ocr.ipynb' }

export default lesson({
  id: 'rag-multimodal-structured',
  title: 'Multimodal and structured-data RAG',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 8,
  pieces: [
    piece(
      'Real documents are not plain text',
      [
        P('Everything so far assumed your corpus is prose. Real company documents are **PDF scans, slide decks, diagrams, screenshots, spreadsheets, invoices and database tables**. A naive text extractor turns a slide into a jumble of fragments, loses the diagram entirely, and flattens a table into unreadable rows. If 30% of the answers live in images and tables, no amount of reranking will find them.'),
        TABLE(
          ['Content', 'What plain text extraction loses'],
          ['A scanned contract', 'Everything, unless OCR runs'],
          ['An architecture diagram', 'The whole meaning: boxes and arrows become stray words'],
          ['A table', 'The link between each value and its row and column'],
          ['A slide deck', 'Reading order, and the grouping of text with its visual'],
        ),
      ],
      mc(
        'q1',
        'Your RAG system over scanned PDFs returns nothing useful, and the index looks almost empty. What is the first thing to check?',
        ['Whether the PDFs are scans with no text layer, so OCR is needed before anything can be indexed', 'No text extracted means no chunks to retrieve.'],
        [
          ['Whether the reranker is strong enough', 'A reranker cannot order chunks that do not exist.'],
          ['Whether the temperature is too low', 'That has nothing to do with indexing.'],
          ['Whether users are asking politely', 'Phrasing cannot recover missing content.'],
        ],
      ),
      { goDeeper: [OCR] },
    ),
    piece(
      'Parsing comes before retrieval',
      [
        P('The **parsing stage** decides the ceiling of your whole system. Good document parsing detects the **layout** (headings, columns, reading order), runs **OCR** on images and scans, keeps **tables as tables** (Markdown or HTML, with their headers), and records **page numbers** for citation. Spend your first effort here: a strong parser plus simple retrieval usually beats a weak parser plus a clever pipeline.'),
        FLOW(['Raw file'], ['Layout detection and OCR'], ['Structured elements: headings, text, tables, images'], ['Chunking that respects them'], ['Index']),
        NOTE('Keep the page number and element type with every chunk. Users trust an answer far more when it says "page 14, table 3".'),
      ],
      mc(
        'q2',
        'Why is document parsing described as setting the ceiling for a RAG system?',
        ['Nothing downstream can retrieve or cite information that parsing failed to extract correctly', 'Every later stage works only on what parsing produced.'],
        [
          ['Because parsing is the slowest step', 'Speed is not the point. Coverage and fidelity are.'],
          ['Because parsers choose the embedding model', 'They do not.'],
          ['Because parsing replaces chunking', 'Chunking still follows, guided by the parsed structure.'],
        ],
      ),
    ),
    piece(
      'Images: caption them, or embed them',
      [
        P('There are two ways to make images searchable. **Captioning**: a vision model writes a text description of each image or chart ("line chart showing monthly outages falling from 12 in January to 3 in June"), and you index that text with your normal pipeline, keeping a link to the image. **Multimodal embeddings**: a model that embeds images and text into **one shared space**, so a text query can match an image directly, with no caption step. Page-image approaches such as ColPali go further and embed whole rendered pages, which preserves layout.'),
        TABLE(
          ['', 'Captioning', 'Multimodal embeddings'],
          ['Extra index', 'Plain text, so your existing stack works', 'A separate vector space for images'],
          ['Indexing cost', 'A vision model call per image', 'One embedding call per image'],
          ['Risk', 'The caption may miss the detail that was asked about', 'Harder to debug, fewer mature tools'],
          ['Citation', 'Caption plus the original image', 'The image or page itself'],
        ),
      ],
      mc(
        'q3',
        'You caption every chart at indexing time, and a user asks about a value the caption does not mention. What happens, and what is a good remedy?',
        ['Retrieval cannot match the missing detail, so also send the original image to a vision-capable model when a captioned chart is retrieved', 'The caption finds the chart, and the image supplies the detail.'],
        [
          ['The caption is automatically rewritten at query time', 'Captions are static unless you regenerate them.'],
          ['Nothing: captions always contain every value', 'A caption is a summary, and will omit details.'],
          ['The chart is deleted from the index', 'It should stay, with the image available.'],
        ],
      ),
      { goDeeper: [CAPTION, COLPALI] },
    ),
    piece(
      'Tables: keep the structure',
      [
        P('A table cut into rows loses its headers, and the numbers become meaningless. Three rules that solve most table problems: keep each table **whole** if it fits, **repeat the header row** in every piece if it must be split, and store it in a **structured text format** (Markdown or HTML) rather than as spaced-out plain text. Adding a one-line description of the table above it ("Per diem rates by country, 2024") makes it far easier to retrieve.'),
        CODE('| Country | Per diem | Currency |\n| --- | --- | --- |\n| Spain | 60 | EUR |\n| Japan | 9000 | JPY |'),
      ],
      fixbug(
        'q4',
        'Answers about a rates table keep citing the wrong country. Find the faulty line, then pick the fix.',
        [
          [0, 'rows = table.splitlines()'],
          [0, 'chunks = [rows[i] for i in range(1, len(rows))]'],
          [0, 'index(chunks)'],
        ],
        2,
        'chunks = [rows[0] + "\\n" + rows[i] for i in range(1, len(rows))]',
        [
          ['chunks = [rows[i] for i in range(0, len(rows))]', 'That adds the header as a chunk of its own, but the data rows still have no headers.'],
          ['chunks = ["".join(rows)]', 'One giant chunk of every row retrieves poorly and may exceed the embedding model\'s input limit.'],
          ['chunks = sorted(rows)', 'Sorting scrambles the table and still loses the headers.'],
        ],
        {
          lineWhy: { 1: 'Splitting the table into lines is a reasonable start.', 3: 'Indexing the chunks is fine. What each chunk contains is the problem.' },
          correct: 'Each data row was indexed without its header row, so "60" had no column name attached. Prepending the header to every row keeps each chunk self-describing.',
          verify: [{ py: 'table = "| Country | Per diem |\\n| Spain | 60 |\\n| Japan | 9000 |"\nrows = table.splitlines()\nchunks = [rows[0] + "\\n" + rows[i] for i in range(1, len(rows))]\nprint(len(chunks), "Country" in chunks[1])', expect: '2 True' }],
        },
      ),
    ),
    piece(
      'Numbers belong in a query, not a vector',
      [
        P('For genuinely **structured data** (a database table, a CSV of transactions), semantic search is the wrong tool. "What was our total refund value in March?" cannot be answered by retrieving similar-looking rows: it needs **aggregation**. The right pattern is **text to query**: the model writes SQL (or a filter expression), your code **runs** it, and the **result** goes back to the model to put into words.'),
        FLOW(['Question'], ['Model writes SQL against a known schema'], ['Your code validates and runs it'], ['Rows returned'], ['Model writes the answer from those rows']),
        P('Guardrails are essential: give the model the **schema only**, allow **read-only** queries, apply a **row limit** and a **timeout**, and never interpolate the model\'s text into a query that can modify data.'),
      ],
      predict(
        'q5',
        'A text-to-SQL step produced this query against a refunds table. What does this print?',
        'import sqlite3\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE refunds (month TEXT, amount REAL)")\ncon.executemany("INSERT INTO refunds VALUES (?, ?)", [("March", 120.5), ("March", 79.5), ("April", 40.0)])\nprint(con.execute("SELECT SUM(amount) FROM refunds WHERE month = \'March\'").fetchone()[0])',
        ['200.0', 'The two March refunds add up to 200.0. A retrieval system would have had to find and add the rows itself, which it cannot reliably do.'],
        [
          ['240.0', 'The April row is excluded by the WHERE clause.'],
          ['120.5', 'That is only the first March row. SUM adds both.'],
          ['2', 'That would be COUNT. The query sums the amounts.'],
        ],
        { py: true },
      ),
      { goDeeper: [CSV_RAG, JSON_RAG] },
    ),
    piece(
      'Routing by content type',
      [
        P('A system with documents, images and databases needs a **router**: classify what the question needs, and send it to the right retriever. A question about a policy goes to the text index, one about a chart goes to the image index, and one asking for a total goes to text-to-SQL. The router is often a small, cheap classification call, and it can send a question to **more than one** retriever and merge the results.'),
        TABLE(
          ['Question', 'Route'],
          ['"What does our refund policy say?"', 'Text index'],
          ['"What does the outage trend chart show?"', 'Image or page index'],
          ['"How many refunds last quarter?"', 'Text to SQL'],
          ['"Summarise refunds and explain the policy"', 'Both SQL and text, then merge'],
        ),
        NOTE('Tell the user which source an answer came from. "From the policy document, page 4" and "computed from the refunds table" are very different claims, and users should be able to tell them apart.'),
      ],
      mc(
        'q6',
        'A user asks "How many support tickets did we close last month, and what were the common causes?" What is the right design?',
        ['Route it to both: SQL for the count, and text retrieval over ticket notes for the causes, then combine them in one answer', 'The question has a numeric part and a thematic part, each best served by a different retriever.'],
        [
          ['Semantic search alone over ticket text', 'It cannot produce a reliable count.'],
          ['SQL alone', 'A count does not explain the causes.'],
          ['Ask the model to estimate both from memory', 'It has no access to your tickets.'],
        ],
      ),
    ),
  ],
  summary: [
    'Real corpora contain scans, diagrams, slides, tables and databases. Parsing quality sets the ceiling for the whole system.',
    'Make images searchable by captioning them with a vision model, or with multimodal or page-level embeddings, and keep the original image for detail questions.',
    'Keep tables whole, repeat header rows when splitting, and store them in Markdown or HTML with a describing line.',
    'For structured data, use text to query (SQL) with read-only guardrails, and route each question to the retriever that fits, telling the user which source answered.',
  ],
  goDeeper: [OCR, CAPTION, COLPALI, CSV_RAG, JSON_RAG],
})
