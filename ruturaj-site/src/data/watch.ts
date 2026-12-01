/**
 * What to watch, in Hindi, Hinglish or English: one main pick per subject and
 * a backup, so no evening is spent choosing a video. Labels: the picks are
 * general advice (widely used free resources, each checked to exist); the
 * "use" lines and the order are our own inference. Links are channel pages,
 * official course pages or YouTube searches, because a search never goes
 * stale the way a single video link can.
 */

export type WatchLang = 'Hindi' | 'Hinglish' | 'English';
export type WatchArea = 'hld' | 'lld' | 'dsa' | 'ai' | 'llm' | 'ship';

export interface WatchPick {
  id: string;
  area: WatchArea;
  name: string;
  by?: string;
  lang: WatchLang;
  url: string;
  /** When and how to use it, in one line. */
  use: string;
  /** The first pick for its subject. */
  main?: boolean;
}

export const WATCH_AREA_LABEL: Record<WatchArea, string> = {
  hld: 'System design',
  lld: 'Low-level design',
  dsa: 'DSA, a second explanation',
  ai: 'AI, after Course 1',
  llm: 'Building with LLMs',
  ship: 'Shipping AI: serving and MLOps',
};

export const ytSearch = (q: string): string => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export const WATCH: readonly WatchPick[] = [
  { id: 'w-gkcs', area: 'hld', name: 'Gaurav Sen', lang: 'English', url: 'https://www.youtube.com/@gkcs', use: 'Concepts and classic designs from first principles. Start here for each foundation topic.', main: true },
  { id: 'w-cc-hld', area: 'hld', name: 'Concept && Coding', by: 'Shrayansh Jain', lang: 'Hinglish', url: ytSearch('Concept && Coding Shrayansh high level design'), use: 'The same topics in Hindi, when an English video did not land.', main: true },
  { id: 'w-bbg', area: 'hld', name: 'ByteByteGo', by: 'Alex Xu', lang: 'English', url: 'https://www.youtube.com/@ByteByteGo', use: 'Short animated recaps. Watch one after a topic as revision, not instead of it.' },
  { id: 'w-hello', area: 'hld', name: 'Hello Interview', lang: 'English', url: ytSearch('Hello Interview system design'), use: 'Full design rounds. Watch one before each practice design, then design it yourself.' },
  { id: 'w-cc-lld', area: 'lld', name: 'Concept && Coding', by: 'Shrayansh Jain', lang: 'Hinglish', url: ytSearch('Concept && Coding Shrayansh low level design'), use: 'SOLID, design patterns and the classic LLD problems, coded in Java.', main: true },
  { id: 'w-sudo', area: 'lld', name: 'sudoCODE', by: 'Yogita Sharma', lang: 'English', url: ytSearch('sudoCODE design patterns'), use: 'Design patterns explained briefly, for a quick second look.' },
  { id: 'w-tuf', area: 'dsa', name: 'takeUforward', by: 'Striver', lang: 'English', url: 'https://www.youtube.com/@takeUforward', use: 'When a pattern from Alpha does not click, his video on it is the second explanation.', main: true },
  { id: 'w-neet', area: 'dsa', name: 'NeetCode', lang: 'English', url: 'https://www.youtube.com/@NeetCode', use: 'After 30 honest minutes on a LeetCode problem: watch the solution, re-solve it cold the next day.' },
  { id: 'w-karpathy', area: 'ai', name: 'Neural Networks: Zero to Hero', by: 'Andrej Karpathy', lang: 'English', url: 'https://karpathy.ai/zero-to-hero.html', use: 'Builds a neural network, then a small GPT, from scratch in Python. The next AI step once Course 1 is done.', main: true },
  { id: 'w-3b1b', area: 'ai', name: 'Neural networks series', by: '3Blue1Brown', lang: 'English', url: ytSearch('3Blue1Brown neural networks'), use: 'The intuition for backpropagation and transformers, drawn out. Watch before Karpathy.' },
  { id: 'w-campusx', area: 'ai', name: 'CampusX', by: 'Nitish Singh', lang: 'Hindi', url: ytSearch('CampusX 100 days of deep learning'), use: 'Deep learning in Hindi, for a second pass on anything Karpathy moves through fast.' },
  { id: 'w-anthropic', area: 'llm', name: 'Anthropic courses', by: 'anthropics/courses on GitHub', lang: 'English', url: 'https://github.com/anthropics/courses', use: 'API basics, prompting, evaluations and tool use, as notebooks you run.', main: true },
  { id: 'w-academy', area: 'llm', name: 'Anthropic Academy', lang: 'English', url: 'https://anthropic.skilljar.com', use: 'Free short courses on building with Claude and the Model Context Protocol.' },
  // From the AI-engineer roadmap he shared on 1 Dec 2026 (its links, its order).
  { id: 'w-fastai', area: 'ai', name: 'Practical Deep Learning for Coders', by: 'fast.ai', lang: 'English', url: 'https://course.fast.ai/', use: 'Top-down: working models first, theory after. A second pass on the deep-learning parts of Course 1.' },
  { id: 'w-hf', area: 'ai', name: 'Hugging Face NLP course', by: 'huggingface.co', lang: 'English', url: 'https://huggingface.co/learn/nlp-course/chapter1/1', use: 'Pipelines, tokenizers, fine-tuning and datasets. Chapters 1 to 4 right after the Transformers modules.' },
  { id: 'w-dlai', area: 'llm', name: 'DeepLearning.AI short courses', lang: 'English', url: 'https://www.deeplearning.ai/short-courses/', use: 'One- to two-hour courses on prompting, RAG and agents; take the one that matches the week’s module.' },
  { id: 'w-langgraph', area: 'llm', name: 'Introduction to LangGraph', by: 'LangChain Academy', lang: 'English', url: 'https://academy.langchain.com/courses/intro-to-langgraph', use: 'Stateful agents, memory and human-in-the-loop, hands-on. After the Agentic AI modules.' },
  { id: 'w-fastapi', area: 'ship', name: 'FastAPI tutorial', by: 'fastapi.tiangolo.com', lang: 'English', url: 'https://fastapi.tiangolo.com/tutorial/', use: 'Put a model behind an API, the standard way. Then build one for your own project.', main: true },
  { id: 'w-wandb', area: 'ship', name: 'MLOps course', by: 'Weights & Biases', lang: 'English', url: 'https://www.wandb.courses/courses/mlops-course', use: 'Experiment tracking, model evaluation, CI/CD for models and monitoring.' },
];

