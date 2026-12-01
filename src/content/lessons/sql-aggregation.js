import { CODE, NOTE, P, TABLE, blank, fixbug, lesson, mc, piece } from '../kit.js'

const SETUP = "CREATE TABLE staff (id INTEGER PRIMARY KEY, name TEXT, dept TEXT, salary INTEGER);\nINSERT INTO staff VALUES (1,'Ada','Data',120),(2,'Bo','Data',100),(3,'Cy','Web',90),(4,'Di','Web',110),(5,'Ed','Ops',80),(6,'Flo',NULL,70);"
const sql = (query, expect) => [{ sql: { setup: SETUP, query, expect } }]
const DOC = { label: 'SQLite: aggregate functions', url: 'https://www.sqlite.org/lang_aggfunc.html' }

const STAFF = TABLE(
  ['id', 'name', 'dept', 'salary'],
  ['1', 'Ada', 'Data', '120'],
  ['2', 'Bo', 'Data', '100'],
  ['3', 'Cy', 'Web', '90'],
  ['4', 'Di', 'Web', '110'],
  ['5', 'Ed', 'Ops', '80'],
  ['6', 'Flo', 'NULL', '70'],
)

export default lesson({
  id: 'sql-aggregation',
  title: 'GROUP BY and aggregates',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'Summarising many rows into one',
      [
        P('An **aggregate function** collapses many rows into a single value: `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`. Without `GROUP BY`, the whole table is summarised into one row. This lesson uses the same `staff` table as before.'),
        STAFF,
      ],
      mc(
        'q1',
        'What does this query return?',
        ['570', 'It adds the salary of every row: 120 + 100 + 90 + 110 + 80 + 70 = 570.'],
        [
          ['6', 'That is how many rows there are, which `COUNT(*)` would give. `SUM(salary)` adds up the values.'],
          ['120', 'That is the largest salary, which `MAX(salary)` would give.'],
          ['95', 'That is roughly the average, which `AVG(salary)` would give. `SUM` adds without dividing.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT SUM(salary) FROM staff;', verify: sql('SELECT SUM(salary) FROM staff', [[570]]) },
      ),
      { goDeeper: [DOC] },
    ),
    piece(
      'One summary per group',
      [
        P('`GROUP BY column` splits the rows into groups that share a value in that column, then computes the aggregate **for each group**. The result has one row per group.'),
        CODE('SELECT dept, SUM(salary)\nFROM staff\nGROUP BY dept;'),
      ],
      mc(
        'q2',
        'What does this query return? (Flo has no department, so she is left out.)',
        ['Data 220, Ops 80, Web 200', 'Each department\'s salaries are added up separately: Data 120 + 100 = 220, Ops 80, Web 90 + 110 = 200.'],
        [
          ['Data 120, Ops 80, Web 90', 'These are just the first row of each group. `SUM` adds up every row in the group.'],
          ['570', 'That is the total without grouping. `GROUP BY` gives one row for each department.'],
          ['Data 2, Ops 1, Web 2', 'Those are counts. The query uses `SUM(salary)`.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT dept, SUM(salary) FROM staff\nWHERE dept IS NOT NULL\nGROUP BY dept\nORDER BY dept;', verify: sql('SELECT dept, SUM(salary) FROM staff WHERE dept IS NOT NULL GROUP BY dept ORDER BY dept', [['Data', 220], ['Ops', 80], ['Web', 200]]) },
      ),
    ),
    piece(
      'Counting per group',
      [
        P('`COUNT(*)` counts the rows in each group. Combined with `GROUP BY`, it answers questions like "how many people are in each department?".'),
      ],
      blank(
        'q3',
        'Fill the blank to count the staff in each department.',
        'SELECT dept, COUNT(*)\nFROM staff\n___ dept;',
        ['GROUP BY', 'group by'],
        'Yes. Rows with the same `dept` fall into one group, and `COUNT(*)` counts the rows in it. Flo\'s NULL department forms a group of its own.',
        'Two words that split the rows into groups by the column that follows.',
        { verify: sql('SELECT dept, COUNT(*) FROM staff GROUP BY dept ORDER BY dept', [[null, 1], ['Data', 2], ['Ops', 1], ['Web', 2]]) },
      ),
    ),
    piece(
      'Filtering groups with HAVING',
      [
        P('`WHERE` filters **rows before** they are grouped. `HAVING` filters **groups after** the aggregates are computed. To keep only departments whose total salary is above 150, you need `HAVING`, because the total does not exist until the grouping is done.'),
      ],
      mc(
        'q4',
        'What does this query return?',
        ['Data 220, Web 200', 'Totals are computed first: Data 220, Ops 80, Web 200, and Flo\'s group 70. `HAVING total > 150` then keeps only Data and Web.'],
        [
          ['Data 220, Ops 80, Web 200', '`HAVING total > 150` removes groups with a total of 150 or less, so Ops (80) is dropped.'],
          ['Data 120, Web 110', 'Those are single salaries. The query filters on each group\'s total.'],
          ['No rows', 'Two groups have a total above 150.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT dept, SUM(salary) AS total\nFROM staff\nGROUP BY dept\nHAVING total > 150\nORDER BY dept;', verify: sql('SELECT dept, SUM(salary) AS total FROM staff GROUP BY dept HAVING total > 150 ORDER BY dept', [['Data', 220], ['Web', 200]]) },
      ),
    ),
    piece(
      'Aggregates do not belong in WHERE',
      [
        P('Because `WHERE` runs before grouping, it cannot use an aggregate such as `SUM`. SQL rejects this with an error like "misuse of aggregate". The test on a group\'s total goes in `HAVING`, after `GROUP BY`.'),
      ],
      fixbug(
        'q5',
        'This query should list departments with a total salary above 150, but it fails. Find the line, then pick the fix.',
        [
          [0, 'SELECT dept, SUM(salary) AS total'],
          [0, 'FROM staff'],
          [0, 'GROUP BY dept'],
          [0, 'WHERE SUM(salary) > 150'],
        ],
        4,
        'HAVING SUM(salary) > 150',
        [
          ['WHERE total > 150', 'This still uses `WHERE` before the group totals exist, so it fails.'],
          ['ORDER BY SUM(salary) > 150', '`ORDER BY` sorts the output. It does not remove any groups.'],
          ['LIMIT SUM(salary) > 150', '`LIMIT` takes a number of rows, not a condition.'],
        ],
        {
          lineWhy: { 1: 'Selecting the department and its total is right.', 2: 'The table is right.', 3: '`GROUP BY` is right and builds the groups.' },
          correct: 'A condition on an aggregate has to wait until the groups exist. That is exactly what `HAVING` is for, and it comes after `GROUP BY`.',
          verify: sql('SELECT dept, SUM(salary) AS total FROM staff GROUP BY dept HAVING SUM(salary) > 150 ORDER BY dept', [['Data', 220], ['Web', 200]]),
        },
      ),
    ),
    piece(
      'Counting and missing values',
      [
        P('Aggregates treat `NULL` carefully. `COUNT(*)` counts rows. `COUNT(column)` counts only the rows where that column is **not** NULL. `SUM` and `AVG` skip NULLs too.'),
        NOTE('That makes `COUNT(*)` and `COUNT(column)` a quick way to see how much data is missing.'),
      ],
      mc(
        'q6',
        'What does this query return?',
        ['6 and 5', 'There are 6 rows, so `COUNT(*)` is 6. Flo\'s `dept` is NULL, so `COUNT(dept)` counts only the other 5.'],
        [
          ['6 and 6', '`COUNT(dept)` skips rows where `dept` is NULL, and Flo\'s is.'],
          ['5 and 5', '`COUNT(*)` counts every row, including Flo\'s.'],
          ['5 and 6', 'It is the other way around. The `*` version is the larger one here.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT COUNT(*), COUNT(dept) FROM staff;', verify: sql('SELECT COUNT(*), COUNT(dept) FROM staff', [[6, 5]]) },
      ),
    ),
  ],
  summary: [
    'Aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) collapse many rows into one value.',
    '`GROUP BY column` produces one result row per group.',
    '`WHERE` filters rows before grouping. `HAVING` filters groups after, and is the place for conditions on aggregates.',
    '`COUNT(*)` counts rows and `COUNT(column)` skips NULLs, so comparing them shows missing data.',
  ],
  goDeeper: [DOC, { label: 'System design primer: SQL tuning', local: '01_Foundation/repos/system-design-primer/README.md' }],
})
