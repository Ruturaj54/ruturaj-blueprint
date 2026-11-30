import type { Priority } from '@/engine/types';

/**
 * System design for the switch: high-level design (HLD) and low-level,
 * object-oriented design (LLD), in study order. Each concept sits just before
 * the practice design that uses it, so a Saturday block is "learn one idea,
 * then design one system with it".
 *
 * Labels: the topic list and what each covers are general advice (the common
 * ground of well-known references, below). The P0–P3 tiers, the minutes and
 * the order are our own inference for a two-year engineer moving to SDE-1/2
 * roles: P0 is what a first design round most often stands on, so every P0
 * topic comes before the first P1 one.
 */

export type DesignGroup = 'method' | 'basics' | 'design' | 'lld';

export interface DesignTopic {
  id: string;
  title: string;
  group: DesignGroup;
  minutes: number;
  tier: Priority;
  /** One line on why it is on the list. */
  why: string;
  /** What to cover, in the order to cover it. */
  covers: string[];
}

export const DESIGN_GROUP_LABEL: Record<DesignGroup, string> = {
  method: 'Method',
  basics: 'Foundations',
  design: 'Practice design',
  lld: 'Low-level design',
};

const t = (id: string, group: DesignGroup, tier: Priority, minutes: number, title: string, why: string, covers: string[]): DesignTopic => ({
  id: `sd-${id}`,
  title,
  group,
  minutes,
  tier,
  why,
  covers,
});

