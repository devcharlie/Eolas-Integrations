# Lesson 8 — Where to go next

You've built a real GPT. The architecture you wrote is the *same* one used in production
LLMs — yours is just small and trained on a tiny dataset. This lesson is a map, not a
tutorial: short pointers to what changes as you scale toward something like GPT-2 or beyond.
Pick whatever pulls at you.

## 1. Scaling up (the most direct next step)

The recipe barely changes — you mostly turn dials up:
- **Bigger everything:** more layers, wider `n_embd`, more heads, longer `block_size`.
- **More data:** move from tinyshakespeare to a large corpus (OpenWebText, etc.).
- **A real tokenizer:** swap character-level for BPE (`tiktoken`'s `gpt2` encoding). Shorter
  sequences, ~50k vocab, far more efficient per token.
- **A GPU.** Move the model and batches to `cuda`. CPU is fine for learning, hopeless for
  scale.
- **Training niceties** that matter at scale: a learning-rate warmup + cosine decay schedule,
  gradient clipping (`torch.nn.utils.clip_grad_norm_`), weight decay on the right parameters,
  and mixed-precision (`torch.cuda.amp`).

The canonical reference is **Andrej Karpathy's nanoGPT** — your code is deliberately close
to it, so it'll read as familiar rather than foreign. Karpathy's "Let's build GPT" video
walks the same path you just took.

## 2. Fine-tuning vs. pretraining

What you did is **pretraining**: learn language from raw text by predicting the next token.
Turning a base model into an assistant adds stages on top:
- **Supervised fine-tuning (SFT):** continue training on (prompt, ideal-response) pairs so
  the model learns to follow instructions.
- **Preference tuning (RLHF / DPO):** nudge the model toward responses humans prefer.
- **LoRA / parameter-efficient fine-tuning:** adapt a big frozen model by training a tiny
  number of extra weights — cheap enough to do on modest hardware.

The mental model: pretraining gives the model *knowledge and fluency*; fine-tuning gives it
*behavior*.

## 3. The KV cache (the key inference optimization)

Notice that in your `generate` loop, each new token re-runs attention over the *entire*
sequence from scratch — recomputing keys and values for tokens that haven't changed. That's
wasteful. The **KV cache** stores the key and value tensors for past tokens and reuses them,
so generating token N is O(N) work instead of O(N²). Every production inference stack does
this. Implementing a KV cache on your own model is an excellent, self-contained exercise
that will teach you a lot about how the attention math actually flows.

## 4. Architecture upgrades you'll meet in modern models

Your model is "GPT-2 shaped." Newer models tweak the same skeleton:
- **Rotary position embeddings (RoPE):** replace learned position embeddings with a rotation
  applied to Q/K — generalizes better to longer contexts.
- **RMSNorm** instead of LayerNorm (cheaper, works as well).
- **SwiGLU** feed-forward instead of ReLU/GELU MLP.
- **Grouped-query attention (GQA):** share keys/values across heads to shrink the KV cache.
- **Mixture-of-Experts (MoE):** route each token through a subset of many MLPs for more
  capacity at fixed compute.

Each is a small, swappable change to code you already understand — that's the reward for
building from scratch.

## 5. Suggested order if you want a path

1. Add a **KV cache** to your `generate` (deepens attention understanding, immediate speedup).
2. Switch to a **BPE tokenizer** and train on a larger text file.
3. Add **LR warmup + cosine decay** and **gradient clipping**; push the model bigger on a GPU.
4. Try one architecture swap (**RoPE** or **RMSNorm**) and compare val loss.
5. Do a small **fine-tune** on instruction data to feel the pretraining-vs-behavior split.

## Checkpoint

There's nothing to run here. You should leave with a clear map: you understand the core
architecture end to end, you know scaling is mostly "bigger + more data + a real tokenizer,"
and you can name the few well-defined upgrades (KV cache, RoPE/RMSNorm, fine-tuning) that
separate your toy from a frontier model. Each is now a concrete, approachable project rather
than a mystery.
