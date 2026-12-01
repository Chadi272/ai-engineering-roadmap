import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, snippet } from '../kit.js'

const SETUP = "CREATE TABLE staff (id INTEGER PRIMARY KEY, name TEXT, dept TEXT, salary INTEGER);\nINSERT INTO staff VALUES (1,'Ada','Data',120),(2,'Bo','Data',100),(3,'Cy','Web',90),(4,'Di','Web',110),(5,'Ed','Ops',80),(6,'Flo',NULL,70);"
const sql = (query, expect) => [{ sql: { setup: SETUP, query, expect } }]
const SQLDOC = { label: 'SQLite: the SELECT statement', url: 'https://www.sqlite.org/lang_select.html' }

const TABLE_VIEW = TABLE(
  ['id', 'name', 'dept', 'salary'],
  ['1', 'Ada', 'Data', '120'],
  ['2', 'Bo', 'Data', '100'],
  ['3', 'Cy', 'Web', '90'],
  ['4', 'Di', 'Web', '110'],
  ['5', 'Ed', 'Ops', '80'],
  ['6', 'Flo', 'NULL', '70'],
)

export default lesson({
  id: 'sql-select-filter',
  title: 'SELECT, WHERE and sorting',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'Asking a table a question',
      [
        P('A relational database stores data in **tables**: rows are records and columns are fields. **SQL** is the language you use to ask questions. The core shape is `SELECT` (which columns) `FROM` (which table) `WHERE` (which rows).'),
        P('All the examples in this lesson use this `staff` table. Every query was run on a real database to check its result.'),
        TABLE_VIEW,
        CODE('SELECT name, salary\nFROM staff\nWHERE dept = \'Web\';'),
      ],
      mc(
        'q1',
        'What does this query return?',
        ['Ada, Di', 'It returns the names of the rows where the salary is above 100, sorted by name. Ada (120) and Di (110) qualify. Bo earns exactly 100, which is not above it.'],
        [
          ['Ada, Bo, Di', 'Bo\'s salary is exactly 100, and `> 100` excludes it.'],
          ['Ada only', 'Di earns 110, which is above 100.'],
          ['120, 110', 'The query selects `name`, not `salary`.'],
        ],
        { kind: 'predict', mono: true, code: "SELECT name FROM staff\nWHERE salary > 100\nORDER BY name;", verify: sql('SELECT name FROM staff WHERE salary > 100 ORDER BY name', [['Ada'], ['Di']]) },
      ),
      { goDeeper: [SQLDOC] },
    ),
    piece(
      'Filtering with WHERE',
      [
        P('`WHERE` keeps only the rows for which the condition is true. Text values go in **single quotes**, such as `\'Web\'`. Double quotes are for names of columns and tables in standard SQL.'),
      ],
      snippet(
        'q2',
        'Write a query that returns the names of everyone in the `Web` department.',
        {
          placeholder: 'SELECT ...',
          accept: [
            "SELECT name FROM staff WHERE dept = 'Web';",
            "SELECT name FROM staff WHERE dept = 'Web'",
            "select name from staff where dept = 'Web';",
            "select name from staff where dept = 'Web'",
          ],
          hint: 'Select `name` from `staff` where `dept` equals the text \'Web\'.',
          near: [
            [/dept="Web"/, 'In standard SQL, double quotes name a column or table. Text values use single quotes: `\'Web\'`.'],
            [/dept==/, 'SQL uses a single `=` to compare, not `==`.'],
          ],
          correct: 'Yes. The keywords can be written in capitals or lower case, but the text value must match exactly, including its capital letter.',
          wrong: 'Not quite. The shape is `SELECT name FROM staff WHERE dept = \'Web\'`, with single quotes around the text.',
          verify: sql("SELECT name FROM staff WHERE dept = 'Web'", [['Cy'], ['Di']]),
        },
      ),
    ),
    piece(
      'Sorting and limiting',
      [
        P('`ORDER BY column` sorts the result, ascending by default. Add `DESC` for highest first. `LIMIT n` keeps only the first `n` rows, which is how you ask for "the top 2".'),
      ],
      mc(
        'q3',
        'What does this query return?',
        ['Ada 120, Di 110', 'The rows are sorted by salary from highest to lowest, and `LIMIT 2` keeps the first two: Ada (120) and Di (110).'],
        [
          ['Flo 70, Ed 80', 'Without `DESC`, the lowest salaries would come first. Here `DESC` puts the highest first.'],
          ['Ada 120, Bo 100', 'Di earns 110, which is higher than Bo\'s 100.'],
          ['All six rows', '`LIMIT 2` cuts the result to two rows.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT name, salary FROM staff\nORDER BY salary DESC\nLIMIT 2;', verify: sql('SELECT name, salary FROM staff ORDER BY salary DESC LIMIT 2', [['Ada', 120], ['Di', 110]]) },
      ),
    ),
    piece(
      'NULL is not a value',
      [
        P('`NULL` means "unknown or missing". It is not equal to anything, **not even to another NULL**, so `= NULL` is never true. To test for it, use `IS NULL` or `IS NOT NULL`.'),
        NOTE('Flo has no department, so her `dept` is NULL.'),
      ],
      mc(
        'q4',
        'What does `SELECT name FROM staff WHERE dept = NULL;` return?',
        ['No rows at all', 'A comparison with NULL is never true, not even for rows whose value is NULL, so nothing matches. The correct test is `dept IS NULL`.'],
        [
          ['Flo', 'That is what `dept IS NULL` would return. `= NULL` never matches, even for Flo.'],
          ['Every row', 'The condition is never true, so no row passes.'],
          ['An error', 'The query is valid. It just never matches anything.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT name FROM staff\nWHERE dept = NULL;', verify: sql('SELECT name FROM staff WHERE dept = NULL', []) },
      ),
    ),
    piece(
      'Fix the ordering',
      [
        P('The goal below is a list of staff earning over 100, **highest salary first**. The query runs, but the order is wrong.'),
      ],
      fixbug(
        'q5',
        'Find the line that gives the wrong order, then pick the fix.',
        [
          [0, 'SELECT name, salary'],
          [0, 'FROM staff'],
          [0, 'WHERE salary > 100'],
          [0, 'ORDER BY salary'],
        ],
        4,
        'ORDER BY salary DESC',
        [
          ['ORDER BY salary ASC', '`ASC` is the default, so this is the same ascending order that was already wrong.'],
          ['GROUP BY salary', '`GROUP BY` collects rows into groups. It does not sort the output.'],
          ['SORT BY salary DESC', '`SORT BY` is not valid SQL. The keyword is `ORDER BY`.'],
        ],
        {
          lineWhy: { 1: 'Choosing the columns is fine.', 2: 'The table name is right.', 3: 'The filter is right: only salaries above 100.' },
          correct: 'Without a direction, `ORDER BY` sorts ascending. `DESC` reverses it, so the highest salary comes first.',
          verify: sql('SELECT name, salary FROM staff WHERE salary > 100 ORDER BY salary DESC', [['Ada', 120], ['Di', 110]]),
        },
      ),
    ),
    piece(
      'Why not SELECT *',
      [
        P('`SELECT *` returns every column. It is handy for a quick look, but in real code it fetches data you do not use, wastes network and memory, and quietly changes behaviour whenever someone adds a column.'),
        NOTE('Name the columns you need. It also makes the query easier for the database to optimise.'),
      ],
      mc(
        'q6',
        'Your app reads a table with 40 columns, including a large `profile_text`, but only displays each person\'s name. What is the better query?',
        ['`SELECT name FROM people;`', 'It fetches only what the page needs, so the database and network do far less work.'],
        [
          ['`SELECT * FROM people;`', 'This fetches all 40 columns, including the large text, for no benefit.'],
          ['`SELECT 40 FROM people;`', 'This does not select columns. It returns the number 40 for each row.'],
          ['`SELECT name, name, name FROM people;`', 'Repeating the column adds nothing and still wastes effort.'],
        ],
      ),
    ),
  ],
  summary: [
    'A query has the shape SELECT columns FROM table WHERE condition, with text values in single quotes.',
    '`ORDER BY column DESC` sorts highest first and `LIMIT n` keeps the first n rows.',
    '`NULL` means missing. Test it with `IS NULL`, never `= NULL`.',
    'Name the columns you need instead of `SELECT *`.',
  ],
  goDeeper: [SQLDOC, { label: 'CMU 15-445 Database Systems (course)', url: 'https://15445.courses.cs.cmu.edu/' }],
})
