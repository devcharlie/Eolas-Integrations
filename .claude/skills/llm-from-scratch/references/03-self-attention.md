# Lesson 3 — Self-attention from first principles (one head)

## Concept (the why)

The bigram model has a fatal limit: each position can only see *itself*. To predict the
next character it can't use anything earlier in the sentence. We want every position to be
able to **gather information from the positions before it** — and to decide *which* earlier
positions matter. That is **self-attention**.

Build the intuition in three escalating steps:

1. **Average the past.** The crudest way for a token to use context is to average all the
   tokens that came before it. This already lets information flow backward in time.
2. **Make the averaging a matrix multiply.** That "average the past" operation is exactly a
   multiply by a lower-triangular matrix of weights. Lower-triangular = "you may only look
   backward," which enforces the causal rule (no peeking at the future).
3. **Make the weights data-dependent.** Instead of a *uniform* average, let each token
   decide how much to pull from each earlier token. That's the real thing, and it uses
   three projections:
   - **Query (Q):** "what am I looking for?"
   - **Key (K):** "what do I contain?"
   - **Value (V):** "what do I pass on if attended to?"
   A token's query is dot-product-compared against every key; high match = high attention
   weight; the output is the weighted sum of values.

The dot-product `Q·Kᵀ` is divided by `√head_size` so the scores don't blow up as dimension
grows (that would make softmax peaky and kill gradients). This is "scaled" dot-product
attention.

## Code (runnable) — the three steps, so the idea is undeniable

```python
import torch
from torch.nn import functional as F
torch.manual_seed(1337)

B, T, C = 4, 8, 32   # batch, time (positions), channels (embedding size)
x = torch.randn(B, T, C)

# --- Step 1 & 2: uniform "average the past" as a matrix multiply ---
tril = torch.tril(torch.ones(T, T))        # lower-triangular ones
weights = tril / tril.sum(dim=1, keepdim=True)  # each row sums to 1
xbow = weights @ x                          # (T,T) @ (B,T,C) -> (B,T,C)
# xbow[b, t] is the average of x[b, 0..t]. Information now flows backward.

# --- Step 3: data-dependent weights via Q, K, V (single head) ---
import torch.nn as nn
head_size = 16
key   = nn.Linear(C, head_size, bias=False)
query = nn.Linear(C, head_size, bias=False)
value = nn.Linear(C, head_size, bias=False)

k = key(x)      # (B, T, head_size)
q = query(x)    # (B, T, head_size)
v = value(x)    # (B, T, head_size)

# affinity scores: how much does each query match each key
scores = q @ k.transpose(-2, -1) * head_size**-0.5   # (B, T, T), scaled
# causal mask: position t may not attend to positions > t
scores = scores.masked_fill(tril == 0, float("-inf"))
attn = F.softmax(scores, dim=-1)   # (B, T, T) rows sum to 1
out = attn @ v                     # (B, T, head_size)
print(out.shape)                   # (4, 8, 16)
print(attn[0])                     # look at the lower-triangular weight pattern
```

Print `attn[0]` and *look at it*: it's lower-triangular (zeros above the diagonal because
of the `-inf` mask), and each row sums to 1. Row `t` shows how much position `t` is paying
attention to each earlier position. The numbers differ per row because they're computed
from the data — that's the whole point.

## A reusable `Head` module (this is what later lessons import)

```python
import torch.nn as nn
from torch.nn import functional as F

class Head(nn.Module):
    """One head of causal self-attention."""
    def __init__(self, n_embd, head_size, block_size):
        super().__init__()
        self.key   = nn.Linear(n_embd, head_size, bias=False)
        self.query = nn.Linear(n_embd, head_size, bias=False)
        self.value = nn.Linear(n_embd, head_size, bias=False)
        # a constant mask, registered as a buffer so it moves with the model
        self.register_buffer("tril", torch.tril(torch.ones(block_size, block_size)))

    def forward(self, x):
        B, T, C = x.shape
        k = self.key(x)      # (B, T, hs)
        q = self.query(x)    # (B, T, hs)
        scores = q @ k.transpose(-2, -1) * k.shape[-1]**-0.5   # (B, T, T)
        scores = scores.masked_fill(self.tril[:T, :T] == 0, float("-inf"))
        attn = F.softmax(scores, dim=-1)
        v = self.value(x)    # (B, T, hs)
        return attn @ v      # (B, T, hs)
```

## Your turn

1. Remove the `masked_fill` line. Print `attn[0]` — it's now a full (non-triangular) matrix.
   This is *bidirectional* attention (what BERT uses). Why is it forbidden for a model that
   *generates* left-to-right? (Because target `t` would leak into the prediction of `t` —
   the model could cheat by looking at the answer.)
2. Remove the `* head_size**-0.5` scaling and print `attn[0]`. Notice the weights become
   much sharper (closer to one-hot). That's why we scale: to keep softmax from saturating.
3. Set all of Q, K, V to the identity-ish case by feeding `x` of all ones — what does the
   attention pattern collapse to, and why?

## Checkpoint

You should now be able to:
- Explain Q, K, V in one sentence each ("what I'm looking for / what I contain / what I
  emit").
- Print an attention matrix and recognize it as **lower-triangular with rows summing to 1**.
- State why the causal mask exists (no peeking at the future) and what scaling by
  `√head_size` prevents (over-sharp softmax).

If your `out` shape isn't `(B, T, head_size)`, check the `transpose(-2, -1)` on the keys —
that's the most common slip.
