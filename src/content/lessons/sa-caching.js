import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const PRIMER = { label: 'System design primer: cache', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-caching',
  title: 'Caching strategies',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Why caches work',
      [
        P('A **cache** keeps a copy of data that is slow or expensive to get, in something much faster, usually memory. The first request pays the full price. Later requests for the same thing are cheap.'),
        P('Caching works because real traffic is lopsided: a small share of the data accounts for most of the requests.'),
      ],
      mc(
        'q1',
        'A product page makes the database do 40 ms of work. The same page is requested thousands of times an hour and rarely changes. What is the best way to speed it up?',
        ['Cache the page or its data in fast memory, and serve repeat requests from there.', 'The result is the same every time, so computing it once and reusing it saves nearly all of the 40 ms per request.'],
        [
          ['Delete the database.', 'The data still has to come from somewhere. A cache only avoids repeating the work.'],
          ['Make the page longer.', 'This adds work and does nothing for the slow lookup.'],
          ['Ask users to wait.', 'Caching removes the wait instead of asking users to accept it.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'Cache-aside',
      [
        P('The most common pattern is **cache-aside**: the application looks in the cache first. On a **hit** it uses the cached value. On a **miss** it loads from the database, stores the result in the cache, then returns it.'),
      ],
      arrange(
        'q2',
        'Tap the lines in order to build a cache-aside lookup.',
        [
          [0, 'def get_user(user_id):'],
          [1, 'user = cache.get(user_id)'],
          [1, 'if user is None:'],
          [2, 'user = db.load(user_id)'],
          [2, 'cache.set(user_id, user)'],
          [1, 'return user'],
        ],
        {
          solution: 'def  →  cache.get  →  if miss  →  db.load  →  cache.set  →  return',
          correct: 'Right. Check the cache, and only on a miss go to the database and then store the result so the next request is a hit.',
          wrong: 'Not yet. Look in the cache first. The database is only used on a miss, and the result is saved to the cache before returning.',
          verify: [{ py: 'class Cache:\n    def __init__(self): self.d = {}\n    def get(self, k): return self.d.get(k)\n    def set(self, k, v): self.d[k] = v\n\nclass DB:\n    def __init__(self): self.loads = 0\n    def load(self, k):\n        self.loads += 1\n        return "user" + str(k)\n\ncache, db = Cache(), DB()\n\ndef get_user(user_id):\n    user = cache.get(user_id)\n    if user is None:\n        user = db.load(user_id)\n        cache.set(user_id, user)\n    return user\n\nget_user(1)\nget_user(1)\nprint(db.loads)', expect: '1' }],
        },
      ),
    ),
    piece(
      'Eviction: what to throw out',
      [
        P('A cache is small, so something has to leave when it is full. The popular rule is **LRU**, least recently used: evict the item that has gone unused for the longest time. Python\'s `functools.lru_cache` does exactly that.'),
      ],
      predict(
        'q3',
        'What does this print? It counts how many times `f` actually runs, that is, the cache misses.',
        'from functools import lru_cache\n\ncalls = 0\n\n@lru_cache(maxsize=2)\ndef f(x):\n    global calls\n    calls += 1\n    return x * 2\n\nf(1)\nf(2)\nf(1)\nf(3)\nf(2)\nprint(calls)',
        ['4', 'f(1) and f(2) miss. f(1) hits and becomes the most recent. f(3) misses and evicts f(2), the least recently used. f(2) then misses again, so there are 4 misses.'],
        [
          ['3', 'f(2) was evicted when f(3) arrived, because it was the least recently used, so asking for it again is a miss.'],
          ['5', 'The second f(1) was a hit, so f did not run again for it.'],
          ['2', 'The cache holds only two values, so more than two misses happen as values are evicted.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing and caches',
      [
        P('Reads are easy to cache. Writes are harder, because a change has to reach both the cache and the database. There are three common approaches.'),
        TABLE(
          ['Strategy', 'How it works', 'Trade-off'],
          ['**Write-through**', 'Write to cache and database together', 'Safe, but each write is slower'],
          ['**Write-behind**', 'Write to cache, save to the database later', 'Fast, but data is lost if the cache dies first'],
          ['**Invalidate**', 'Write to the database and delete the cached copy', 'Simple, but the next read is a miss'],
        ),
      ],
      mc(
        'q4',
        'A system acknowledges each write as soon as it is in the cache and saves it to the database a few seconds later. What is the main risk?',
        ['If the cache fails before the save, recent writes are lost.', 'The data existed only in memory until it was copied to the database. That is the cost of write-behind.'],
        [
          ['Reads become slower.', 'Reads usually become faster. The risk is on the write side.'],
          ['The database becomes read-only.', 'The database simply receives writes a little later.'],
          ['The cache stores too few items.', 'Capacity is a separate matter. The risk is losing unsaved writes.'],
        ],
      ),
    ),
    piece(
      'Stale data',
      [
        P('A cache can hold an old copy after the real data has changed. A **TTL** (time to live) is a simple safeguard: every entry expires after a set time, so a stale value cannot linger forever.'),
        NOTE('Deciding when to invalidate a cache correctly is famously one of the hard problems in computing. TTLs and writing through the cache are the simple, reliable tools.'),
      ],
      mc(
        'q5',
        'A product\'s price changes in the database, but the website keeps showing the old price for hours. What is a simple way to limit how long that can happen?',
        ['Give cached entries a TTL so they expire and get reloaded.', 'After the TTL passes, the next request fetches the fresh price. A shorter TTL means fresher data and more database reads.'],
        [
          ['Remove the cache entirely and never use one.', 'That fixes staleness but loses the speed benefit. A TTL keeps the benefit and limits the staleness.'],
          ['Make the cache bigger.', 'A bigger cache would hold stale entries longer, not shorter.'],
          ['Cache everything permanently.', 'Permanent entries would keep the old price forever.'],
        ],
      ),
    ),
    piece(
      'Caching in AI applications',
      [
        P('Language model calls are slow and cost money, so caching pays off. If many users ask the identical question with identical settings, you can store the model\'s reply and serve it again. A **semantic cache** goes further and matches questions that mean the same thing, using embeddings.'),
        CODE('key = hash(model_name + prompt + str(temperature))'),
        NOTE('Never share cached answers between users when the prompt contains private data. The cache key must include whatever the answer depends on.'),
      ],
      mc(
        'q6',
        'You cache model replies by the user\'s question text only. A support bot answers "What is my account balance?" using each user\'s private data. What goes wrong?',
        ['One user\'s answer could be served to another user who asks the same words.', 'The answer depends on who is asking, but the cache key ignores that. The key must include the user or the data used.'],
        [
          ['Nothing: identical questions always have identical answers.', 'Here the answer depends on private data, so the same words can need different answers for different users.'],
          ['The cache will store too little.', 'The problem is serving the wrong, and private, answer.'],
          ['The model will run out of memory.', 'The risk is a data leak, not memory.'],
        ],
      ),
    ),
  ],
  summary: [
    'A cache keeps hot data in fast memory so repeat requests skip the slow work.',
    'Cache-aside: check the cache, on a miss load from the database and store the result.',
    'LRU evicts the least recently used item. TTLs limit how stale data can get.',
    'Write-through is safe but slower, write-behind is fast but can lose data, and invalidation is simple but makes the next read a miss.',
    'Cache keys must include everything the answer depends on, which matters for private data in AI apps.',
  ],
  goDeeper: [PRIMER, { label: 'Python docs: functools.lru_cache', url: 'https://docs.python.org/3/library/functools.html#functools.lru_cache' }],
})
