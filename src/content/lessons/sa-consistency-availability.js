import { NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const PRIMER = { label: 'System design primer: availability vs consistency, consistency and availability patterns', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-consistency-availability',
  title: 'Availability versus consistency',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 7,
  pieces: [
    piece(
      'The CAP theorem',
      [
        P('When data is stored on several machines, the network between them can fail. This is called a **partition**. The CAP theorem says that during a partition a system must choose between two things:'),
        TABLE(
          ['Choice', 'Means', 'Cost'],
          ['**Consistency**', 'Every read returns the latest write, or an error', 'Some requests are refused'],
          ['**Availability**', 'Every request gets an answer', 'The answer may be out of date'],
        ),
        P('Networks do fail, so in practice you choose between **CP** (consistent, may refuse) and **AP** (available, may be stale).'),
      ],
      mc(
        'q1',
        'Two database servers lose their connection to each other, but both still accept requests. A system that refuses some requests to avoid giving stale data is choosing:',
        ['Consistency (CP)', 'Refusing the requests that might return old data keeps every answer correct, at the cost of availability.'],
        [
          ['Availability (AP)', 'An AP system keeps answering from whichever copy it has, even if it may be stale.'],
          ['Partition tolerance only', 'Partition tolerance means surviving the split. The choice is what to give up during it.'],
          ['Neither: the theorem does not apply.', 'The theorem applies exactly when machines cannot reach each other.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'Which one do you need?',
      [
        P('There is no universally right choice. It depends on the cost of being wrong. Money and stock counts need exact answers. A like counter or a news feed can be a few seconds behind.'),
        NOTE('Weak and **eventual** consistency mean copies catch up later. **Strong** consistency means every reader sees the latest write immediately.'),
      ],
      mc(
        'q2',
        'Which feature most clearly needs strong consistency?',
        ['Withdrawing money from a bank account', 'Two requests must never both spend the same balance, so the system must act on the latest value, even if that means refusing a request for a moment.'],
        [
          ['Showing the number of likes on a post', 'A like count that is off by a few for a few seconds harms nobody. Eventual consistency is fine.'],
          ['Showing a list of suggested videos', 'Slightly stale suggestions are not a problem.'],
          ['Counting page views on a blog', 'An approximate, slightly delayed count is perfectly acceptable.'],
        ],
      ),
    ),
    piece(
      'Counting the nines',
      [
        P('**Availability** is the share of time a service works. It is quoted in "nines": 99.9% is "three nines". It sounds almost perfect, but a year has 8,760 hours.'),
      ],
      predict(
        'q3',
        'How many hours per year of downtime does 99.9% availability allow? What does this print?',
        'hours_per_year = 365 * 24\nprint(round(hours_per_year * 0.001, 2))',
        ['8.76', '0.1% of 8,760 hours is 8.76 hours, which is about 8 hours 45 minutes of allowed downtime each year.'],
        [
          ['0.88', 'That would be 99.99% (four nines). For 99.9%, 0.1% of 8,760 hours is 8.76.'],
          ['87.6', 'That would be 99% (two nines), which allows about 87.6 hours.'],
          ['876.0', 'This would be 90%, which allows 876 hours a year.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Chains and spares',
      [
        P('Components that **all** must work (in a chain) multiply their availabilities, so the result is **lower** than any single one. Components that are **spares** for each other (in parallel) fail only when **all** fail, so the result is **higher**.'),
      ],
      predict(
        'q4',
        'Two services each have 99% availability. What does this print? The first number is both in a chain, the second is two spares in parallel.',
        'a = 0.99\nprint(round(a * a, 4), round(1 - (1 - a) * (1 - a), 4))',
        ['0.9801 0.9999', 'In a chain both must work: 0.99 × 0.99 = 0.9801. As spares, the system fails only if both fail: 1 − 0.01 × 0.01 = 0.9999.'],
        [
          ['0.99 0.99', 'Combining services always changes the figure. A chain is lower and spares are higher.'],
          ['0.9999 0.9801', 'These are the right numbers in the wrong order. A chain is the weaker one.'],
          ['1.98 0.98', 'Availabilities are fractions between 0 and 1 and cannot be added.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Failover',
      [
        P('To stay up, keep a spare. In **active-passive** failover a standby server waits and takes over when the active one fails. In **active-active** both serve traffic, and one carries the load if the other fails.'),
      ],
      mc(
        'q5',
        'Why does adding a standby server for a database improve availability?',
        ['If the main server fails, the standby can take over, so one failure no longer stops the service.', 'Two machines have to fail at once for the service to go down, which is much less likely than one failing.'],
        [
          ['The standby makes the main server faster.', 'A passive standby does not speed anything up. It just waits to take over.'],
          ['The standby removes the need for backups.', 'A standby copies mistakes as well as data. Backups are still needed.'],
          ['The standby makes the data more consistent.', 'More copies make consistency harder, not easier.'],
        ],
      ),
    ),
    piece(
      'Eventual consistency in practice',
      [
        P('With eventual consistency, a write reaches the other copies after a short delay. In the meantime a read from another copy can return old data. Design for that: show the user their own change immediately, and accept that others may see it a moment later.'),
      ],
      mc(
        'q6',
        'A user posts a comment, then refreshes and does not see it for a few seconds. The system keeps copies of data in several regions. What is the most likely explanation?',
        ['Eventual consistency: the refresh read from a copy that had not received the write yet.', 'Copies are updated after a short delay, so a read can briefly return the older state.'],
        [
          ['The comment was lost forever.', 'It appears shortly after. Data is not lost, only delayed.'],
          ['The user\'s internet is too slow.', 'A slow connection would delay the whole page, not hide one change that later appears.'],
          ['Databases cannot store comments.', 'They can. The delay is between copies.'],
        ],
      ),
    ),
  ],
  summary: [
    'During a network partition, a system must choose consistency (refuse some requests) or availability (answer, possibly stale).',
    'Choose by the cost of being wrong: money needs strong consistency, feeds and counters can be eventual.',
    'Availability is quoted in nines: 99.9% still allows about 8.76 hours of downtime a year.',
    'Components in a chain lower availability; spares in parallel raise it.',
  ],
  goDeeper: [PRIMER],
})
