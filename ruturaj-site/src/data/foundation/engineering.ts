import type { FoundationSubject } from '@/engine/types';

/**
 * Tier 4 — Course 3 · AI Engineering: the steps of the AI-engineer roadmap he
 * shared on 1 Dec 2026 that Courses 1 and 2 do not already teach. Python,
 * data, ML, deep learning, transformers, prompting, RAG, LangChain and agents
 * are in Apna and Five Minute Engineering; what is left is shipping a model,
 * stateful agents, hands-on prompting, MLOps and monitoring, the Hugging Face
 * ecosystem, and building a GPT by hand.
 *
 * Order (our own inference): what an AI-engineer interview and portfolio need
 * soonest first, Karpathy's long series last. Links are the resources the
 * roadmap names, or the official docs where it named none. Budgets are our
 * own estimates: the resource's time plus typing it yourself and notes; where
 * the roadmap quoted hours, the budget sits inside them.
 */

const link = (label: string, url: string) => ({ label, url });
const FASTAPI = link('FastAPI tutorial', 'https://fastapi.tiangolo.com/tutorial/');
const LANGGRAPH = link('LangChain Academy · LangGraph', 'https://academy.langchain.com/courses/intro-to-langgraph');
const WANDB = link('W&B MLOps course', 'https://www.wandb.courses/courses/mlops-course');
const HF = link('Hugging Face NLP course', 'https://huggingface.co/learn/nlp-course/chapter1/1');
const KARPATHY = link('Zero to Hero · karpathy.ai', 'https://karpathy.ai/zero-to-hero.html');