export const DESIGN_TOPICS: readonly DesignTopic[] = [
  t('method', 'method', 'P0', 45, 'The design interview, step by step', 'Every round is graded on structure as much as on the answer.', ['Functional and non-functional requirements', 'Rough estimates', 'API', 'Data model', 'High-level diagram', 'Deep dive on one part', 'Bottlenecks and trade-offs']),
  t('estimate', 'method', 'P0', 45, 'Back-of-the-envelope estimates', 'Numbers decide between one server and a fleet; interviewers ask for them.', ['Requests per second from daily users', 'Storage per year', 'Bandwidth', 'Latency numbers worth knowing', 'Powers of two']),
  t('web', 'basics', 'P0', 60, 'How a request travels', 'The vocabulary every other topic is written in.', ['DNS', 'HTTP and HTTPS', 'TCP versus UDP', 'REST versus gRPC', 'WebSockets and long polling']),
  t('scale', 'basics', 'P0', 60, 'Scaling a service', 'The first move in almost every design.', ['Vertical versus horizontal scaling', 'Stateless services', 'Load balancers, L4 and L7', 'Sessions and sticky routing']),
  t('cache', 'basics', 'P0', 60, 'Caching', 'The cheapest large win in most systems, and a favourite deep dive.', ['Where: client, CDN, application, database', 'Cache-aside, write-through, write-back', 'Eviction: LRU, LFU, TTL', 'Invalidation and stampedes']),
  t('url', 'design', 'P0', 90, 'Design a URL shortener', 'The classic first design: IDs, storage, caching and redirects in one problem.', ['ID generation and collisions', 'Read-heavy traffic and caching', 'Redirect status codes', 'Expiry and analytics']),
  t('solid', 'lld', 'P0', 60, 'OOP and SOLID, in Java', 'LLD rounds open here; your Java DSA work makes it cheap now.', ['Encapsulation, inheritance, polymorphism', 'Single responsibility to dependency inversion', 'Composition over inheritance', 'Interfaces and abstract classes']),
  t('db', 'basics', 'P0', 75, 'Databases', 'The choice every design has to justify.', ['SQL versus NoSQL', 'Indexes and query plans', 'Transactions and isolation levels', 'Normalisation and when to denormalise']),
  t('replication', 'basics', 'P0', 45, 'Replication', 'How systems stay up and read fast.', ['Leader-follower', 'Read replicas and replication lag', 'Failover', 'Multi-leader, briefly']),
  t('sharding', 'basics', 'P0', 60, 'Partitioning and consistent hashing', 'The answer to "what if it does not fit on one machine".', ['Range versus hash partitioning', 'Consistent hashing', 'Hot keys', 'Rebalancing']),
  t('ratelimit', 'design', 'P0', 75, 'Design a rate limiter', 'Small enough to finish, deep enough to probe distributed thinking.', ['Token bucket, leaky bucket, sliding window', 'Where it sits: client, gateway, service', 'A distributed counter', 'What a limited client sees']),
  t('patterns', 'lld', 'P0', 90, 'Design patterns you will actually use', 'Named patterns turn an LLD answer from code into design.', ['Strategy', 'Factory', 'Observer', 'Singleton and its traps', 'Builder', 'Decorator']),
  t('queues', 'basics', 'P0', 75, 'Queues, pub/sub and Kafka basics', 'Decoupling is the second move in most designs.', ['Queue versus pub/sub', 'Kafka: topics, partitions, consumer groups', 'At-least-once and idempotency', 'Retries and dead-letter queues']),
  t('feed', 'design', 'P0', 90, 'Design a news feed', 'Fan-out on write versus read is the trade-off interviewers love.', ['Posting and timeline reads', 'Fan-out on write versus read', 'Celebrity users', 'Ranking, briefly']),
  t('parking', 'lld', 'P0', 75, 'LLD: parking lot', 'The most common LLD warm-up.', ['Entities and relationships', 'Spot allocation strategy', 'Tickets and payment', 'Class diagram, then code']),
  t('chat', 'design', 'P0', 90, 'Design a chat app', 'Real-time delivery, presence and storage in one problem.', ['WebSocket connections at scale', 'Message storage and ordering', 'Delivery and read receipts', 'Presence and last seen']),
  t('lru', 'lld', 'P0', 60, 'LLD: LRU cache', 'Asked as DSA and as design; build it both ways.', ['HashMap plus doubly linked list', 'Capacity and eviction', 'Thread safety', 'Generic types']),
  t('cap', 'basics', 'P1', 45, 'CAP, PACELC and consistency', 'The trade-off language for every distributed answer.', ['CAP and what it really says', 'PACELC', 'Strong, eventual, read-your-writes', 'Quorums']),
  t('notify', 'design', 'P1', 90, 'Design a notification system', 'Queues, retries and third-party providers together.', ['Push, SMS and email providers', 'Templates and user preferences', 'Retries and rate limits', 'Deduplication']),
  t('reliability', 'basics', 'P1', 60, 'Reliability patterns', 'What separates a diagram from a system that survives a bad day.', ['Timeouts and retries with backoff', 'Circuit breakers', 'Bulkheads', 'Graceful degradation']),
  t('observability', 'basics', 'P1', 45, 'Observability and SLOs', 'Your production and CI work is real material here.', ['Logs, metrics, traces', 'SLIs, SLOs, error budgets', 'Alerting on symptoms', 'Debugging a slow request']),
  t('kv', 'design', 'P1', 90, 'Design a distributed key-value store', 'Replication, partitioning and consistency in one system.', ['Partitioning with consistent hashing', 'Replication and quorums', 'Conflict resolution', 'Failure detection']),
  t('elevator', 'lld', 'P1', 75, 'LLD: elevator system', 'State and scheduling in an object model.', ['States and transitions', 'Request scheduling', 'Multiple cars', 'Extensibility']),
  t('security', 'basics', 'P1', 45, 'Security basics', 'Expected in any API you draw.', ['Authentication versus authorisation', 'OAuth 2 and OpenID Connect', 'JWT and sessions', 'TLS and secrets']),
  t('typeahead', 'design', 'P1', 90, 'Design search autocomplete', 'Tries, top-k and caching under tight latency.', ['Trie and top-k', 'Building the index offline', 'Caching hot prefixes', 'Personalisation, briefly']),
  t('drive', 'design', 'P1', 90, 'Design file storage and sync', 'Blob storage, chunking and conflicts.', ['Chunking and deduplication', 'Metadata versus blob storage', 'Sync and conflicts', 'Sharing and permissions']),
  t('splitwise', 'lld', 'P1', 75, 'LLD: expense sharing', 'Clean models and a real algorithm.', ['Users, groups, expenses', 'Split strategies', 'Balance simplification', 'Edge cases']),
  t('storage', 'basics', 'P1', 45, 'Object storage and CDNs', 'Where large files live and how they reach users.', ['Object versus block storage', 'Pre-signed URLs', 'CDN caching and invalidation']),
  t('booking', 'lld', 'P1', 75, 'LLD: movie ticket booking', 'Concurrency in an LLD: two people, one seat.', ['Shows, screens, seats', 'Seat locking', 'Payments and timeouts', 'Concurrency control']),
  t('txn', 'basics', 'P2', 60, 'Distributed transactions', 'For when one database is not the whole story.', ['Two-phase commit', 'Sagas', 'The outbox pattern', 'Idempotent consumers']),
  t('video', 'design', 'P2', 90, 'Design video streaming', 'Pipelines and delivery at scale.', ['Upload and transcoding pipeline', 'Adaptive bitrate', 'CDN delivery', 'Metadata and search']),
  t('ride', 'design', 'P2', 90, 'Design ride sharing', 'Location updates and matching.', ['Location ingestion', 'Geospatial index', 'Matching drivers', 'Trip state']),
  t('crawler', 'design', 'P2', 75, 'Design a web crawler', 'Queues, politeness and deduplication.', ['URL frontier', 'Politeness and robots.txt', 'Deduplication', 'Distributed workers']),
  t('ratelimit-lld', 'lld', 'P2', 60, 'LLD: rate limiter class', 'The same problem from the code side.', ['Interface design', 'Token bucket class', 'Thread safety', 'Testing']),
  t('vending', 'lld', 'P2', 60, 'LLD: vending machine', 'The State pattern, cleanly.', ['States and transitions', 'Inventory', 'Payment and change']),
  t('search', 'basics', 'P3', 45, 'Search basics', 'An overview, for when a design needs search.', ['Inverted index', 'Ranking overview', 'Elasticsearch at a glance']),
  t('geo', 'basics', 'P3', 45, 'Geospatial indexing', 'An overview for location-heavy designs.', ['Geohash', 'Quadtrees', 'Nearby search']),
];

/**
 * Well-known references (general advice): the books and the free repository
 * most system design study plans draw on. Titles and authors only.
 */
export const DESIGN_REFERENCES: ReadonlyArray<{ title: string; by: string; use: string }> = [
  { title: 'System Design Interview – An Insider’s Guide', by: 'Alex Xu', use: 'The practice designs, one chapter per Saturday.' },
  { title: 'Designing Data-Intensive Applications', by: 'Martin Kleppmann', use: 'The why behind databases, replication, partitioning and consistency.' },
  { title: 'The System Design Primer', by: 'open-source repository on GitHub', use: 'Free notes for every foundation topic.' },
  { title: 'Head First Design Patterns', by: 'Eric Freeman and Elisabeth Robson', use: 'The patterns for low-level design rounds.' },
];

export const designTopic = (id: string): DesignTopic | undefined => DESIGN_TOPICS.find((x) => x.id === id);
