// Foundation boss level (Detective): the slow query.
export default {
  id: 'slow-query',
  title: 'Case: the slow query',
  module: 'foundation',
  minutes: 8,
  brief:
    'The "My orders" page of an online shop used to load in under a second. Over the last year it has crept up, and this week it takes about a minute and often times out. Nobody has changed the page itself. Find out why, and how to fix it.',
  evidence: [
    {
      id: 'dashboard',
      title: 'Monitoring dashboard',
      sub: 'Load and timing',
      kind: 'rows',
      rows: [
        { id: 'd-page', k: 'Orders page time', v: '62 s (a year ago: 0.9 s)' },
        { id: 'd-db', k: 'Database server CPU', v: '95%', key: true },
        { id: 'd-web', k: 'Web server CPU', v: '12%' },
        { id: 'd-net', k: 'Network latency to database', v: '1 ms (normal)' },
        { id: 'd-mem', k: 'Database memory', v: '40% used' },
      ],
    },
    {
      id: 'query',
      title: 'The page\'s query',
      sub: 'SQL',
      kind: 'code',
      lines: [
        { id: 'q1', text: 'SELECT id, created_at, total' },
        { id: 'q2', text: 'FROM orders' },
        { id: 'q3', text: 'WHERE customer_id = 4821' },
        { id: 'q4', text: 'ORDER BY created_at DESC' },
        { id: 'q5', text: 'LIMIT 20;' },
      ],
    },
    {
      id: 'plan',
      title: 'Query plan',
      sub: 'EXPLAIN output',
      kind: 'table',
      columns: ['Step', 'Rows examined', 'Note'],
      rows: [
        { id: 'p-scan', cells: ['SCAN orders', '40,000,000', 'No index used'], key: true },
        { id: 'p-sort', cells: ['USE TEMP B-TREE FOR ORDER BY', '38', 'Sorting the matches'] },
        { id: 'p-limit', cells: ['LIMIT 20', '20', 'Only 20 rows returned'] },
      ],
    },
    {
      id: 'schema',
      title: 'Table and indexes',
      sub: 'orders',
      kind: 'rows',
      rows: [
        { id: 's-cols', k: 'Columns', v: 'id, customer_id, created_at, total, status' },
        { id: 's-idx', k: 'Indexes', v: 'PRIMARY KEY on id only', key: true },
        { id: 's-fk', k: 'Foreign keys', v: 'customer_id references customers(id)' },
      ],
    },
    {
      id: 'growth',
      title: 'Table growth',
      sub: 'Rows in orders',
      kind: 'table',
      columns: ['Month', 'Rows in orders', 'Page time'],
      rows: [
        { id: 'g-1', cells: ['12 months ago', '200,000', '0.9 s'] },
        { id: 'g-2', cells: ['6 months ago', '9,000,000', '14 s'] },
        { id: 'g-3', cells: ['Now', '40,000,000', '62 s'], key: true },
      ],
    },
  ],
  keyClues: [
    { id: 'p-scan', why: 'The database reads all 40 million rows to find one customer\'s 38 orders. That is a full table scan.' },
    { id: 's-idx', why: 'The only index is on `id`. Nothing helps look up rows by `customer_id`.' },
    { id: 'd-db', why: 'The database is at 95% CPU while the web servers sit nearly idle, so the work is in the database.' },
    { id: 'g-3', why: 'The table grew 200 times, and the page time grew with it, which is the signature of a scan.' },
  ],
  hints: [
    'Compare the CPU of the web servers and the database. Where is the work happening?',
    'The query only returns 20 rows. How many rows did the database have to examine to find them?',
    'Look at the indexes on the table, and at which column the query filters by.',
  ],
  verdict: {
    cause: {
      prompt: 'What caused the page to slow down?',
      options: [
        { id: 'a', text: 'There is no index on `customer_id`, so the query scans the whole table, which grew 200 times.' },
        { id: 'b', text: 'The web servers are overloaded.' },
        { id: 'c', text: 'The network between the web servers and the database is slow.' },
        { id: 'd', text: 'The page asks for too many orders at once.' },
      ],
      answer: 'a',
      explain: {
        correct: 'To find one customer\'s orders, the database has to examine every row. That cost grows with the table. At 200,000 rows it was unnoticeable. At 40 million, it takes a minute.',
        wrong: {
          b: 'The web servers are at 12% CPU. The time is being spent inside the database.',
          c: 'Network latency to the database is 1 ms, which is normal.',
          d: 'The query already has `LIMIT 20`, and returns only 20 rows. The cost is in finding them, not in sending many.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Create an index on `orders (customer_id, created_at)` so the database can jump straight to a customer\'s newest orders.' },
        { id: 'b', text: 'Add more web servers.' },
        { id: 'c', text: 'Increase the page timeout to two minutes.' },
        { id: 'd', text: 'Remove the `ORDER BY` so the database does less sorting.' },
      ],
      answer: 'a',
      explain: {
        correct: 'An index on the filter column lets the database find the customer\'s rows without scanning the table. Adding `created_at` as the second column also returns them already sorted, so the temporary sort disappears too.',
        wrong: {
          b: 'The web servers are idle. More of them would only send more queries to an already busy database.',
          c: 'A longer timeout hides the symptom and leaves users waiting for a minute.',
          d: 'Users expect the newest orders first. Removing the sort changes the page and does not fix the scan.',
        },
      },
    },
  },
  lesson:
    'Queries that were fine on small tables can collapse as data grows, because a full scan costs time proportional to the table. When a query filters by a column, check that an index supports it, and read the query plan to confirm: SCAN is a warning sign, SEARCH using an index is what you want.',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'Use The Index, Luke', url: 'https://use-the-index-luke.com/' },
    { label: 'Your lesson: indexes and how queries run', local: '01_Foundation' },
  ],
}
