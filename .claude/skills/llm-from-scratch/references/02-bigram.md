# Lesson 2 — Bigram baseline model

## Concept (the why)

Before attention, before transformers, let's build a **complete, working** language model.
It will be dumb, but it will train and generate text — and that's the point. Seeing the
full loop early means every later lesson is just "make the brain smarter," not "wait for
the payoff."

A **bigram** model predicts the next token using *only* the current token. "After this
character, what tends to come next?" It learns nothing about longer context. We implement
it as a single `(vocab_size, vocab_size)` lookup table: row `i` holds the model's scores
(logits) for what follows token `i`. That table *is* the model.

This lesson introduces three things you'll reuse for the rest of the course:
- **Embeddings** as a learnable lookup table.
- The **logits → cross-entropy loss** pattern for next-token prediction.
- A **generation loop** that samples one token at a time.

## Code (runnable)

```python
import torch
import torch.nn as nn
from torch.nn import functional as F

torch.manual_seed(1337)

# --- tiny corpus + tokenizer (from Lesson 1) ---
text = "hello world. this is a tiny corpus for learning language models. " * 50
chars = sorted(set(text))
vocab_size = len(chars)
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
encode = lambda s: [stoi[c] for c in s]
decode = lambda ids: "".join(itos[i] for i in ids)
data = torch.tensor(encode(text), dtype=torch.long)

# --- batching: grab random chunks of length block_size ---
block_size = 8     # context length
batch_size = 32

def get_batch():
    ix = torch.randint(len(data) - block_size, (batch_size,))
    x = torch.stack([data[i:i + block_size] for i in ix])        # (B, T) inputs
    y = torch.stack([data[i + 1:i + block_size + 1] for i in ix]) # (B, T) targets, shifted by 1
    return x, y

# --- the model: one lookup table ---
class BigramModel(nn.Module):
    def __init__(self, vocab_size):
        super().__init__()
        # row i = logits over the vocab for "what comes after token i"
        self.token_table = nn.Embedding(vocab_size, vocab_size)

    def forward(self, idx, targets=None):
        logits = self.token_table(idx)            # (B, T, vocab_size)
        loss = None
        if targets is not None:
            B, T, C = logits.shape
            # cross_entropy wants (N, C) and (N,), so flatten batch and time
            loss = F.cross_entropy(logits.view(B * T, C), targets.view(B * T))
        return logits, loss

    @torch.no_grad()
    def generate(self, idx, max_new_tokens):
        for _ in range(max_new_tokens):
            logits, _ = self(idx)             # (B, T, C)
            logits = logits[:, -1, :]         # focus on the LAST time step -> (B, C)
            probs = F.softmax(logits, dim=-1) # turn logits into probabilities
            next_id = torch.multinomial(probs, num_samples=1)  # sample (B, 1)
            idx = torch.cat([idx, next_id], dim=1)             # append
        return idx

model = BigramModel(vocab_size)

# --- training loop ---
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-2)
for step in range(2000):
    xb, yb = get_batch()
    _, loss = model(xb, yb)
    optimizer.zero_grad(set_to_none=True)
    loss.backward()
    optimizer.step()
    if step % 500 == 0:
        print(f"step {step:4d}  loss {loss.item():.4f}")

# --- generate from a single starting token ---
start = torch.zeros((1, 1), dtype=torch.long)   # start from token id 0
print(decode(model.generate(start, max_new_tokens=200)[0].tolist()))
```

## What just happened (read this — it's the mental model for everything later)

- **Targets are inputs shifted by one.** Predicting the next token means the label at
  position `t` is the input at position `t+1`. That single idea is the entire training
  signal for a language model.
- **Logits → softmax → sample.** The model outputs raw scores (logits). Softmax turns them
  into a probability distribution. `multinomial` samples from it. This exact pattern
  reappears in Lesson 7.
- **We only use the last time step to generate.** During generation we ask "given
  everything so far, what's next?" — that's `logits[:, -1, :]`.
- **The loss should drop and then plateau.** A bigram model can't do better than the
  statistics of adjacent characters, so it bottoms out quickly. That ceiling is exactly
  why we need attention.

## Your turn

1. Print the **expected loss of a random model** before training: it's roughly
   `-ln(1/vocab_size)`. Compare it to your starting loss — they should be close, which
   confirms the model starts out guessing uniformly.
2. Change `block_size` to 1 and rerun. The bigram model ignores all but the last token, so
   the loss should barely change. Predict the result before running, then confirm it.
3. Read the generated text. It's gibberish, but is it *better-than-random* gibberish?
   (You should see plausible letter pairs — `th`, `in`, spaces in roughly the right
   places.)

## Checkpoint

You should now see:
- A loss that **decreases** over the 2000 steps and then flattens. (On this highly
  repetitive toy corpus it drops near ~1.1; on richer text a bigram model bottoms out higher,
  around the low 2s — either way the point is that it *plateaus*, because adjacent-character
  statistics are all a bigram can ever capture.)
- Generated text that is gibberish but has learned *local* structure (common pairs, spacing)
  — clearly not uniform random.

If your loss is `nan`: your learning rate is too high, or your targets aren't shifted by
exactly one position — check `get_batch`.
