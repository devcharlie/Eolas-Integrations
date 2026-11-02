# Lesson 6 — Assembling the GPT and training on tinyshakespeare

## Concept (the why)

Now we connect everything. A full GPT is:

```
tokens --> token embedding  ┐
positions --> position embed ┘--(add)--> [Block] x N --> final LayerNorm --> linear head --> logits
```

Three new pieces beyond the block:

- **Token embedding**: maps each token id to a learned `n_embd`-vector. (Like the bigram
  table, but now it feeds a deep network instead of being the output.)
- **Position embedding**: attention has *no inherent sense of order* — it treats its inputs
  as a set. So we add a learned vector for each position `0..block_size-1`. This is how the
  model knows "first token" from "third token."
- **Language-model head**: a final LayerNorm + linear layer projecting `n_embd → vocab_size`
  to produce logits.

Then we train it the same way as the bigram model (shifted targets, cross-entropy), just
with a real dataset and a held-out validation split so we can watch for overfitting.

## Code (runnable — this is the full model, self-contained)

```python
import torch
import torch.nn as nn
from torch.nn import functional as F

# ---------------- hyperparameters (tiny, CPU-friendly) ----------------
batch_size  = 32
block_size  = 64       # context length
n_embd      = 96
n_heads     = 4
n_layers    = 3
dropout     = 0.1
learning_rate = 3e-4
max_iters   = 3000
eval_interval = 300
eval_iters  = 100
device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(1337)

# ---------------- data ----------------
# Get tinyshakespeare's input.txt (see SKILL.md Lesson 0). For a quick smoke test
# without downloading, you can replace this with any long .txt file.
with open("input.txt", "r", encoding="utf-8") as f:
    text = f.read()

chars = sorted(set(text))
vocab_size = len(chars)
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
encode = lambda s: [stoi[c] for c in s]
decode = lambda ids: "".join(itos[i] for i in ids)

data = torch.tensor(encode(text), dtype=torch.long)
n = int(0.9 * len(data))
train_data, val_data = data[:n], data[n:]     # 90/10 split

def get_batch(split):
    d = train_data if split == "train" else val_data
    ix = torch.randint(len(d) - block_size, (batch_size,))
    x = torch.stack([d[i:i + block_size] for i in ix])
    y = torch.stack([d[i + 1:i + block_size + 1] for i in ix])
    return x.to(device), y.to(device)

# ---------------- model parts (from Lessons 3-5) ----------------
class Head(nn.Module):
    def __init__(self, head_size):
        super().__init__()
        self.key   = nn.Linear(n_embd, head_size, bias=False)
        self.query = nn.Linear(n_embd, head_size, bias=False)
        self.value = nn.Linear(n_embd, head_size, bias=False)
        self.register_buffer("tril", torch.tril(torch.ones(block_size, block_size)))
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        B, T, C = x.shape
        k = self.key(x); q = self.query(x)
        scores = q @ k.transpose(-2, -1) * k.shape[-1]**-0.5
        scores = scores.masked_fill(self.tril[:T, :T] == 0, float("-inf"))
        attn = self.dropout(F.softmax(scores, dim=-1))
        return attn @ self.value(x)

class MultiHeadAttention(nn.Module):
    def __init__(self, n_heads, head_size):
        super().__init__()
        self.heads = nn.ModuleList([Head(head_size) for _ in range(n_heads)])
        self.proj = nn.Linear(n_embd, n_embd)
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        out = torch.cat([h(x) for h in self.heads], dim=-1)
        return self.dropout(self.proj(out))

class FeedForward(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(n_embd, 4 * n_embd), nn.ReLU(),
            nn.Linear(4 * n_embd, n_embd), nn.Dropout(dropout),
        )

    def forward(self, x):
        return self.net(x)

class Block(nn.Module):
    def __init__(self, n_heads):
        super().__init__()
        self.sa  = MultiHeadAttention(n_heads, n_embd // n_heads)
        self.ff  = FeedForward()
        self.ln1 = nn.LayerNorm(n_embd)
        self.ln2 = nn.LayerNorm(n_embd)

    def forward(self, x):
        x = x + self.sa(self.ln1(x))
        x = x + self.ff(self.ln2(x))
        return x

class GPT(nn.Module):
    def __init__(self):
        super().__init__()
        self.token_emb = nn.Embedding(vocab_size, n_embd)
        self.pos_emb   = nn.Embedding(block_size, n_embd)
        self.blocks = nn.Sequential(*[Block(n_heads) for _ in range(n_layers)])
        self.ln_f = nn.LayerNorm(n_embd)
        self.head = nn.Linear(n_embd, vocab_size)

    def forward(self, idx, targets=None):
        B, T = idx.shape
        tok = self.token_emb(idx)                                  # (B, T, n_embd)
        pos = self.pos_emb(torch.arange(T, device=idx.device))     # (T, n_embd)
        x = tok + pos                                              # broadcast add
        x = self.blocks(x)
        x = self.ln_f(x)
        logits = self.head(x)                                      # (B, T, vocab_size)
        loss = None
        if targets is not None:
            B, T, C = logits.shape
            loss = F.cross_entropy(logits.view(B * T, C), targets.view(B * T))
        return logits, loss

    @torch.no_grad()
    def generate(self, idx, max_new_tokens):
        for _ in range(max_new_tokens):
            idx_cond = idx[:, -block_size:]      # never feed more than block_size
            logits, _ = self(idx_cond)
            logits = logits[:, -1, :]
            probs = F.softmax(logits, dim=-1)
            next_id = torch.multinomial(probs, num_samples=1)
            idx = torch.cat([idx, next_id], dim=1)
        return idx

model = GPT().to(device)
print(sum(p.numel() for p in model.parameters()) / 1e6, "M parameters")

# ---------------- estimate loss on both splits (averaged, in eval mode) ----------------
@torch.no_grad()
def estimate_loss():
    out = {}
    model.eval()
    for split in ("train", "val"):
        losses = torch.zeros(eval_iters)
        for k in range(eval_iters):
            x, y = get_batch(split)
            _, loss = model(x, y)
            losses[k] = loss.item()
        out[split] = losses.mean().item()
    model.train()
    return out

# ---------------- training loop ----------------
optimizer = torch.optim.AdamW(model.parameters(), lr=learning_rate)
for it in range(max_iters):
    if it % eval_interval == 0 or it == max_iters - 1:
        l = estimate_loss()
        print(f"step {it:4d}  train {l['train']:.4f}  val {l['val']:.4f}")
    xb, yb = get_batch("train")
    _, loss = model(xb, yb)
    optimizer.zero_grad(set_to_none=True)
    loss.backward()
    optimizer.step()

# ---------------- generate a sample ----------------
start = torch.zeros((1, 1), dtype=torch.long, device=device)
print(decode(model.generate(start, max_new_tokens=500)[0].tolist()))
```

