import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, snippet } from '../kit.js'

const SETUP = 'CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT);'
const DOC = { label: 'SQLite: foreign key support', url: 'https://www.sqlite.org/foreignkeys.html' }

export default lesson({
  id: 'sql-design-normalization',
  title: 'Tables, keys and normalization',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'Primary and foreign keys',
      [
        P('A **primary key** is a column (or columns) whose value uniquely identifies each row, such as `id`. It can never be NULL or repeat. A **foreign key** is a column in another table that points at a primary key, such as `orders.customer_id` pointing at `customers.id`. Together they connect tables safely.'),
        CODE('CREATE TABLE orders (\n  id INTEGER PRIMARY KEY,\n  customer_id INTEGER REFERENCES customers (id)\n);'),
      ],
      mc(
        'q1',
        'What is the job of a primary key?',
        ['To uniquely identify each row in the table.', 'No two rows may share a primary key, so any row can be pointed at without ambiguity.'],
        [
          ['To make the table read-only.', 'A key does not stop changes. It stops duplicate or missing identifiers.'],
          ['To store the largest value in the table.', 'A primary key identifies rows. It has nothing to do with the largest value.'],
          ['To compress the data.', 'Keys do not compress anything. They identify rows.'],
        ],
      ),
      { goDeeper: [DOC] },
    ),
    piece(
      'Why we split tables',
      [
        P('Imagine every order row also stores the customer\'s name, email and address. If a customer moves, you must change **every** one of their order rows. Miss one and the data now disagrees with itself. This is an **update anomaly**.'),
        P('**Normalization** fixes this by storing each fact **once**: customer details go in a `customers` table, and orders just point to a customer by id.'),
        TABLE(
          ['Problem in one big table', 'Fixed by splitting'],
          ['Customer address repeated on every order', 'One row in `customers`'],
          ['Changing an address means many updates', 'One update, everywhere'],
          ['A customer with no orders cannot be stored', 'The `customers` table holds them anyway'],
        ),
      ],
      mc(
        'q2',
        'Every row in `orders` repeats the customer\'s full address. A customer moves. What is the main danger?',
        ['Some rows may be updated and others missed, leaving contradictory addresses.', 'The same fact is stored in many places, so it can easily get out of sync.'],
        [
          ['The database will refuse to store the new address.', 'It will store it. The problem is keeping all copies consistent.'],
          ['The table will become faster.', 'Repeated data usually wastes space and invites errors.'],
          ['Nothing: databases fix duplicates automatically.', 'A database does not know that two copies are meant to be the same.'],
        ],
      ),
    ),
    piece(
      'Keys that protect you',
      [
        P('A foreign key is also a **safety rule**. When the database enforces it, you cannot create an order for a customer who does not exist, and cannot delete a customer who still has orders (unless you choose otherwise).'),
        NOTE('Most databases enforce foreign keys by default. SQLite needs `PRAGMA foreign_keys = ON` first, which is how this check was run.'),
      ],
      mc(
        'q3',
        'Foreign keys are enforced and there is no customer 99. What happens on `INSERT INTO orders VALUES (1, 99);`?',
        ['The insert is rejected with a foreign key error.', 'The order would point at a customer that does not exist, so the database refuses it rather than store broken data.'],
        [
          ['The row is inserted with customer 99 anyway.', 'That would create an "orphan" order. Enforced foreign keys exist to prevent it.'],
          ['The database creates customer 99 automatically.', 'It never invents rows for you.'],
          ['The row is saved with NULL for the customer.', 'The database will not quietly change your data. It rejects the insert.'],
        ],
        { verify: [{ py: "import sqlite3\ncon = sqlite3.connect(':memory:')\ncon.execute('PRAGMA foreign_keys = ON')\ncon.execute('CREATE TABLE customers (id INTEGER PRIMARY KEY)')\ncon.execute('CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id))')\ntry:\n    con.execute('INSERT INTO orders VALUES (1, 99)')\nexcept sqlite3.IntegrityError as e:\n    print(e)", expect: 'FOREIGN KEY constraint failed' }] },
      ),
    ),
    piece(
      'Constraints on columns',
      [
        P('Constraints state rules the data must follow, so bad data is stopped at the door: `NOT NULL` (a value is required), `UNIQUE` (no duplicates), `CHECK` (a condition must hold) and `DEFAULT` (a value used when none is given).'),
      ],
      snippet(
        'q4',
        'Write the column definition for a text column named `email` that must always have a value (it may never be NULL).',
        {
          placeholder: 'email ...',
          accept: ['email TEXT NOT NULL', 'email TEXT NOT NULL,'],
          hint: 'The column name, then its type, then the constraint.',
          near: [[/^emailTEXT$/, 'That column would accept NULL. Add the constraint that forbids it.']],
          correct: 'Yes. With `NOT NULL`, inserting a row without an email is rejected.',
          wrong: 'Not quite. Write the name `email`, the type `TEXT`, and then the two-word constraint that forbids NULL.',
          verify: [{ sql: { setup: 'CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);', query: 'SELECT COUNT(*) FROM users', expect: [[0]] } }],
        },
      ),
    ),
    piece(
      'When to break the rules',
      [
        P('Normalization is a good default, not a law. Splitting data into many tables means more joins. For analytics, dashboards or very read-heavy systems, teams sometimes **denormalize** on purpose: they keep a copy of a value where it is read, accepting the extra storage and the work of keeping copies in sync, in exchange for faster reads.'),
      ],
      mc(
        'q5',
        'A dashboard runs the same 8-table join a thousand times a minute and is slow. The data changes only once a night. What is a sensible option?',
        ['Build a pre-joined (denormalized) table or summary that is refreshed nightly.', 'The data barely changes, so keeping a combined copy costs little and makes each read fast.'],
        [
          ['Normalise further, into even more tables.', 'More tables mean even more joins on every read, which is the opposite of what is needed here.'],
          ['Remove all primary keys.', 'Keys do not cause the slowness, and removing them would risk data quality.'],
          ['Store everything in one text column.', 'This loses structure, and makes queries and constraints impossible.'],
        ],
      ),
    ),
    piece(
      'Building a table',
      [
        P('A `CREATE TABLE` statement names the table, lists its columns, and then declares table-level rules such as a foreign key. Column lines end with commas. The last item has none, and the closing bracket comes last.'),
      ],
      arrange(
        'q6',
        'Tap the lines in order to build the `orders` table.',
        [
          [0, 'CREATE TABLE orders ('],
          [1, 'id INTEGER PRIMARY KEY,'],
          [1, 'customer_id INTEGER NOT NULL,'],
          [1, 'amount INTEGER NOT NULL,'],
          [1, 'FOREIGN KEY (customer_id) REFERENCES customers (id)'],
          [0, ');'],
        ],
        {
          alt: [[1, 2, 4, 3, 5, 6], [1, 3, 2, 4, 5, 6], [1, 3, 4, 2, 5, 6], [1, 4, 2, 3, 5, 6], [1, 4, 3, 2, 5, 6]],
          solution: 'CREATE TABLE  →  columns  →  FOREIGN KEY  →  );',
          correct: 'Right. The column lines can come in any order, but the table opens first, the foreign key rule comes after the columns, and `);` closes it.',
          wrong: 'Not yet. `CREATE TABLE orders (` opens the table and `);` closes it. The foreign key rule comes after the column definitions.',
          verify: [{ sql: { setup: SETUP + '\nCREATE TABLE orders (\n  id INTEGER PRIMARY KEY,\n  customer_id INTEGER NOT NULL,\n  amount INTEGER NOT NULL,\n  FOREIGN KEY (customer_id) REFERENCES customers (id)\n);', query: 'SELECT COUNT(*) FROM orders', expect: [[0]] } }],
        },
      ),
    ),
  ],
  summary: [
    'A primary key identifies each row uniquely. A foreign key points at another table\'s primary key.',
    'Normalization stores each fact once, which avoids update anomalies and contradictory copies.',
    'Constraints such as `NOT NULL`, `UNIQUE` and foreign keys stop bad data at the door.',
    'Denormalize deliberately, for read speed, only when you accept the cost of keeping copies in sync.',
  ],
  goDeeper: [DOC, { label: 'CMU 15-445 Database Systems (course)', url: 'https://15445.courses.cs.cmu.edu/' }],
})
