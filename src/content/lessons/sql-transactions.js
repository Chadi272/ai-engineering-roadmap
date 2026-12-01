import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const DOC = { label: 'SQLite: transactions', url: 'https://www.sqlite.org/lang_transaction.html' }

const OPEN = "import sqlite3\ncon = sqlite3.connect(':memory:', isolation_level=None)\ncon.execute('CREATE TABLE acct (name TEXT, bal INTEGER)')\ncon.execute(\"INSERT INTO acct VALUES ('a', 100), ('b', 0)\")\n"

export default lesson({
  id: 'sql-transactions',
  title: 'Transactions and ACID',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'All or nothing',
      [
        P('Some changes only make sense together. Moving 50 from account A to account B is two updates: take 50 from A, give 50 to B. If the system crashes between them, 50 has vanished. A **transaction** groups statements so that **either all of them happen or none do**.'),
        CODE('BEGIN;\nUPDATE acct SET bal = bal - 50 WHERE name = \'a\';\nUPDATE acct SET bal = bal + 50 WHERE name = \'b\';\nCOMMIT;'),
      ],
      mc(
        'q1',
        'What is the purpose of a database transaction?',
        ['To make a group of statements succeed or fail together, as one unit.', 'If anything goes wrong part-way, the whole group is undone, so the data never ends up half-changed.'],
        [
          ['To make queries run faster.', 'Transactions are about correctness, not speed.'],
          ['To encrypt the database.', 'Encryption is a separate feature.'],
          ['To copy the table to another server.', 'That is replication, not a transaction.'],
        ],
      ),
      { goDeeper: [DOC] },
    ),
    piece(
      'Rolling back',
      [
        P('`COMMIT` makes every change in the transaction permanent. `ROLLBACK` discards them all, returning the data to how it was when the transaction began.'),
      ],
      predict(
        'q2',
        'What does the final query return?',
        "BEGIN;\nUPDATE acct SET bal = bal - 50\n  WHERE name = 'a';\nROLLBACK;\n\nSELECT name, bal FROM acct\nORDER BY name;   -- before: a 100, b 0",
        ['a 100, b 0', '`ROLLBACK` discarded the update, so account a still has its original 100.'],
        [
          ['a 50, b 0', 'That would be the result after a `COMMIT`. A rollback discards the change.'],
          ['a 50, b 50', 'The second update was never run, and the first was rolled back.'],
          ['a 0, b 100', 'No money moved. The only change was undone.'],
        ],
        { py: OPEN + "con.execute('BEGIN')\ncon.execute(\"UPDATE acct SET bal = bal - 50 WHERE name = 'a'\")\ncon.execute('ROLLBACK')\nprint(con.execute('SELECT name, bal FROM acct ORDER BY name').fetchall())", expect: "[('a', 100), ('b', 0)]" },
      ),
    ),
    piece(
      'ACID',
      [
        P('Reliable databases promise four properties, remembered as **ACID**.'),
        TABLE(
          ['Letter', 'Property', 'Means'],
          ['**A**', 'Atomicity', 'All of the transaction happens, or none of it'],
          ['**C**', 'Consistency', 'Rules such as keys and constraints are never broken'],
          ['**I**', 'Isolation', 'Concurrent transactions do not see each other\'s half-done work'],
          ['**D**', 'Durability', 'Once committed, the data survives crashes and power loss'],
        ),
      ],
      mc(
        'q3',
        'A bank confirms your transfer, then the server loses power a second later. After it restarts, the transfer is still recorded. Which ACID property is that?',
        ['Durability', 'Once a commit is confirmed, the change is safely stored and survives a crash.'],
        [
          ['Atomicity', 'Atomicity is about all-or-nothing within a transaction, not about surviving a power cut afterwards.'],
          ['Isolation', 'Isolation is about transactions running at the same time not interfering.'],
          ['Consistency', 'Consistency is about rules such as foreign keys never being broken.'],
        ],
      ),
    ),
    piece(
      'A transfer in code',
      [
        P('In code, the same idea appears as: start the transaction, make the changes, then commit. If an error happens before the commit, nothing is saved.'),
      ],
      arrange(
        'q4',
        'Tap the lines in order to move 50 from account a to account b safely.',
        [
          [0, "con.execute('BEGIN')"],
          [0, "con.execute(\"UPDATE acct SET bal = bal - 50 WHERE name = 'a'\")"],
          [0, "con.execute(\"UPDATE acct SET bal = bal + 50 WHERE name = 'b'\")"],
          [0, "con.execute('COMMIT')"],
        ],
        {
          alt: [[1, 3, 2, 4]],
          solution: 'BEGIN  →  subtract from a  →  add to b  →  COMMIT',
          correct: 'Right. Open the transaction, make both changes (in either order), and commit last so the two changes become permanent together.',
          wrong: 'Not yet. `BEGIN` starts the transaction and `COMMIT` ends it, with the two updates in between.',
          verify: [{ py: OPEN + "con.execute('BEGIN')\ncon.execute(\"UPDATE acct SET bal = bal - 50 WHERE name = 'a'\")\ncon.execute(\"UPDATE acct SET bal = bal + 50 WHERE name = 'b'\")\ncon.execute('COMMIT')\nprint(con.execute('SELECT name, bal FROM acct ORDER BY name').fetchall())", expect: "[('a', 50), ('b', 50)]" }],
        },
      ),
    ),
    piece(
      'Two people at once',
      [
        P('Problems appear when two transactions touch the same data at the same time. If both read a balance of 100 and both subtract 80, they might each see "enough money", and the account ends up wrong (a **lost update**). Isolation levels and locks prevent this, and so does making the check and the change **one atomic statement**.'),
        CODE("UPDATE acct SET bal = bal - 80\nWHERE name = 'a' AND bal >= 80;"),
        NOTE('The database applies that statement to one row at a time, so the second withdrawal sees the balance left by the first.'),
      ],
      mc(
        'q5',
        'Two requests each try to withdraw 80 from an account holding 100, at the same moment. Which approach best prevents the account going negative?',
        ['One conditional update, `SET bal = bal - 80 WHERE bal >= 80`, so the check and the change happen together.', 'The check and the subtraction cannot be separated by another request, so only one withdrawal succeeds.'],
        [
          ['Read the balance in the app, then write the new one.', 'Both requests can read 100 before either writes, so both succeed. That is a lost update.'],
          ['Hope the requests never overlap.', 'Concurrent requests do overlap on busy systems. Code must be safe by design.'],
          ['Make the withdrawal run slower.', 'Slowing it down makes overlap more likely, not less.'],
        ],
      ),
    ),
    piece(
      'Transactions in AI apps',
      [
        P('This matters beyond banks. When your app ingests a document, it might save the document row **and** many chunk and embedding rows. If a crash leaves the document saved but only half its chunks, search quietly returns incomplete answers.'),
        FLOW(['BEGIN'], ['Insert the document'], ['Insert all its chunks and embeddings'], ['COMMIT']),
      ],
      mc(
        'q6',
        'An ingestion job saves a document, then its 200 chunks, but crashes after 120 chunks. Without a transaction, what is the result?',
        ['A document that looks complete but is missing 80 chunks, so some questions get incomplete answers.', 'With no all-or-nothing guarantee, the half-written state stays in the database, and nothing warns you.'],
        [
          ['The database automatically finishes the job.', 'A database does not know your job was meant to save 200 chunks.'],
          ['Everything is rolled back, even without a transaction.', 'Statements outside a transaction are saved one by one. Only a transaction rolls them back together.'],
          ['The document is deleted.', 'It stays, in its half-finished state.'],
        ],
      ),
    ),
  ],
  summary: [
    'A transaction makes a group of statements succeed or fail as one unit. `COMMIT` saves it and `ROLLBACK` discards it.',
    'ACID: Atomicity (all or nothing), Consistency (rules hold), Isolation (no peeking at half-done work), Durability (committed data survives crashes).',
    'Concurrent requests can cause lost updates, so make the check and the change one atomic statement or use proper isolation.',
    'Wrap multi-row writes, such as a document and its chunks, in a transaction so the data is never half-saved.',
  ],
  goDeeper: [DOC, { label: 'CMU 15-445: transactions and concurrency (course)', url: 'https://15445.courses.cs.cmu.edu/' }],
})