## What to watch (this is the payoff lesson)

- **`token_emb + pos_emb`** is where position enters. Comment out `pos` and retrain briefly:
  the model gets noticeably worse, because attention alone can't tell order — concrete proof
  of why position embeddings exist.
- **`estimate_loss` toggles `model.eval()` / `model.train()`.** This switches dropout off
  for measurement and back on for training. Reporting loss with dropout on would be noisy.
- **Watch train vs. val loss.** Both should fall together at first. If train keeps dropping
  while val flattens or rises, you're **overfitting** — that gap is the single most
  important diagnostic in all of ML. On tinyshakespeare with these tiny settings you'll see
  val loss reach roughly the 1.6–1.9 range.
- **It's slow-ish on CPU but fine.** ~3000 steps takes a few minutes. Reduce `max_iters` to
  500 for a fast smoke test; the text will be rougher but the loss will clearly drop.

### Plotting the loss curve (optional)

```python
# collect (step, train, val) tuples during the loop into a list `history`, then:
import matplotlib.pyplot as plt
steps, tr, va = zip(*history)
plt.plot(steps, tr, label="train"); plt.plot(steps, va, label="val")
plt.xlabel("step"); plt.ylabel("loss"); plt.legend(); plt.show()
```

## Your turn

1. Run a quick `max_iters = 500` smoke test first to confirm the pipeline works end to end,
   then do the full run.
2. Comment out the position embedding (`x = tok` instead of `x = tok + pos`) and retrain for
   500 steps. Record the val loss vs. the with-position run. Position should help.
3. Bump `n_layers` to 4 and `n_embd` to 128. Watch the parameter count and the train/val
   gap. More capacity lowers train loss but can widen the overfitting gap — see it happen.

## Checkpoint

You should now see:
- A printed parameter count (around 0.2–0.5 M with the default settings).
- **Both** train and val loss decreasing from ~4.x toward the ~1.6–1.9 range.
- Generated text that has learned real structure: line breaks, capitalized names followed
  by colons (Shakespeare's speaker format), mostly-real words. It won't be coherent, but it
  will unmistakably *look like* Shakespeare's layout — that's the model working.

If val loss diverges from train loss immediately, your model is too big for the data or
dropout is off — lower `n_layers`/`n_embd` or confirm `dropout=0.1`.
