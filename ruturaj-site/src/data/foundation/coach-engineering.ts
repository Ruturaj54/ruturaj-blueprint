import type { Coach } from '@/engine/types';

/**
 * Coaching for Course 3 · AI Engineering. Same shape as the other courses:
 * the recommendation apart from the evidence, and a proof a recruiter can
 * open. Evidence lines say whose claim they are: the roadmap he shared, or
 * general advice.
 */
export const ENGINEERING_COACH: Record<string, Coach> = {
  'ae-ship': {
    doThis: 'Type the tutorial, do not read it: one repo, one commit per section. Then wrap a model from Course 1 in a /predict endpoint and give it a Dockerfile.',
    why: 'The roadmap you shared calls deployment the line between AI engineers and data scientists; FastAPI and Docker are the tools it names for it.',
    harder: 'Add a health check, request logging and a 100-request load test; write the p95 latency in the README.',
    proof: 'Repo with the API, the Dockerfile and a README showing a curl call and its response',
  },
  'ae-agents': {
    doThis: 'Build each module’s graph yourself before you look at the solution, and keep growing one agent through the whole course.',
    why: 'The roadmap names LangGraph as the framework to learn deeply for stateful, multi-step agents; prompt injection is a known attack on any agent that reads untrusted text (general advice).',
    harder: 'Attack your own agent with five injections from the OWASP list and log which ones got through and how you stopped them.',
    proof: 'One agent repo: graph diagram, memory, a human-approval step and an injection test log',
  },
  'ae-prompt': {
    doThis: 'Do every exercise in the notebooks, not just the reading. It needs an Anthropic API key, which is paid per use.',
    why: 'Clear prompts, structured output and testing prompts are a baseline for any LLM role (general advice); this is Anthropic’s own hands-on course.',
    harder: 'Write ten test cases for one prompt and measure how many outputs pass, before and after you improve it.',
    proof: 'Completed notebooks · one prompt with a ten-case test sheet and both pass rates',
  },
  'ae-mlops': {
    doThis: 'Log every run of your capstone to Weights & Biases from the first day, and build the capstone in a public repo.',
    why: 'The roadmap’s last step: tracking, evaluation and monitoring are what keeps an AI system working after it ships.',
    harder: 'Add a GitHub Actions workflow that runs your evaluation set on every push and fails below a score you set.',
    proof: 'A live capstone URL · the W&B project · traces · a README with latency, cost per request and the eval score',
  },
  'ae-hf': {
    doThis: 'Run every notebook on a free GPU (Colab or Kaggle) and push your fine-tuned model to the Hugging Face Hub with a model card.',
    why: 'Hugging Face is where open models, datasets and fine-tuning live; LoRA makes fine-tuning fit a free GPU (general advice).',
    harder: 'Fine-tune the same small task twice, full and with LoRA, and compare time, memory and score in a table.',
    proof: 'A model on the Hub with a model card · a LoRA notebook with the comparison table',
  },
  'ae-karpathy': {
    doThis: 'Watch with an empty file open and type every line; pause until your loss matches his. One lecture per sitting, a page of notes after.',
    why: 'The roadmap says this series gives an understanding of transformers that most practitioners never build; it is the closest free path to how models are made.',
    harder: 'Before he writes a backward pass, derive it on paper, then check yours against his.',
    proof: 'Your own micrograd and GPT repos, trained, each with a loss plot',
  },
};
