# Lesson 5 — The full transformer block

## Concept (the why)

Attention lets tokens *gather* information from each other. But gathering isn't enough — the
model also needs to *think* about what it gathered. The transformer block alternates two
phases:

1. **Communication:** multi-head self-attention (tokens look at each other).
2. **Computation:** a small per-token MLP (each token processes its own gathered info,
   independently). This is the "feed-forward" network — a Linear → ReLU → Linear, usually
   widening by 4× in the middle.

Two more pieces make deep stacks of these actually trainable:

- **Residual connections** (`x = x + sublayer(x)`). Each sublayer *adds* a correction to the
  input rather than replacing it. This gives gradients a clean "highway" straight back to
  the input, so even a deep stack trains. Without residuals, deep transformers basically
  don't learn.
- **LayerNorm.** Normalizes each token's vector (mean 0, variance 1) before each sublayer,
  keeping activations in a stable range. Modern GPTs apply it *before* the sublayer
  ("pre-norm"), which trains more reliably than the original "post-norm" placement. The
  pattern is `x = x + sublayer(norm(x))`.

Stack N of these blocks and you have the body of a GPT. Everything else (token + position
embeddings at the bottom, a final norm + linear head at the top) is plumbing.

## Code (runnable)

```python
import torch
import torch.nn as nn
from torch.nn import functional as F
# assumes Head and MultiHeadAttention from Lesson 4 are defined

class FeedForward(nn.Module):
    """Per-token MLP: widen 4x, non-linearity, project back."""
    def __init__(self, n_embd, dropout=0.0):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(n_embd, 4 * n_embd),
            nn.ReLU(),
            nn.Linear(4 * n_embd, n_embd),
            nn.Dropout(dropout),
        )

    def forward(self, x):
        return self.net(x)

class Block(nn.Module):
    """One transformer block: pre-norm attention + pre-norm feed-forward, both residual."""
    def __init__(self, n_embd, n_heads, block_size, dropout=0.0):
        super().__init__()
        self.sa  = MultiHeadAttention(n_embd, n_heads, block_size, dropout)
        self.ff  = FeedForward(n_embd, dropout)
        self.ln1 = nn.LayerNorm(n_embd)
        self.ln2 = nn.LayerNorm(n_embd)

    def forward(self, x):
        x = x + self.sa(self.ln1(x))   # communicate (residual, pre-norm)
        x = x + self.ff(self.ln2(x))   # compute     (residual, pre-norm)
        return x

# sanity check
B, T, n_embd = 4, 8, 32
block = Block(n_embd, n_heads=4, block_size=8)
x = torch.randn(B, T, n_embd)
print(block(x).shape)   # (4, 8, 32), shape preserved -> blocks are stackable
```

## Read the `forward` carefully — it's the whole architecture in two lines

```python
x = x + self.sa(self.ln1(x))   # "+ ..." is the residual; ln1 is pre-norm
x = x + self.ff(self.ln2(x))
```

- The `x +` is the residual highway. Trace it: if `self.sa(...)` returned zeros, `x` would
  pass through unchanged. The block can only *improve* on its input, never destroy it. That
  property is what lets you stack many of them.
- `ln1`/`ln2` normalize *before* the sublayer sees the data, not after.
- Shape in == shape out (`(B, T, n_embd)`), which is why you can write
  `nn.Sequential(*[Block(...) for _ in range(n_layers)])` and it just works.

## Your turn

1. Delete the two `x +` residuals (make it `x = self.sa(self.ln1(x))`). In Lesson 6 you'll
   see this version trains much worse or not at all. For now, just confirm the shape is
   still correct — the damage only shows up during training.
2. Print the parameter count of one block:
   `sum(p.numel() for p in block.parameters())`. Notice the feed-forward (with its 4×
   widening) holds most of the parameters — attention is cheaper than people assume.
3. Swap `nn.ReLU()` for `nn.GELU()` (what real GPTs use) and confirm it still runs. GELU is
   a smoother ReLU; the difference is small at this scale.

## Checkpoint

You should now be able to:
- Describe a block as **"communicate (attention), then compute (MLP), each wrapped in a
  pre-norm residual."**
- Explain *why* residuals matter (gradient highway → deep stacks train) and what LayerNorm
  stabilizes.
- Confirm `Block` preserves shape `(B, T, n_embd)`, which is the precondition for stacking
  in Lesson 6.

If stacking later explodes to `nan`, the usual culprits are missing residuals or norms in
the wrong place — come back and compare against this `forward`.
