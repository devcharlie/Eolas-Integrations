# Lesson 4 — Multi-head attention

## Concept (the why)

A single attention head can only learn *one* kind of relationship at a time. Maybe it
learns "attend to the previous vowel," or "attend to the matching open-bracket." But
language needs many relationships at once: subject–verb agreement, the nearest noun, the
start of the current clause, and so on.

**Multi-head attention** runs several independent heads in parallel, each with its own
smaller Q/K/V projections, then **concatenates** their outputs and mixes them with a final
linear layer. Think of it as several people reading the same sentence, each tracking a
different thread, then pooling their notes.

The standard trick: if the model dimension is `n_embd` and you want `n_heads` heads, give
each head size `n_embd // n_heads`. After concatenation you're back to `n_embd` channels, so
the block's input and output shapes match — which is what lets you stack blocks later.

## Code (runnable)

```python
import torch
import torch.nn as nn
from torch.nn import functional as F
torch.manual_seed(1337)

class Head(nn.Module):
    """One head of causal self-attention (from Lesson 3)."""
    def __init__(self, n_embd, head_size, block_size, dropout=0.0):
        super().__init__()
        self.key   = nn.Linear(n_embd, head_size, bias=False)
        self.query = nn.Linear(n_embd, head_size, bias=False)
        self.value = nn.Linear(n_embd, head_size, bias=False)
        self.register_buffer("tril", torch.tril(torch.ones(block_size, block_size)))
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        B, T, C = x.shape
        k = self.key(x)
        q = self.query(x)
        scores = q @ k.transpose(-2, -1) * k.shape[-1]**-0.5
        scores = scores.masked_fill(self.tril[:T, :T] == 0, float("-inf"))
        attn = self.dropout(F.softmax(scores, dim=-1))
        return attn @ self.value(x)

class MultiHeadAttention(nn.Module):
    """Several heads in parallel, concatenated and projected."""
    def __init__(self, n_embd, n_heads, block_size, dropout=0.0):
        super().__init__()
        head_size = n_embd // n_heads
        self.heads = nn.ModuleList(
            [Head(n_embd, head_size, block_size, dropout) for _ in range(n_heads)]
        )
        self.proj = nn.Linear(n_embd, n_embd)   # mixes the concatenated heads
        self.dropout = nn.Dropout(dropout)

    def forward(self, x):
        out = torch.cat([h(x) for h in self.heads], dim=-1)  # (B, T, n_embd)
        return self.dropout(self.proj(out))

# sanity check: shape in == shape out
B, T, n_embd, n_heads = 4, 8, 32, 4
mha = MultiHeadAttention(n_embd, n_heads, block_size=8)
x = torch.randn(B, T, n_embd)
print(mha(x).shape)   # (4, 8, 32) -- same as input, by design
```

## Why the output projection matters

After `torch.cat`, the channels are just the heads stacked side by side — the model hasn't
yet had a chance to *combine* what different heads found. The final `self.proj` (a single
linear layer) lets the heads talk to each other and produces the block's actual output.
Without it, the heads would never integrate their findings.

The `Dropout` layers are there for the bigger training run in Lesson 6 — they randomly zero
some activations to reduce overfitting. With `dropout=0.0` (the default here) they're no-ops,
so ignore them for now; we'll turn them on later.

## Your turn

1. Set `n_heads = 1`. You're back to single-head attention (plus the projection). Confirm
   the output shape is unchanged.
2. Try `n_heads = 8` with `n_embd = 32`, so each head has size 4. Print `head_size`. What
   would happen if `n_embd` weren't divisible by `n_heads`? (You'd lose channels in the
   concatenation — that's why the two are always chosen to divide evenly.)
3. Reason it out: with 4 heads of size 8 vs. 1 head of size 32, the *total* compute is
   similar — so what does splitting into heads actually buy you? (Multiple distinct
   attention patterns at once, instead of one averaged-together pattern.)

## Checkpoint

You should now be able to:
- Explain multi-head attention as "several heads, each a small Lesson-3 head, run in
  parallel, concatenated, then projected."
- State the head-size rule: `head_size = n_embd // n_heads`.
- Confirm that `MultiHeadAttention` maps `(B, T, n_embd) -> (B, T, n_embd)` — the
  shape-preserving property that makes stacking possible in the next lesson.

If your output channels aren't `n_embd`, check that `n_heads * head_size == n_embd`.