export const ENGINEERING_SUBJECTS: readonly FoundationSubject[] = [
  {
    id: 'ae-ship',
    tier: 4,
    name: 'Ship a model — FastAPI and Docker',
    source: 'Roadmap step 6',
    track: 'ai',
    blurb: 'A model that only runs on your laptop is not a product. Put one behind an API and in a container.',
    milestones: [
      { id: 'ae-fastapi-1', title: 'FastAPI tutorial — first steps, path and query parameters, request bodies with Pydantic, async', proof: 'implement', mandatory: true, estMinutes: 180, link: FASTAPI },
      { id: 'ae-fastapi-2', title: 'Serve a Course 1 model behind FastAPI — a /predict endpoint, validation, clear errors', proof: 'project', mandatory: true, estMinutes: 150, link: FASTAPI },
      { id: 'ae-docker', title: 'Docker — a Dockerfile for your API, build, run, then compose', proof: 'implement', mandatory: true, estMinutes: 180, link: link('Docker: Get started', 'https://docs.docker.com/get-started/') },
    ],
  },
  {
    id: 'ae-agents',
    tier: 4,
    name: 'Agents with LangGraph, safely',
    source: 'Roadmap step 5',
    track: 'ai',
    blurb: 'Stateful agents with memory and a human in the loop, and the attacks every agent has to survive.',
    milestones: [
      { id: 'ae-lg-1', title: 'Introduction to LangGraph, first half — state, graphs, conditional edges, memory', proof: 'implement', mandatory: true, estMinutes: 270, link: LANGGRAPH },
      { id: 'ae-lg-2', title: 'Introduction to LangGraph, second half — human-in-the-loop, multi-agent, long-term memory', proof: 'project', mandatory: true, estMinutes: 270, link: LANGGRAPH },
      { id: 'ae-guard', title: 'Guardrails and prompt injection — the OWASP Top 10 for LLM apps, then defend your agent', proof: 'implement', mandatory: true, estMinutes: 120, link: link('OWASP Top 10 for LLM apps', 'https://owasp.org/www-project-top-10-for-large-language-model-applications/') },
    ],
  },
  {
    id: 'ae-prompt',
    tier: 4,
    name: 'Prompting Claude, hands-on',
    source: 'Roadmap step 4',
    track: 'ai',
    blurb: 'Anthropic’s own interactive course: clear prompts, structured output, chaining and testing.',
    milestones: [
      { id: 'ae-anthropic', title: 'Anthropic’s interactive prompt engineering tutorial — every chapter with its exercises', proof: 'exercise', mandatory: true, estMinutes: 210, link: link('Anthropic tutorial on GitHub', 'https://github.com/anthropics/prompt-eng-interactive-tutorial') },
    ],
  },
  {
    id: 'ae-mlops',
    tier: 4,
    name: 'MLOps, monitoring and a deployed capstone',
    source: 'Roadmap step 6',
    track: 'ai',
    blurb: 'Track experiments, evaluate before you ship, watch it in production, and put one real app online.',
    milestones: [
      { id: 'ae-wandb-1', title: 'Weights & Biases MLOps course, first half — experiment tracking, model registry', proof: 'notes', mandatory: true, estMinutes: 240, link: WANDB },
      { id: 'ae-wandb-2', title: 'Weights & Biases MLOps course, second half — evaluation, CI/CD for models, monitoring', proof: 'implement', mandatory: true, estMinutes: 240, link: WANDB },
      { id: 'ae-observe', title: 'LLM observability — trace a RAG app: latency, token cost and failures per request', proof: 'implement', mandatory: true, estMinutes: 150, link: link('Langfuse docs', 'https://langfuse.com/docs') },
      { id: 'ae-capstone-1', title: 'Capstone, part 1 — a RAG app over your own documents, behind FastAPI, in Docker', proof: 'project', mandatory: true, estMinutes: 240 },
      { id: 'ae-capstone-2', title: 'Capstone, part 2 — tracing, a small evaluation set, deployed on a free tier, README with numbers', proof: 'project', mandatory: true, estMinutes: 240 },
    ],
  },
  {
    id: 'ae-hf',
    tier: 4,
    name: 'Hugging Face and fine-tuning',
    source: 'Roadmap step 3',
    track: 'ai',
    blurb: 'Optional since 5 Dec 2026: it does not fit before the 28 Feb target and the switch does not depend on it, so it waits until after. The library every transformer job uses, and fine-tuning that fits a free GPU.',
    milestones: [
      { id: 'ae-hf-1', title: 'Hugging Face course chapters 1–2 — pipelines, models and tokenizers', proof: 'notes', mandatory: false, estMinutes: 240, link: HF },
      { id: 'ae-hf-2', title: 'Hugging Face course chapters 3–4 — fine-tune a pretrained model, share it on the Hub', proof: 'implement', mandatory: false, estMinutes: 240, link: HF },
      { id: 'ae-lora', title: 'LoRA and QLoRA with PEFT — fine-tune a small model on your own data', proof: 'project', mandatory: false, estMinutes: 180, link: link('Hugging Face PEFT docs', 'https://huggingface.co/docs/peft/index') },
    ],
  },
  {
    id: 'ae-karpathy',
    tier: 4,
    name: 'Neural Networks: Zero to Hero',
    source: 'Roadmap step 3 · Andrej Karpathy',
    track: 'ai',
    blurb: 'Optional since 5 Dec 2026: it does not fit before the 28 Feb target and the switch does not depend on it, so it waits until after. Backprop, a language model and a GPT, built from scratch in Python. The understanding most practitioners skip.',
    milestones: [
      { id: 'ae-kp-1', title: 'Lecture 1 — micrograd: backpropagation from scratch', proof: 'implement', mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: 'ae-kp-2', title: 'Lecture 2 — makemore, part 1: a bigram language model', proof: 'implement', mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: 'ae-kp-3', title: 'Lecture 3 — makemore, part 2: an MLP', proof: 'implement', mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: 'ae-kp-4', title: 'Lecture 4 — makemore, part 3: activations, gradients, BatchNorm', proof: 'implement', mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: 'ae-kp-5', title: 'Lecture 5 — makemore, part 4: backprop by hand', proof: 'implement', mandatory: false, estMinutes: 180, link: KARPATHY },
      { id: 'ae-kp-6', title: 'Lecture 6 — makemore, part 5: a WaveNet', proof: 'implement', mandatory: false, estMinutes: 150, link: KARPATHY },
      { id: 'ae-kp-7', title: 'Lecture 7 — build GPT from scratch, in code', proof: 'project', mandatory: false, estMinutes: 240, link: KARPATHY },
      { id: 'ae-kp-8', title: 'Lecture 8 — build the GPT tokenizer', proof: 'implement', mandatory: false, estMinutes: 210, link: KARPATHY },
      { id: 'ae-kp-9', title: 'Lecture 9 — reproduce GPT-2 (124M)', proof: 'project', mandatory: false, estMinutes: 360, link: KARPATHY },
    ],
  },
  {
    id: 'ae-extra',
    tier: 4,
    name: 'Second passes (optional)',
    source: 'Roadmap steps 1–3',
    track: 'ai',
    blurb: 'Free courses the roadmap names for ground Course 1 already covers. Open one only when a topic did not land.',
    milestones: [
      { id: 'ae-kaggle', title: 'Kaggle Learn — Python, Pandas, Intro to ML, Intermediate ML (the roadmap quotes 20–25 h)', proof: 'exercise', mandatory: false, estMinutes: 1350, link: link('Kaggle Learn', 'https://www.kaggle.com/learn') },
      { id: 'ae-fastai', title: 'fast.ai Practical Deep Learning, lessons 1–8 (the roadmap quotes 30–40 h)', proof: 'implement', mandatory: false, estMinutes: 2100, link: link('fast.ai course', 'https://course.fast.ai/') },
      { id: 'ae-git', title: 'Pro Git, chapters 1–3 and 5 — branching, rebasing, team workflows (the roadmap quotes 4–6 h)', proof: 'notes', mandatory: false, estMinutes: 300, link: link('Pro Git book', 'https://git-scm.com/book/en/v2') },
    ],
  },
];
