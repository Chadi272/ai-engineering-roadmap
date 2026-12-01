// Foundation boss level (Builder): design an orders database. Scores use simplified teaching rules.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  customers: [
    { id: 'repeat', label: 'Customer details repeated on every order row', desc: 'No join needed to read an order, but the same address is stored many times.' },
    { id: 'table', label: 'A separate customers table', desc: 'Each customer is stored once, and orders point to it by id.' },
  ],
  keys: [
    { id: 'none', label: 'No keys or constraints', desc: 'Anything can be stored, including duplicates and orders for customers that do not exist.' },
    { id: 'pk', label: 'Primary keys only', desc: 'Every row has a unique id, but nothing links tables or forbids missing values.' },
    { id: 'full', label: 'Primary keys, foreign keys and NOT NULL', desc: 'Rows are unique, orders must point at a real customer, and required values cannot be empty.' },
  ],
  indexes: [
    { id: 'none', label: 'No indexes (only the primary key)', desc: 'Every search scans the whole table.' },
    { id: 'customer', label: 'Index on orders.customer_id', desc: 'Looking up one customer\'s orders becomes a quick search.' },
    { id: 'customer_date', label: 'Indexes on customer_id and on created_at', desc: 'Customer lookups and date-range reports are both fast.' },
    { id: 'everything', label: 'An index on every column', desc: 'Helps many reads, but every write must update every index.' },
  ],
  items: [
    { id: 'text', label: 'Order items stored as text inside the order', desc: 'One column such as "pen x2, ink x1". Easy to write, hard to query.' },
    { id: 'table', label: 'A separate order_items table', desc: 'One row per item, linked to the order by a foreign key.' },
  ],
  report: [
    { id: 'live', label: 'Compute the monthly report from raw orders each time', desc: 'Always up to date, and slow on 20 million rows.' },
    { id: 'summary', label: 'Build a summary table every night', desc: 'Reports read a small pre-computed table. Slightly out of date until the next refresh.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let query = 30
  let integ = 30
  let eff = 90
  const lines = []
  const add = (slot, text, dq, di, de) => {
    query += dq
    integ += di
    eff += de
    lines.push({ slot, text, d: { query: fmt(dq), integrity: fmt(di), efficiency: fmt(de) } })
  }

  if (c.customers === 'repeat') {
    add('Customer data', 'Reading an order needs no join, but one address change means editing many rows, and the copies can disagree.', 6, -14, -18)
  } else {
    add('Customer data', 'Each customer is stored once, so a change happens in one place and cannot contradict itself.', 0, 14, 0)
  }

  const keys = { none: [0, 0, 0, 'Nothing stops duplicate rows or orders for customers that do not exist.'], pk: [0, 14, -1, 'Unique ids stop duplicates, but nothing links orders to real customers.'], full: [0, 24, -2, 'The database itself refuses orphan orders, duplicates and missing required values.'] }[c.keys]
  add('Keys and constraints', keys[3], keys[0], keys[1], keys[2])

  const ix = {
    none: [0, 0, 'Every search reads all 20 million rows.'],
    customer: [22, -5, 'Finding one customer\'s orders becomes a quick index search.'],
    customer_date: [30, -9, 'Customer lookups and date-range reports both use an index.'],
    everything: [32, -28, 'A few more reads get faster, but every insert and update must maintain every index, and storage balloons.'],
  }[c.indexes]
  add('Indexes', ix[2], ix[0], 0, ix[1])

  if (c.items === 'table') {
    add('Order items', 'One row per item can be counted, joined and checked against products.', 4, 12, -3)
  } else {
    add('Order items', 'A text list cannot be validated or searched properly, so questions such as "who bought pens?" are slow and unreliable.', -6, -12, 4)
  }

  if (c.report === 'summary') {
    add('Monthly report', 'A nightly summary table is tiny, so reports are quick. It lags the live data by up to a day.', 14, 0, -6)
  } else {
    add('Monthly report', 'Each report scans millions of orders, which is slow and loads the database.', -8, 0, 0)
  }

  return {
    scores: { query: Math.round(CLAMP(query)), integrity: Math.round(CLAMP(integ)), efficiency: Math.round(CLAMP(eff)) },
    lines,
  }
}

export default {
  id: 'design-orders-db',
  title: 'Build: design an orders database',
  module: 'foundation',
  minutes: 8,
  brief:
    'An online shop stores about 20 million orders. Customers look up their own orders all day, finance runs monthly reports, and the data must stay correct. Design the tables, keys and indexes so reads are fast, the data is trustworthy and the database does not waste space or slow down writes.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the trade-offs from the SQL lessons.',
  baseNote: 'Every score starts from a base (read speed 30, integrity 30, efficiency 90), and each choice adds or removes points.',
  metrics: [
    { id: 'query', label: 'Read speed', goal: 75, short: 'Reads' },
    { id: 'integrity', label: 'Integrity', goal: 70, short: 'Integrity' },
    { id: 'efficiency', label: 'Efficiency', goal: 55, short: 'Efficiency' },
  ],
  defaults: { customers: 'repeat', keys: 'none', indexes: 'none', items: 'text', report: 'live' },
  slots: [
    { id: 'customers', label: 'Customer data', options: OPTIONS.customers },
    { id: 'keys', label: 'Keys and constraints', options: OPTIONS.keys },
    { id: 'indexes', label: 'Indexes', options: OPTIONS.indexes },
    { id: 'items', label: 'Order items', options: OPTIONS.items },
    { id: 'report', label: 'Monthly report', options: OPTIONS.report },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    query: 'Read speed is below the goal. Which choices let the database jump to rows instead of scanning, or avoid recomputing the same report?',
    integrity: 'Integrity is below the goal. Where can the database itself refuse bad data, and where is the same fact stored more than once?',
    efficiency: 'Efficiency is below the goal. Which choices add storage or make every write do extra work?',
  },
  reflections: [
    {
      when: (c) => c.report === 'summary',
      prompt: 'Why does a nightly summary table make the monthly report so much faster?',
      options: [
        { id: 'a', text: 'The report reads a small pre-computed table instead of scanning millions of orders, at the price of being up to a day out of date.' },
        { id: 'b', text: 'It deletes old orders so there is less to read.' },
        { id: 'c', text: 'It makes every order query use an index automatically.' },
        { id: 'd', text: 'Databases are faster at night.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The expensive work of adding up millions of rows is done once, ahead of time. Each report then reads a few hundred summary rows. The trade-off is that the numbers lag behind the live data.',
        wrong: {
          b: 'The raw orders are all kept. The summary is an extra, smaller table.',
          c: 'Indexes are a separate tool. A summary table works by pre-computing the answer.',
          d: 'Time of day has nothing to do with it. The saving comes from doing the work once.',
        },
      },
    },
    {
      when: (c) => c.keys === 'full' && c.customers === 'table',
      prompt: 'What does the foreign key from orders to customers protect against?',
      options: [
        { id: 'a', text: 'Orders that point at a customer who does not exist.' },
        { id: 'b', text: 'Customers who place too many orders.' },
        { id: 'c', text: 'Slow queries on the customers table.' },
        { id: 'd', text: 'Two customers having the same name.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With the constraint in place, the database rejects an order whose `customer_id` has no matching customer, so such orphans can never be created.',
        wrong: {
          b: 'A foreign key says nothing about how many orders a customer places.',
          c: 'Speed comes from indexes. A foreign key is a correctness rule.',
          d: 'Names are not unique identifiers. The foreign key links ids, not names.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why is a separate customers table better than repeating customer details on every order?',
      options: [
        { id: 'a', text: 'Each fact is stored once, so it can be changed in one place and cannot contradict itself.' },
        { id: 'b', text: 'It always makes every query faster.' },
        { id: 'c', text: 'Repeating data is not allowed in SQL.' },
        { id: 'd', text: 'It removes the need for primary keys.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Normalization stores each fact once. An address change is a single update, rather than a risky edit of thousands of rows that may disagree afterwards.',
        wrong: {
          b: 'It adds a join, so a read can be slightly slower, which indexes then fix.',
          c: 'SQL allows repetition. It is the design that makes it risky.',
          d: 'You need primary keys even more, to link the tables.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'Use The Index, Luke', url: 'https://use-the-index-luke.com/' },
    { label: 'CMU 15-445 Database Systems (course)', url: 'https://15445.courses.cs.cmu.edu/' },
  ],
}