export const watchFor = (area: WatchArea): WatchPick[] => WATCH.filter((w) => w.area === area);

/**
 * A YouTube search per system design topic. The app offers it in English and
 * with "in hindi" added; the searches are ours, the results are YouTube's.
 */
export const DESIGN_SEARCH: Readonly<Record<string, string>> = {
  'sd-method': 'system design interview framework step by step',
  'sd-estimate': 'back of the envelope estimation system design',
  'sd-web': 'what happens when you type a URL in the browser',
  'sd-scale': 'horizontal vs vertical scaling load balancer',
  'sd-cache': 'caching strategies system design',
  'sd-url': 'design a URL shortener system design',
  'sd-solid': 'SOLID principles java',
  'sd-db': 'SQL vs NoSQL database indexing system design',
  'sd-replication': 'database replication leader follower',
  'sd-sharding': 'consistent hashing sharding',
  'sd-ratelimit': 'design a rate limiter system design',
  'sd-patterns': 'design patterns java strategy factory observer',
  'sd-cap': 'CAP theorem PACELC',
  'sd-queues': 'kafka message queue system design',
  'sd-feed': 'design news feed system design',
  'sd-parking': 'parking lot low level design java',
  'sd-chat': 'design a chat application system design',
  'sd-notify': 'design a notification system',
  'sd-lru': 'LRU cache design java',
  'sd-reliability': 'circuit breaker retry backoff explained',
  'sd-observability': 'observability logs metrics traces SLO',
  'sd-kv': 'design a distributed key value store',
  'sd-elevator': 'elevator system low level design',
  'sd-security': 'OAuth JWT authentication explained',
  'sd-typeahead': 'design typeahead autocomplete system design',
  'sd-drive': 'design file storage sync system design dropbox',
  'sd-splitwise': 'splitwise low level design',
  'sd-storage': 'object storage CDN system design',
  'sd-booking': 'movie ticket booking low level design',
  'sd-txn': 'saga pattern two phase commit',
  'sd-video': 'design video streaming system design',
  'sd-ride': 'design ride sharing system design',
  'sd-crawler': 'design a web crawler system design',
  'sd-ratelimit-lld': 'rate limiter low level design java',
  'sd-vending': 'vending machine low level design state pattern',
  'sd-search': 'inverted index elasticsearch explained',
  'sd-geo': 'geohash quadtree explained',
};
