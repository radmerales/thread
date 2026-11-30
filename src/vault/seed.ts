import type { Edge, NoteNode, Vault } from "../graph/types";

interface SeedNote {
  id: string;
  title: string;
  parent?: string;
  tags: string[];
  summary: string;
}

const NOTES: SeedNote[] = [
  { id: "learning-llms", title: "Learning LLMs", tags: ["start"], summary: "A dependency map for learning large language models: foundations, transformer internals, training, applications, and practice. Pick a branch and go as deep as you need." },
  { id: "foundations", parent: "learning-llms", title: "Foundations", tags: ["basics"], summary: "The math and tooling that make the rest legible. You can move on before mastering all of it, but you will keep coming back." },
  { id: "math", parent: "foundations", title: "Math for LLMs", tags: ["math"], summary: "Three ideas show up everywhere: vectors and matrices, probability distributions, and gradients." },
  { id: "linalg", parent: "math", title: "Linear algebra", tags: ["math"], summary: "Matrices, dot products, and projections. Attention is mostly a sequence of matrix multiplications." },
  { id: "prob", parent: "math", title: "Probability and statistics", tags: ["math"], summary: "Distributions, likelihood, and sampling. Next-token prediction is a distribution over the vocabulary." },
  { id: "calculus", parent: "math", title: "Calculus and optimization", tags: ["math"], summary: "Derivatives and the chain rule, enough to read backpropagation and gradient descent." },
  { id: "python", parent: "foundations", title: "Python and tooling", tags: ["tooling"], summary: "The practical stack: Python, PyTorch, and a machine that can run a small model." },
  { id: "pytorch", parent: "python", title: "PyTorch basics", tags: ["tooling"], summary: "Tensors, modules, autograd, and a training loop you can read end to end." },
  { id: "gpus", parent: "python", title: "GPUs and environments", tags: ["tooling"], summary: "CUDA, VRAM budgets, and the difference between training and inference hardware." },
  { id: "transformers", parent: "learning-llms", title: "How transformers work", tags: ["architecture"], summary: "The architecture behind modern LLMs. Read this branch with a notebook open." },
  { id: "tokenization", parent: "transformers", title: "Tokenization", tags: ["architecture"], summary: "Text becomes integers. Tokenizers decide what the model can see and how context is counted." },
  { id: "embeddings", parent: "transformers", title: "Text embeddings", tags: ["architecture"], summary: "Tokens become vectors, then position and context reshape them layer by layer." },
  { id: "attention", parent: "transformers", title: "Attention", tags: ["architecture"], summary: "The mechanism that lets every token look at every other token in the context window." },
  { id: "selfattention", parent: "attention", title: "Self-attention", tags: ["architecture"], summary: "Queries, keys, and values: the same sequence compared with itself." },
  { id: "multihead", parent: "attention", title: "Multi-head attention", tags: ["architecture"], summary: "Several attention patterns in parallel, each learning a different relationship." },
  { id: "architecture", parent: "transformers", title: "Transformer architecture", tags: ["architecture"], summary: "How blocks stack: attention, feed-forward layers, residuals, and normalization." },
  { id: "encdec", parent: "architecture", title: "Encoder vs decoder", tags: ["architecture"], summary: "Encoder-only, decoder-only, and encoder-decoder models are good at different tasks." },
  { id: "norm", parent: "architecture", title: "Residuals and normalization", tags: ["architecture"], summary: "Residual connections and normalization keep deep stacks trainable." },
  { id: "objectives", parent: "transformers", title: "Training objectives", tags: ["training"], summary: "What the model is trained to predict, and why the objective shapes its behavior." },
  { id: "nexttoken", parent: "objectives", title: "Next-token prediction", tags: ["training"], summary: "Predict the next token from the previous ones. This is the core of a decoder-only LLM." },
  { id: "masked", parent: "objectives", title: "Masked language modeling", tags: ["training"], summary: "Predict hidden tokens from both sides. Useful for embeddings and encoder models." },
  { id: "training", parent: "learning-llms", title: "Training and fine-tuning", tags: ["training"], summary: "How a model goes from random weights to something useful, and how to adapt it." },
  { id: "data", parent: "training", title: "Data pipelines", tags: ["data"], summary: "The corpus and cleaning decisions matter more than most architecture tweaks." },
  { id: "corpus", parent: "data", title: "Pretraining data", tags: ["data"], summary: "Web text, books, code, and curated datasets. Deduplication and filtering are the real work." },
  { id: "cleaning", parent: "data", title: "Data cleaning", tags: ["data"], summary: "Remove boilerplate, deduplicate, and filter low-quality or unsafe text before training." },
  { id: "pretraining", parent: "training", title: "Pretraining", tags: ["training"], summary: "The expensive run: next-token prediction over a very large corpus." },
  { id: "optimizers", parent: "pretraining", title: "Optimizers and schedules", tags: ["training"], summary: "AdamW, learning-rate schedules, warmup, and gradient clipping." },
  { id: "scaling", parent: "pretraining", title: "Scaling laws", tags: ["training"], summary: "How loss falls with parameters, data, and compute, and why Chinchilla-style ratios matter." },
  { id: "finetuning", parent: "training", title: "Fine-tuning", tags: ["training"], summary: "Adapt a pretrained model to instructions, a domain, or a style." },
  { id: "sft", parent: "finetuning", title: "Supervised fine-tuning", tags: ["training"], summary: "Train on demonstrations of the behavior you want, usually instruction-response pairs." },
  { id: "lora", parent: "finetuning", title: "LoRA and adapters", tags: ["training"], summary: "Freeze the base model and train small low-rank adapters instead." },
  { id: "alignment", parent: "training", title: "Alignment", tags: ["alignment"], summary: "Make the model helpful and safe, not merely fluent." },
  { id: "rlhf", parent: "alignment", title: "RLHF and preferences", tags: ["alignment"], summary: "Train a reward model, then optimize the policy against it with PPO." },
  { id: "dpo", parent: "alignment", title: "Direct preference optimization", tags: ["alignment"], summary: "Optimize preferences directly from chosen and rejected pairs, without a separate reward model." },
  { id: "applications", parent: "learning-llms", title: "Using LLMs", tags: ["applications"], summary: "What people actually build with LLMs, from prompts to agents." },
  { id: "prompting", parent: "applications", title: "Prompting", tags: ["prompting"], summary: "Steer a model without changing its weights. Start here before fine-tuning." },
  { id: "fewshot", parent: "prompting", title: "Zero-shot and few-shot", tags: ["prompting"], summary: "Show a few examples in the prompt and let the model infer the pattern." },
  { id: "cot", parent: "prompting", title: "Chain-of-thought", tags: ["prompting"], summary: "Ask for intermediate reasoning. It often helps, but it is not a guarantee." },
  { id: "retrieval", parent: "applications", title: "Retrieval-augmented generation", tags: ["rag"], summary: "Give the model relevant documents at inference time instead of hoping it memorized them." },
  { id: "vectors", parent: "retrieval", title: "Vector search", tags: ["rag"], summary: "Embed chunks, index them, and fetch the nearest neighbors for a query." },
  { id: "chunking", parent: "retrieval", title: "Chunking and reranking", tags: ["rag"], summary: "Split documents into retrievable pieces; chunk size and reranking decide quality." },
  { id: "evaluation", parent: "applications", title: "Evaluation", tags: ["evaluation"], summary: "Measure whether the system is good, not just impressive in a demo." },
  { id: "benchmarks", parent: "evaluation", title: "Benchmarks", tags: ["evaluation"], summary: "Standard tasks and held-out sets. Watch for contamination and overfitting." },
  { id: "human", parent: "evaluation", title: "Human evaluation", tags: ["evaluation"], summary: "Rubrics, pairwise comparisons, and error analysis on real traffic." },
  { id: "agents", parent: "applications", title: "Agents", tags: ["agents"], summary: "Let the model call tools and take multiple steps toward a goal." },
  { id: "tools", parent: "agents", title: "Tool use", tags: ["agents"], summary: "Function calling, structured outputs, and permissions. Design the tool surface carefully." },
  { id: "planning", parent: "agents", title: "Planning loops", tags: ["agents"], summary: "Loops, scratchpads, and recovery from failed steps. Keep a human in the loop." },
  { id: "production", parent: "applications", title: "Production", tags: ["ops"], summary: "Serving, cost, latency, monitoring, and the boring reliability work." },
  { id: "serving", parent: "production", title: "Serving and inference", tags: ["ops"], summary: "Batching, streaming, quantization, and KV-cache management." },
  { id: "cost", parent: "production", title: "Cost and latency", tags: ["ops"], summary: "Token budgets, caching, model routing, and price per successful task." },
  { id: "practice", parent: "learning-llms", title: "Practice and depth", tags: ["practice"], summary: "Ways to turn reading into intuition." },
  { id: "papers", parent: "practice", title: "Read the papers", tags: ["research"], summary: "Read the original papers with a notebook and reimplement the smallest useful piece." },
  { id: "project", parent: "practice", title: "Build a project", tags: ["practice"], summary: "Build end to end. A small model or a narrow application teaches more than another tutorial." },
  { id: "finetune", parent: "project", title: "Fine-tune a small model", tags: ["practice"], summary: "Fine-tune a small open model on a task you care about and evaluate it honestly." },
  { id: "ship", parent: "project", title: "Ship a RAG app", tags: ["practice"], summary: "Ship a retrieval-augmented app with a real user and a feedback loop." },
];

export function seedVault(): Vault {
  const base = Date.now();
  const nodes: Record<string, NoteNode> = {};
  const edges: Edge[] = [];
  const children = new Map<string, SeedNote[]>();

  for (const note of NOTES) {
    if (!note.parent) continue;
    const list = children.get(note.parent) ?? [];
    list.push(note);
    children.set(note.parent, list);
  }

  NOTES.forEach((note, index) => {
    const kids = children.get(note.id) ?? [];
    const body = kids.length
      ? `${note.summary}\n\n**Go deeper**\n\n${kids.map((kid) => `- [[${kid.title}]]`).join("\n")}`
      : note.summary;
    nodes[note.id] = {
      id: note.id,
      title: note.title,
      body,
      tags: note.tags,
      createdAt: base + index,
      updatedAt: base + index,
    };
    kids.forEach((kid, order) => {
      edges.push({ from: note.id, to: kid.id, order, origin: "body" });
    });
  });

  return { version: 1, nodes, edges, focusId: null };
}
