# Measuring Tokens

You cannot optimize what you cannot measure. This file covers how to get token numbers for the four things you'll commonly audit: a single prompt, a full context window, a tool-call loop, and a whole agent design.

## Quick estimation (no tools, no network)

For ranking components against each other, a character-based heuristic is fast and accurate enough:

- **Natural-language English**: `tokens ≈ chars / 4` (equivalently ≈ `0.75 × words`). This is the standard rule of thumb across GPT/Claude-family tokenizers for prose.
- **Code, JSON, XML, dense markup**: `tokens ≈ chars / 3.5`. Punctuation, braces, indentation, and identifiers tokenize more densely than prose, so prose-rate estimates undercount code.
- **Non-English / CJK / heavy Unicode**: tokens-per-char rises sharply (CJK can be ~1-1.5 tokens per character). Heuristics break down here — use a real tokenizer.

These heuristics are typically within 10-20% of the true count, which is plenty for deciding *which* component to attack. Don't use them for billing or for hard context-limit safety margins.

The bundled `scripts/estimate_tokens.py` automates this for a file, a string, or a whole directory and prints both the prose and code estimates.

## Exact counting

When you need a real number (fitting a context limit, reporting actual cost):

### Claude (Anthropic) — preferred when working with Claude
The Messages API exposes a **count-tokens endpoint** that returns the exact input token count for a request *including* the system prompt, all messages, and tool definitions, without running (or being billed for) the model. This is the ground truth for Claude input tokens.

```python
import anthropic
client = anthropic.Anthropic()
resp = client.messages.count_tokens(
    model="claude-opus-4-20250514",   # use the model you'll actually call
    system=system_prompt,             # counts the system prompt too
    tools=tools,                      # counts tool/function schemas too
    messages=messages,
)
print(resp.input_tokens)
```

Key points:
- It counts **tools** and the **system prompt**, which are easy to forget and are often the biggest hidden costs.
- Output tokens can't be counted ahead of time (they don't exist yet) — estimate them from `max_tokens` and from typical response length, or measure `usage.output_tokens` from real responses.
- After a real call, the response `usage` object reports `input_tokens`, `output_tokens`, and the cache fields (`cache_creation_input_tokens`, `cache_read_input_tokens`). Logging `usage` across real traffic is the most reliable way to see where tokens actually go.

### Local / provider-agnostic estimate
`tiktoken` (OpenAI's BPE tokenizer) is a reasonable local proxy for ballparking token counts even for Claude — counts are usually within a small percentage for English prose. Use it when you can't or don't want to hit the network:

```python
import tiktoken
enc = tiktoken.get_encoding("cl100k_base")
print(len(enc.encode(text)))
```

It will not match Claude's tokenizer exactly, so treat it as an estimate, not a billing figure.

## Building a token budget

The deliverable of the Measure phase is a **token budget table** that splits the workload into components and — critically — multiplies each by how many times it is sent:

| Component | Tokens (once) | × times sent | Total tokens | % |
|---|---|---|---|---|
| System prompt | 2,000 | 50 turns | 100,000 | 45% |
| Tool definitions | 1,500 | 50 turns | 75,000 | 34% |
| Retrieved context | 800 | 10 turns | 8,000 | 4% |
| Conversation history | grows | — | ~30,000 | 14% |
| Live user turns | 120 | 50 | 6,000 | 3% |
| **Total input** | | | ~219,000 | 100% |

The "× times sent" column is where most surprises live. In a stateless API loop, the **entire prefix is re-sent every turn** unless you use caching. A modest system prompt or tool block becomes the dominant cost simply by repetition. Always weight by repetition before deciding what to fix.

### Measuring a tool-call loop
An agent loop sends, each iteration: system prompt + tool definitions + full prior conversation (including every previous tool call *and its full result*) + the new turn. Costs to measure specifically:
- **Tool definitions**: counted on every turn. Large JSON schemas with verbose descriptions and many tools add up fast.
- **Tool results**: a tool that returns a 20 KB JSON blob injects ~5,000+ tokens into history that is then re-sent on every subsequent turn for the rest of the conversation.
- **Iteration count**: a loop that takes 12 steps re-sends the growing prefix 12 times. Reducing steps reduces cost super-linearly because each avoided step also avoids re-sending everything before it.

To measure: log `usage.input_tokens` and `usage.output_tokens` per turn and sum. The per-turn growth curve immediately shows whether history or results are the problem.

### Measuring a whole agent / RAG pipeline
Sum the per-call budgets across the typical path, weighted by how often each call type fires. For RAG, measure: the retrieved chunk payload size (chunks × chunk size), how many chunks are actually used vs. retrieved, and whether the same retrieved context is re-sent across turns. Often the retriever returns 10 chunks when 2 were relevant — that's a 5× overcount on the largest component.

## What to hand to the Diagnose phase
A ranked token budget table where the top 2-3 rows account for most of the total. Those rows are where the savings are. Everything below them is usually noise — don't spend the user's attention optimizing a 3% component.
