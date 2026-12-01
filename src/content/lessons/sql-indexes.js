import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const LUKE = { label: 'Use The Index, Luke', url: 'https://use-the-index-luke.com/' }

// Runs real SQLite and prints the first word of the first line of the query plan (SCAN or SEARCH).
const plan = (setup, query) =>
  `import sqlite3\ncon = sqlite3.connect(':memory:')\n${setup.map((s) => `con.execute(${JSON.stringify(s)})`).join('\n')}\nprint(con.execute(${JSON.stringify('EXPLAIN QUERY PLAN ' + query)}).fetchone()[3].split()[0])`

export default lesson({
  id: 'sql-indexes',
  title: 'Indexes and how queries run',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'The index in the back of a book',
      [
        P('To find a word in a book, you do not read every page. You look in the **index**, which lists words in order with page numbers. A database **index** works the same way: a separate, sorted structure (usually a B-tree) that lets the database jump to the matching rows instead of reading the whole table.'),
        P('Without an index the database does a **full table scan**, reading every row: `O(n)`. With one, finding a row takes about `O(log n)` steps.'),
      ],
      mc(
        'q1',
        'A table has 50 million rows and you often search it by `email`. Searches are slow. What is the most likely fix?',
        ['Create an index on the `email` column.', 'The index lets the database jump straight to matching emails instead of reading 50 million rows.'],
        [
          ['Delete half of the rows.', 'This loses data and does not solve the underlying problem.'],
          ['Search the same table more often.', 'Repeating a slow scan makes things slower, not faster.'],
          ['Rename the column.', 'A column name has no effect on speed.'],
        ],
      ),
      { goDeeper: [LUKE] },
    ),
    piece(
      'Creating one',
      [
        P('`CREATE INDEX name ON table (column);` builds the index. Common practice is to index columns that appear in `WHERE`, `JOIN` and `ORDER BY`. Many databases index the primary key automatically, but not foreign keys.'),
        CODE('CREATE INDEX idx_orders_customer ON orders (customer_id);'),
      ],
      snippet(
        'q2',
        'Write the statement that creates an index named `idx_orders_customer` on the `customer_id` column of the `orders` table.',
        {
          placeholder: 'CREATE INDEX ...',
          accept: [
            'CREATE INDEX idx_orders_customer ON orders (customer_id);',
            'CREATE INDEX idx_orders_customer ON orders (customer_id)',
            'create index idx_orders_customer on orders (customer_id);',
            'create index idx_orders_customer on orders (customer_id)',
          ],
          hint: 'The pattern is `CREATE INDEX name ON table (column)`.',
          near: [[/^createtable/i, '`CREATE TABLE` makes a new table. To add an index to an existing table, use `CREATE INDEX`.']],
          correct: 'Yes. Name, then `ON`, then the table and the column in brackets.',
          wrong: 'Not quite. Use `CREATE INDEX`, the index name, `ON`, the table, and the column in brackets.',
          verify: [{ sql: { setup: 'CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER);\nCREATE INDEX idx_orders_customer ON orders (customer_id);', query: "SELECT name FROM sqlite_master WHERE type = 'index'", expect: [['idx_orders_customer']] } }],
        },
      ),
    ),
    piece(
      'Seeing the plan',
      [
        P('You can ask the database **how** it will run a query. In SQLite the command is `EXPLAIN QUERY PLAN`, in PostgreSQL and MySQL it is `EXPLAIN`. The plan says `SCAN` for a full read of the table, and `SEARCH ... USING INDEX` when an index is used.'),
      ],
      predict(
        'q3',
        'The index below exists. What word does the first line of the query plan start with?',
        "CREATE INDEX idx_orders_customer\n  ON orders (customer_id);\n\nEXPLAIN QUERY PLAN\nSELECT * FROM orders WHERE customer_id = 7;",
        ['SEARCH', 'The condition is on the indexed column, so the database uses the index to search directly instead of scanning every row.'],
        [
          ['SCAN', 'A scan reads every row. With an index on `customer_id`, the database searches instead.'],
          ['DELETE', 'The plan describes how the query will be read, not changed.'],
          ['SORT', 'There is no `ORDER BY`, so nothing needs sorting.'],
        ],
        { py: plan(['CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER)', 'CREATE INDEX idx_orders_customer ON orders (customer_id)'], 'SELECT * FROM orders WHERE customer_id = 7'), expect: 'SEARCH' },
      ),
    ),
    piece(
      'When an index is ignored',
      [
        P('An index is sorted by the **stored value** of the column. If your query wraps the column in a function, such as `lower(email)`, the database cannot use that order, because it would have to compute the function for every row. The index goes unused.'),
        NOTE('Safer: compare the plain column with a value, or store the lower-case version in its own indexed column.'),
      ],
      predict(
        'q4',
        'There is an index on `email`. What word does the first line of this query\'s plan start with?',
        "CREATE INDEX idx_users_email ON users (email);\n\nEXPLAIN QUERY PLAN\nSELECT * FROM users\nWHERE lower(email) = 'ada@example.com';",
        ['SCAN', 'The query compares `lower(email)`, not `email`, so the index on the stored value cannot be used. The database scans every row.'],
        [
          ['SEARCH', 'The index is on `email`, but the query uses `lower(email)`. A different value cannot use that index.'],
          ['INDEX', 'Plans start with `SCAN` or `SEARCH`. This one scans.'],
          ['SKIP', 'There is no such plan word here. The database reads every row.'],
        ],
        { py: plan(['CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT)', 'CREATE INDEX idx_users_email ON users (email)'], "SELECT * FROM users WHERE lower(email) = 'ada@example.com'"), expect: 'SCAN' },
      ),
    ),
    piece(
      'Order inside a multi-column index',
      [
        P('An index on **several columns** is sorted by the first column, then by the second within it. That is like a phone book sorted by last name, then first name. It helps queries on the **first** column, or on both, but not on the second column alone.'),
        TABLE(
          ['Index on (last_name, first_name)', 'Can use it?'],
          ['`WHERE last_name = \'Lee\'`', 'Yes'],
          ['`WHERE last_name = \'Lee\' AND first_name = \'Kim\'`', 'Yes'],
          ['`WHERE first_name = \'Kim\'`', 'No (the order starts with last_name)'],
        ),
      ],
      predict(
        'q5',
        'The index below exists. What word does the first line of this query\'s plan start with?',
        "CREATE INDEX idx_name\n  ON people (last_name, first_name);\n\nEXPLAIN QUERY PLAN\nSELECT * FROM people\nWHERE first_name = 'Kim';",
        ['SCAN', 'The index starts with `last_name`. A search on `first_name` alone cannot use it, so the database reads every row.'],
        [
          ['SEARCH', 'That would need the index to begin with `first_name`. This one is sorted by `last_name` first.'],
          ['BOTH', 'Plans start with `SCAN` or `SEARCH`.'],
          ['NONE', 'The query still has to run. It reads the whole table.'],
        ],
        { py: plan(['CREATE TABLE people (id INTEGER PRIMARY KEY, last_name TEXT, first_name TEXT, age INTEGER)', 'CREATE INDEX idx_name ON people (last_name, first_name)'], "SELECT * FROM people WHERE first_name = 'Kim'"), expect: 'SCAN' },
      ),
    ),
    piece(
      'Indexes are not free',
      [
        P('Every index must be updated whenever the table changes, so each extra index makes `INSERT`, `UPDATE` and `DELETE` a little slower, and takes disk space. The goal is **the right few indexes**, not an index on everything.'),
      ],
      mc(
        'q6',
        'A write-heavy table receives 20,000 inserts per second and has 15 indexes, most never used by any query. What should you do?',
        ['Drop the unused indexes, and keep only those that real queries need.', 'Each insert updates all 15 indexes. Removing the unused ones speeds up writes without hurting any reads.'],
        [
          ['Add more indexes to speed up writes.', 'More indexes make writes slower, not faster.'],
          ['Index every column to be safe.', 'This slows down every write and wastes space.'],
          ['Do nothing: indexes are always free.', 'Indexes carry a real cost on every write.'],
        ],
      ),
    ),
  ],
  summary: [
    'An index is a sorted structure that lets the database jump to rows instead of scanning the whole table.',
    'Index the columns you filter, join and sort by. `EXPLAIN` shows whether a query does a `SCAN` or a `SEARCH` using an index.',
    'Wrapping an indexed column in a function, or skipping the first column of a multi-column index, means the index is not used.',
    'Every index slows writes and uses space, so keep only the ones that queries need.',
  ],
  goDeeper: [LUKE, { label: 'SQLite: query planner and EXPLAIN QUERY PLAN', url: 'https://www.sqlite.org/eqp.html' }],
})
