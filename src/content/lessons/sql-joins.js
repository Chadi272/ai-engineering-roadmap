import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece } from '../kit.js'

const SETUP =
  "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO customers VALUES (1,'Ada'),(2,'Bo'),(3,'Cy');\nCREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER);\nINSERT INTO orders VALUES (1,1,50),(2,1,30),(3,2,20),(4,NULL,99);"
const sql = (query, expect) => [{ sql: { setup: SETUP, query, expect } }]
const DOC = { label: 'SQLite: joins', url: 'https://www.sqlite.org/lang_select.html#fromclause' }

const TABLES = [
  P('This lesson uses two tables. Each order points at a customer through `customer_id`. Cy has no orders, and order 4 has no customer.'),
  TABLE(['customers: id', 'name'], ['1', 'Ada'], ['2', 'Bo'], ['3', 'Cy']),
  TABLE(['orders: id', 'customer_id', 'amount'], ['1', '1', '50'], ['2', '1', '30'], ['3', '2', '20'], ['4', 'NULL', '99']),
]

export default lesson({
  id: 'sql-joins',
  title: 'Joins',
  module: 'foundation',
  topic: 'sql',
  minutes: 7,
  pieces: [
    piece(
      'Combining tables',
      [
        P('Data is split across tables to avoid repeating it. A **join** puts related rows back together, by matching a column in one table to a column in another. The matching rule goes after `ON`.'),
        ...TABLES,
        CODE('SELECT c.name, o.amount\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;'),
      ],
      mc(
        'q1',
        'What does this query return, ordered by order id? (`JOIN` on its own means an inner join.)',
        ['Ada 50, Ada 30, Bo 20', 'An inner join keeps only pairs that match. Cy has no orders and order 4 has no customer, so neither appears.'],
        [
          ['Ada 50, Ada 30, Bo 20, Cy NULL, NULL 99', 'That would be a full join. An inner join drops rows with no match on the other side.'],
          ['Ada 50, Bo 20', 'Ada has two orders, so she appears twice.'],
          ['Ada, Bo, Cy', 'The query selects the name and the amount, and Cy has no matching order.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT c.name, o.amount\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nORDER BY o.id;', verify: sql('SELECT c.name, o.amount FROM customers c JOIN orders o ON o.customer_id = c.id ORDER BY o.id', [['Ada', 50], ['Ada', 30], ['Bo', 20]]) },
      ),
      { goDeeper: [DOC] },
    ),
    piece(
      'LEFT JOIN keeps everyone on the left',
      [
        P('An **inner join** drops rows that have no match. A **LEFT JOIN** keeps **every row from the left table** and fills in NULL where the right table has nothing. Use it when you want all customers, whether or not they ordered.'),
      ],
      mc(
        'q2',
        'What does this query return?',
        ['Ada 2, Bo 1, Cy 0', 'The left join keeps Cy even though she has no orders, and `COUNT(o.id)` counts only real order ids, so her count is 0.'],
        [
          ['Ada 2, Bo 1', 'That would be the result of an inner join, which drops Cy.'],
          ['Ada 2, Bo 1, Cy 1', '`COUNT(o.id)` skips NULLs. Cy has no matching order, so her `o.id` is NULL and counts as 0.'],
          ['Ada 3, Bo 1, Cy 0', 'Ada has two orders, not three.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT c.name, COUNT(o.id)\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name\nORDER BY c.name;', verify: sql('SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.name ORDER BY c.name', [['Ada', 2], ['Bo', 1], ['Cy', 0]]) },
      ),
    ),
    piece(
      'Finding what has no match',
      [
        P('A handy trick: after a left join, rows with no match have NULL in the right table\'s columns. Filtering for that NULL gives you "customers with no orders".'),
      ],
      mc(
        'q3',
        'What does this query return?',
        ['Cy', 'The left join gives Cy a NULL `o.id` because she has no orders. `WHERE o.id IS NULL` keeps exactly those customers.'],
        [
          ['Ada and Bo', 'They have orders, so their `o.id` is not NULL.'],
          ['Ada, Bo and Cy', 'The filter removes everyone who has at least one order.'],
          ['No rows', 'Cy has no order, so one row qualifies.'],
        ],
        { kind: 'predict', mono: true, code: 'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;', verify: sql('SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL', [['Cy']]) },
      ),
    ),
    piece(
      'Forgetting the ON condition',
      [
        P('Without a matching rule, a join pairs **every row of one table with every row of the other**. Three customers and four orders give 3 × 4 = 12 rows, almost all of them nonsense. It is one of the most common SQL mistakes, and on big tables it can run for ages.'),
      ],
      fixbug(
        'q4',
        'This query returns 12 rows instead of the 3 real matches. Find the line, then pick the fix.',
        [
          [0, 'SELECT c.name, o.amount'],
          [0, 'FROM customers c'],
          [0, 'JOIN orders o'],
        ],
        3,
        'JOIN orders o ON o.customer_id = c.id',
        [
          ['JOIN orders o ON c.id = c.id', 'This compares a column with itself, which is always true, so you still get every combination.'],
          ['JOIN orders o ON o.id = c.id', 'This matches order ids to customer ids, which are unrelated numbers. The link is `customer_id`.'],
          ['LEFT JOIN orders o', 'Still no matching rule. A left join without a condition also pairs every row.'],
        ],
        {
          lineWhy: { 1: 'Selecting the two columns is fine.', 2: 'The first table is fine.' },
          correct: 'The `ON` rule tells the database which order belongs to which customer: `customer_id` points at `customers.id`.',
          verify: sql('SELECT c.name, o.amount FROM customers c JOIN orders o ON o.customer_id = c.id ORDER BY o.id', [['Ada', 50], ['Ada', 30], ['Bo', 20]]),
        },
      ),
    ),
    piece(
      'Which join?',
      [
        TABLE(
          ['Join', 'Keeps', 'Typical use'],
          ['`INNER JOIN` (or `JOIN`)', 'Only rows that match on both sides', 'Orders with their customers'],
          ['`LEFT JOIN`', 'All rows on the left, with NULLs when unmatched', 'All customers, with or without orders'],
        ),
        NOTE('`RIGHT JOIN` is the mirror image, and `FULL JOIN` keeps both sides. In practice, most people write left joins and swap the table order.'),
      ],
      mc(
        'q5',
        'A report must list every product, including products that nobody has bought yet, with the number of sales. Which join fits?',
        ['A left join from `products` to `sales`', 'A left join keeps every product on the left, even those with no sales, and the count shows 0 for them.'],
        [
          ['An inner join between `products` and `sales`', 'An inner join would silently drop products that were never sold.'],
          ['A join with no `ON` condition', 'That pairs every product with every sale, which gives wrong numbers.'],
          ['No join: just query `sales`', 'Products with no sales would not appear in the sales table at all.'],
        ],
      ),
    ),
    piece(
      'Joins and speed',
      [
        P('A join must find the matching row for each row in the other table. If the join column has no **index**, the database may scan the whole table for every lookup, which gets slow fast. Foreign key columns used in joins are the first place to add an index. You will see how in the lesson on indexes.'),
      ],
      mc(
        'q6',
        'A report joining `orders` to `customers` was fast with 1,000 orders and takes minutes with 10 million. Which is the most likely cause?',
        ['The join column `orders.customer_id` has no index, so the database scans for each match.', 'Without an index the work grows with the table size for every lookup, so it slows dramatically as data grows.'],
        [
          ['The customer names are too short.', 'Name length has no real effect on join speed.'],
          ['SQL cannot join large tables.', 'Databases join huge tables routinely, given suitable indexes.'],
          ['Joins only work on three or fewer rows.', 'There is no such limit.'],
        ],
      ),
    ),
  ],
  summary: [
    'A join combines rows from two tables where a rule after `ON` matches, usually a foreign key to a primary key.',
    'An inner join keeps only matches. A left join keeps every row on the left and uses NULL where nothing matches.',
    'A left join plus `WHERE right.id IS NULL` finds rows with no match.',
    'Always include the `ON` condition, and index the join columns on large tables.',
  ],
  goDeeper: [DOC, { label: 'Use The Index, Luke: joins', url: 'https://use-the-index-luke.com/sql/join' }],
})
