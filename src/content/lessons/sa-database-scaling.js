import { NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const PRIMER = { label: 'System design primer: database, replication, sharding', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-database-scaling',
  title: 'Database scaling: replication and sharding',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Replication: more copies for reading',
      [
        P('With **leader-follower replication**, one database (the leader) takes all the writes and copies them to followers. Reads can be spread across the followers. This helps a lot when your app mostly reads, which most apps do.'),
        P('It also adds safety: if the leader fails, a follower can be promoted to take its place.'),
      ],
      mc(
        'q1',
        'An app is slow because the database is overloaded with read queries. Writes are rare. What is the most natural first fix?',
        ['Add read replicas and send read queries to them.', 'Followers hold copies of the data, so reads can be spread across them while the leader handles the few writes.'],
        [
          ['Shard the data across many writers.', 'Sharding helps when writes or total data are too big for one machine. Reads are the problem here, and replicas are simpler.'],
          ['Move every query to the leader.', 'The leader is already overloaded. This would make it worse.'],
          ['Delete old data every minute.', 'Deleting data does not address a read-heavy load.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'Replication lag',
      [
        P('Followers copy the leader\'s changes **after** they happen, so a follower can be a little behind. That delay is **replication lag**. A user who saves a change and immediately reads from a lagging follower may not see their own change.'),
        NOTE('A common fix is to read from the leader for a short time after a user writes, or for pages that must be exact.'),
      ],
      mc(
        'q2',
        'A user updates their profile photo and is shown the old photo on the next page. The app reads from a replica. What is the likely cause?',
        ['Replication lag: the replica has not yet received the update.', 'The write went to the leader, and the read hit a follower that was still a moment behind.'],
        [
          ['The photo file is corrupted.', 'A corrupted file would not show the old photo. This is an old copy of the data.'],
          ['The browser banned the new photo.', 'The cause is on the server side: the replica returned older data.'],
          ['The database does not support images.', 'The update was saved. The read simply came from an older copy.'],
        ],
      ),
    ),
    piece(
      'Sharding: splitting the data',
      [
        P('Replication copies **all** the data to each machine. When the data or the writes are too big for one machine, you **shard**: split the data so each machine holds only a part. A simple rule is to send each record to a shard chosen from its key, such as `user_id % number_of_shards`.'),
      ],
      predict(
        'q3',
        'There are 3 shards. Users are assigned with `user_id % 3`. What does this print?',
        'users = [101, 102, 103, 104]\nprint([u % 3 for u in users])',
        ['[2, 0, 1, 2]', 'The remainders after dividing by 3 are 101 → 2, 102 → 0, 103 → 1 and 104 → 2. So users 101 and 104 share shard 2.'],
        [
          ['[1, 2, 0, 1]', 'Check the remainders again: 101 = 33 × 3 + 2, so it goes to shard 2.'],
          ['[0, 1, 2, 0]', 'That would be the pattern for 99, 100, 101, 102. Work out each remainder.'],
          ['[101, 102, 103, 104]', '`%` gives the remainder, not the number itself.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Adding a shard',
      [
        P('Simple modulo sharding has a nasty side effect: when the number of shards changes, most keys move to a different shard, which means copying huge amounts of data. Techniques such as **consistent hashing** exist to move only a small share of keys.'),
      ],
      predict(
        'q4',
        'Keys 0 to 11 are stored with `key % 3`. The cluster grows to 4 shards, using `key % 4`. How many of the 12 keys land on a different shard? What does this print?',
        'moved = sum(1 for k in range(12) if k % 3 != k % 4)\nprint(moved)',
        ['9', 'Only keys 0, 1 and 2 stay where they were. The other nine land on a different shard, so three quarters of the data would have to be copied.'],
        [
          ['3', 'Only 3 keys stay on the same shard. The other 9 move.'],
          ['0', 'Changing the divisor changes almost every key\'s shard.'],
          ['12', 'Keys 0, 1 and 2 happen to remain on the same shard.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Choosing the shard key',
      [
        P('A good shard key spreads both data **and traffic** evenly. A bad one creates a **hot shard** that gets most of the load while the others sit idle.'),
      ],
      mc(
        'q5',
        'A social app shards its data by country. One country has 60% of all users. What problem will this cause?',
        ['A hot shard: that country\'s shard carries most of the load while the others are mostly idle.', 'The key does not spread the data or traffic evenly, so one machine becomes the bottleneck again.'],
        [
          ['Replication lag.', 'Lag is about copies being behind, not about uneven shard sizes.'],
          ['Faster queries for everyone.', 'Everyone using the big country\'s shard would be slowed, not sped up.'],
          ['Nothing: sharding always balances load.', 'It balances load only if the key spreads data evenly.'],
        ],
      ),
    ),
    piece(
      'SQL, NoSQL and the trade-off',
      [
        TABLE(
          ['', 'Relational (SQL)', 'Many NoSQL stores'],
          ['Strengths', 'Joins, transactions, a strict schema', 'Easy to spread across many machines, flexible shape'],
          ['Weaknesses', 'Harder to shard', 'Weaker guarantees, fewer joins'],
          ['Typical fit', 'Orders, payments, accounts', 'Huge feeds, logs, caches, sessions'],
        ),
        NOTE('Most apps start with one relational database and add replicas. Sharding is a last resort because it makes queries across shards and transactions much harder.'),
      ],
      mc(
        'q6',
        'A new product has 5,000 users and needs transactions for orders and payments. Which database design is the best starting point?',
        ['One relational database, possibly with a read replica later.', 'It handles that load easily and gives you transactions and joins. Sharding adds complexity you do not need yet.'],
        [
          ['A sharded cluster across 20 machines from day one.', 'This adds a lot of complexity for a load that one database handles comfortably.'],
          ['No database, only a cache.', 'A cache can lose data. Orders and payments need a durable store.'],
          ['A new database for every user.', 'Thousands of separate databases would be a maintenance burden and make shared queries nearly impossible.'],
        ],
      ),
    ),
  ],
  summary: [
    'Read replicas spread read load and add safety, but can lag behind the leader.',
    'Sharding splits data across machines by a key, which helps with large data and heavy writes.',
    'Modulo sharding moves most keys when you add a shard, so real systems use techniques such as consistent hashing.',
    'A good shard key spreads load evenly. Start with one relational database and shard only when you must.',
  ],
  goDeeper: [PRIMER],
})
