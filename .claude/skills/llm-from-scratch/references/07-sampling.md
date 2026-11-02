# Lesson 7 — Sampling / text generation

## Concept (the why)

A trained model gives you a probability distribution over the next token. *How* you turn
that distribution into actual text is a separate, important choice — and it changes the
character of the output a lot.

The knobs:

- **Greedy (argmax):** always pick the single most likely token. Deterministic, but gets
  stuck in repetitive loops ("the the the"). Rarely used alone for creative text.
- **Temperature:** divide the logits by a number `τ` before softmax.
  - `τ < 1` sharpens the distribution → safer, more repetitive.
  - `τ = 1` is the model's "natural" distribution.
  - `τ > 1` flattens it → more surprising, more mistakes.
  Temperature is the single most useful generation dial.
- **Top-k:** keep only the `k` highest-probability tokens, zero out the rest, renormalize.
  This prevents the model from occasionally sampling a bizarre low-probability token, which
  is what produces gibberish. `k = 40` is a common choice.

These are exactly the `temperature` and `top_k` parameters you see in real LLM APIs — you're
implementing the same controls.

## Code (runnable — a generate method with both knobs)

```python
import torch
from torch.nn import functional as F

@torch.no_grad()
def generate(model, idx, max_new_tokens, block_size,
             temperature=1.0, top_k=None):
    model.eval()
    for _ in range(max_new_tokens):
        idx_cond = idx[:, -block_size:]                 # crop to context window
        logits, _ = model(idx_cond)
        logits = logits[:, -1, :] / temperature         # (B, vocab) scaled by temperature

        if top_k is not None:
            # keep only the top_k logits; set the rest to -inf so softmax zeroes them
            v, _ = torch.topk(logits, min(top_k, logits.size(-1)))
            logits[logits < v[:, [-1]]] = float("-inf")

        probs = F.softmax(logits, dim=-1)
        next_id = torch.multinomial(probs, num_samples=1)
        idx = torch.cat([idx, next_id], dim=1)
    return idx

# Using the trained GPT + encode/decode/block_size from Lesson 6:
start = torch.zeros((1, 1), dtype=torch.long, device=device)

print("--- temperature 0.8, top_k 40 (balanced) ---")
print(decode(generate(model, start, 400, block_size, temperature=0.8, top_k=40)[0].tolist()))

print("--- temperature 1.3, no top_k (wild) ---")
print(decode(generate(model, start, 400, block_size, temperature=1.3)[0].tolist()))

print("--- temperature 0.5 (conservative) ---")
print(decode(generate(model, start, 400, block_size, temperature=0.5, top_k=20)[0].tolist()))
```

## Seeding the generation with a prompt

You don't have to start from token 0. Encode a prompt and let the model continue it — this
is exactly what "prompting" is at the mechanical level:

```python
prompt = "ROMEO:"
ctx = torch.tensor([encode(prompt)], dtype=torch.long, device=device)
print(decode(generate(model, ctx, 300, block_size, temperature=0.8, top_k=40)[0].tolist()))
```

## How to read the top-k line (it trips people up)

```python
v, _ = torch.topk(logits, min(top_k, logits.size(-1)))  # v[:, -1] is the k-th largest logit
logits[logits < v[:, [-1]]] = float("-inf")             # anything below the k-th largest -> -inf
```

`v[:, [-1]]` is the smallest of the kept logits (the cutoff). Everything strictly below it
becomes `-inf`, so after softmax those tokens have probability 0 and can never be sampled.

## Your turn

1. Generate the *same* prompt at `temperature=0.3`, `0.8`, and `1.5`. Read all three. You
   should feel the tradeoff directly: low = repetitive but clean, high = creative but
   error-prone.
2. Implement **greedy** decoding by replacing the sampling line with
   `next_id = torch.argmax(probs, dim=-1, keepdim=True)`. Generate and observe how quickly
   it falls into a repetitive loop. This is *why* sampling beats argmax for text.
3. Try `top_k=1`. Predict what it's equivalent to before running. (It's greedy decoding —
   only the single best token survives.)

## Checkpoint

You should now be able to:
- Generate text from your trained model and **steer** it with `temperature` and `top_k`.
- Predict the qualitative effect of each knob (low temp / small k = safe & repetitive; high
  temp / no k = wild & error-prone).
- Seed generation from a prompt string, connecting "prompting" to the underlying mechanism.

If output is all one repeated character, your temperature is near 0 or `top_k=1` — that's
effectively greedy decoding collapsing. Raise the temperature.
