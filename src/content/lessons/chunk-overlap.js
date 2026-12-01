// Sample lesson: Generative AI > RAG evaluation (chunks and overlap).
// Format: learn a little, then check. Six pieces, each with one exercise type.
const GO_DEEPER = [
  { label: 'Chroma research: evaluating chunking', url: 'https://www.trychroma.com/research/evaluating-chunking' },
  { label: 'RAG_Techniques: choose_chunk_size.ipynb', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/choose_chunk_size.ipynb' },
  { label: 'RetrievalTutorials: 5 Levels of Text Splitting', local: '04_Generative_AI/repos/RetrievalTutorials/tutorials/LevelsOfTextSplitting/5_Levels_Of_Text_Splitting.ipynb' },
]

const CHUNKER = [
  { id: 'c1', text: 'def chunk(text, size, overlap):', indent: 0 },
  { id: 'c2', text: 'step = size - overlap', indent: 1 },
  { id: 'c3', text: 'chunks = []', indent: 1 },
  { id: 'c4', text: 'for start in range(0, len(text), step):', indent: 1 },
  { id: 'c5', text: 'chunks.append(text[start:start + size])', indent: 2 },
  { id: 'c6', text: 'return chunks', indent: 1 },
]

export default {
  id: 'chunk-overlap',
  title: 'Why chunks overlap',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 6,
  pieces: [
    {
      teach: {
        title: 'Documents are cut into chunks',
        blocks: [
          { t: 'p', text: "A RAG system can't hand a whole library of documents to a language model. It first splits every document into smaller pieces called **chunks**, stores them, and later retrieves the few chunks that best match a question." },
          { t: 'p', text: 'Splitting has a cost. Wherever one chunk ends and the next begins, the text is cut in two. If the answer to a question sits across that cut, no single chunk holds all of it.' },
          { t: 'diagram', name: 'boundary' },
          { t: 'p', text: '**Overlap** repeats the end of each chunk at the start of the next one. Text near a boundary then appears together in at least one chunk.' },
        ],
        deepDive: [
          'In the simple RAG notebook in your RAG_Techniques folder, the splitter is set to chunks of 1,000 characters with an overlap of 200, so about one fifth of each chunk repeats. Treat that as a starting point, not a rule: the right values depend on your documents and your questions.',
        ],
        goDeeper: GO_DEEPER,
      },
      exercise: {
        id: 'q1',
        type: 'choice',
        prompt: 'Two sentences belong together: "Refunds are allowed within 30 days." and "Exceptions need manager approval." A chunk boundary falls between them, with no overlap. What can go wrong when someone asks about refunds?',
        options: [
          { id: 'a', text: 'The search can return the first chunk alone, so the model never sees the exception.' },
          { id: 'b', text: 'The embedding model refuses to process text that has been split.' },
          { id: 'c', text: 'The vector database deletes the chunk that holds the exception.' },
          { id: 'd', text: 'The model answers in a different language.' },
        ],
        answer: 'a',
        explain: {
          correct: 'Right. Retrieval works on whole chunks. The chunk about refunds can be retrieved without the exception, and the model then gives a confident but incomplete answer. With overlap, the end of the first chunk is repeated at the start of the second, so both sentences can sit together in one chunk.',
          wrong: {
            b: "Embedding models accept any text. They can't tell where a chunk should have ended. The problem is what each piece contains, not whether it can be processed.",
            c: 'Nothing is deleted: both chunks are stored. The issue is that each one holds only half of the idea.',
            d: "Splitting doesn't change the language. Think about what each chunk contains when the boundary falls in the middle of an idea.",
          },
          wrongDefault: 'Think about what each chunk contains when the boundary falls in the middle of an idea.',
        },
      },
    },
    {
      teach: {
        title: 'Size and overlap decide where chunks start',
        blocks: [
          { t: 'p', text: 'A simple chunker is controlled by two numbers: the chunk **size** and the **overlap**. A new chunk starts every `size - overlap` characters. That gap is called the **step**.' },
          { t: 'p', text: 'Try it with ten letters. Move the sliders and watch which chunks come out.' },
          { t: 'diagram', name: 'explorer' },
          { t: 'callout', text: 'Overlap must be smaller than size. If they were equal, the step would be 0 and the chunker could never move forward.' },
        ],
        deepDive: ["Python's `range()` raises a `ValueError` when the step is 0, so real chunkers check that `overlap < size` before they start."],
      },
      exercise: {
        id: 'q2',
        type: 'snippet',
        prompt: 'Write the line that sets `step`, the distance between the starts of two chunks. Use the variables `size` and `overlap`.',
        placeholder: 'step = ...',
        accept: ['step=size-overlap', 'step=(size-overlap)'],
        solution: 'step = size - overlap',
        hint: 'Each chunk starts `size` minus `overlap` characters after the previous one.',
        nearMiss: [
          { match: /size\+overlap/, text: "That adds the overlap, so each new chunk would start after the previous one ended and the text in between would be skipped. For chunks to overlap, the step must be smaller than `size`." },
          { match: /^step=overlap$/, text: 'The step is how far the start moves each time. That is almost the whole chunk size, not just the overlap.' },
        ],
        explain: {
          correct: 'Yes. With size 4 and overlap 1, chunks start 3 apart, so the last character of each chunk is the first character of the next.',
          wrongDefault: 'Not quite. Chunks should start `size` minus `overlap` characters apart. Check your variable names and the operator.',
        },
      },
    },
    {
      teach: {
        title: 'Reading a chunker',
        blocks: [
          { t: 'p', text: 'Here is the whole function. Read it line by line.' },
          { t: 'code', code: 'def chunk(text, size, overlap):\n    step = size - overlap\n    chunks = []\n    for start in range(0, len(text), step):\n        chunks.append(text[start:start + size])\n    return chunks\n\nprint(chunk("abcdefghij", 4, 1))' },
          { t: 'p', text: '`range(0, len(text), step)` counts start positions: 0, then `step`, then 2 × `step`, and so on. `text[start:start + size]` takes `size` characters from each start. A slice stops at the end of the text if it runs out.' },
        ],
        deepDive: ["The final chunk, 'j', repeats text that is already inside 'ghij'. Real chunkers usually stop as soon as a chunk reaches the end of the text, so they don't produce a redundant tail."],
      },
      exercise: {
        id: 'q3',
        type: 'choice',
        kind: 'predict',
        prompt: 'What does the last line print?',
        options: [
          { id: 'a', text: "['abcd', 'efgh', 'ij']" },
          { id: 'b', text: "['abcd', 'defg', 'ghij', 'j']" },
          { id: 'c', text: "['abcd', 'defg', 'ghij']" },
          { id: 'd', text: "['abc', 'def', 'ghi', 'j']" },
        ],
        mono: true,
        answer: 'b',
        // Run by `npm run check-content`: the model answer is proven, not assumed.
        verify: [
          {
            py: 'def chunk(text, size, overlap):\n    step = size - overlap\n    chunks = []\n    for start in range(0, len(text), step):\n        chunks.append(text[start:start + size])\n    return chunks\nprint(chunk("abcdefghij", 4, 1))',
            expect: "['abcd', 'defg', 'ghij', 'j']",
          },
        ],
        explain: {
          correct: "The step is 4 - 1 = 3, so chunks start at positions 0, 3, 6 and 9. The slices are 'abcd', 'defg', 'ghij' and 'j'. Each chunk repeats the last letter of the one before it.",
          wrong: {
            a: 'That is what you would get with no overlap, where the step is 4. Here the step is 4 - 1 = 3.',
            c: 'Close. Start positions are 0, 3, 6 and 9, and the loop runs all the way to the end of the text, so a final chunk starts at position 9.',
            d: 'The chunks are `size` characters long (4), not `step` (3). The step only decides where each chunk starts.',
          },
          wrongDefault: 'Work out the step first, then list the start positions, then take 4 characters from each.',
        },
      },
    },
    {
      teach: {
        title: 'Slices',
        blocks: [
          { t: 'p', text: 'A slice `text[a:b]` takes the characters from position `a` up to, but not including, position `b`. A chunk that starts at `start` and is `size` characters long therefore ends at `start + size`.' },
          { t: 'code', code: 'text = "abcdefghij"\nprint(text[3:7])   # defg' },
        ],
      },
      exercise: {
        id: 'q4',
        type: 'blank',
        prompt: 'Fill the blank so that every chunk is `size` characters long.',
        code: 'chunks.append(text[start:start + ___])',
        accept: ['size'],
        solution: 'size',
        explain: {
          correct: 'Yes. The slice ends `size` characters after `start`.',
          wrongDefault: 'The chunk must be `size` characters long, so the slice should end at `start + size`. Look at the names the function receives.',
        },
      },
    },
    {
      teach: {
        title: 'Putting the function together',
        blocks: [
          { t: 'p', text: 'A function reads best in a clear order: define it, set up your variables, loop, then return the result.' },
          { t: 'p', text: 'Some lines depend on others. The loop uses `step`, and `chunks.append(...)` needs `chunks` to exist before it runs.' },
        ],
      },
      exercise: {
        id: 'q5',
        type: 'arrange',
        prompt: 'Tap the lines in the right order to build the function.',
        lines: CHUNKER,
        shuffle: ['c5', 'c3', 'c1', 'c6', 'c4', 'c2'],
        solutions: [
          ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'],
          ['c1', 'c3', 'c2', 'c4', 'c5', 'c6'],
        ],
        solution: 'def chunk(...)  →  step  →  chunks  →  for  →  append  →  return',
        explain: {
          correct: "That order works. Setting `chunks` before or after `step` doesn't matter, as long as both come before the loop that uses them.",
          wrongDefault: 'Not yet. The `def` line comes first and `return` comes last. The loop needs `step`, and `append` needs `chunks`.',
        },
      },
    },
    {
      teach: {
        title: 'Hunting a bug',
        blocks: [
          { t: 'p', text: 'This version runs without errors, but its chunks never overlap. First find the line that is wrong, then pick the fix.' },
        ],
      },
      exercise: {
        id: 'q6',
        type: 'fixbug',
        prompt: 'Tap the line with the bug, then choose the fix.',
        lines: [
          CHUNKER[0],
          CHUNKER[1],
          CHUNKER[2],
          { id: 'c4', text: 'for start in range(0, len(text), size):', indent: 1 },
          CHUNKER[4],
          CHUNKER[5],
        ],
        buggy: 'c4',
        fixes: [
          { id: 'f1', text: 'for start in range(0, len(text), step):' },
          { id: 'f2', text: 'for start in range(0, len(text), overlap):' },
          { id: 'f3', text: 'for start in range(overlap, len(text), size):' },
          { id: 'f4', text: 'for start in range(0, len(text), size + overlap):' },
        ],
        answer: 'f1',
        solution: 'for start in range(0, len(text), step):',
        explain: {
          wrongLine: {
            c1: 'The function header is fine: it receives `size` and `overlap`.',
            c2: 'This line works out the step correctly. Look for the line that should use it.',
            c3: 'Creating an empty list is fine.',
            c5: 'The slice is right: it takes `size` characters from each start.',
            c6: 'Returning the list is right.',
          },
          wrongLineDefault: 'That line is fine. Look for the line that should be using `step`.',
          wrong: {
            f2: 'A step equal to the overlap makes chunks start very close together. You would get far too many near-copies, and `range()` would fail if the overlap were 0.',
            f3: "That starts `overlap` characters in, skipping the beginning of the text, and the loop still jumps by `size`, so the chunks still don't overlap.",
            f4: 'The step would be bigger than `size`, so text between chunks would be skipped.',
          },
          wrongDefault: 'The step should be the distance between chunk starts: `size` minus `overlap`.',
          correct: 'The loop ignored `step` and jumped `size` characters each time, so chunks touched but never overlapped. Using `step` fixes it.',
        },
      },
    },
  ],
  summary: [
    'Chunks are cut from documents so a RAG system can search them, and every cut risks splitting an idea in two.',
    'Overlap repeats the end of one chunk at the start of the next, keeping ideas whole in at least one chunk.',
    'A simple chunker starts a new chunk every `size - overlap` characters, so overlap must be smaller than size.',
    'More overlap means more, partly repeated chunks to store and embed. You will weigh that cost in the Builder challenge.',
  ],
  goDeeper: GO_DEEPER,
}
