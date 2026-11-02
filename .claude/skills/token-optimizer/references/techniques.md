# Techniques (the prescriptive toolkit)

The fixes you prescribe in the Prescribe phase. Each entry: what it is, when to reach for it, a concrete before/after where useful, and roughly what it saves. Match these to the patterns in `bloat-patterns.md`.

For exact, current Claude pricing, model IDs, cache TTLs, and the caching API surface, consult the `claude-api` skill rather than hardcoding numbers — provider pricing changes and stale figures mislead. The ratios below (cache reads much cheaper than fresh input; output pricier than input) are stable enough to reason with, but verify specifics before quoting dollar figures.

---

## Caching (prompt caching)
**What**: Mark a stable prefix (system prompt, tool defs, few-shot block, a fixed document) so the provider caches it. Subsequent calls that reuse that exact prefix pay a steep discount on the cached portion instead of full input price.
**When**: Any time the same large prefix is sent more than a handful of times — repeated API calls, multi-turn chats, agent loops. This is the highest-ROI fix for repeated workloads and requires no content rewrite.
**How (Claude)**: Place stable content at the *start* of the request and mark the end of the cacheable span with a cache breakpoint (`cache_control`). Order matters: everything before the breakpoint must be byte-identical across calls to hit the cache, so put volatile content (the live user turn, dynamic context) *after* the cached prefix. There's a small write premium on the first call to populate the cache, recouped after a couple of reads. See `claude-api` for the exact field, TTL, and pricing.
**Saves**: On a workload dominated by a repeated prefix, cache reads commonly cut input cost on that prefix by ~90%. If the prefix is 80% of input tokens, that's roughly a 70%+ input cost reduction overall — for zero quality change.
**Watch**: A cache miss on every call (because something volatile sits before the breakpoint, or the prefix changes each time) means you pay the write premium for nothing. Verify cache hits via the response `usage` cache fields.

## Retrieval over stuffing
**What**: Instead of pasting whole files/docs/schemas, fetch and send only the relevant slice.
**When**: The prompt contains large source material where only a fraction bears on the task. Whole-file dumping (bloat §3) and over-broad RAG (§8).
**Before/after**:
- Before: paste a 2,000-line module to ask "what does `parse_config` do?" (~7,000 tokens).
- After: grep to `parse_config`, send that function plus its imports (~250 tokens). ~96% less on that component.
**Saves**: Frequently 5-50× on the stuffed component. Also improves quality — less irrelevant context to distract the model.
**RAG specifics**: lower top-k, shrink chunk size, add a reranker so only truly relevant chunks survive, and use two-stage retrieve→rerank. Measure used-vs-retrieved chunk ratio; if you retrieve 10 and use 2, cut k.

## Summarization / compaction
**What**: Replace verbose history or stale context with a compact summary that preserves what later turns actually need.
**When**: Long conversations/agent runs where history grows unbounded (bloat §7), or stale-but-attached context (§2).
**How**: Periodically summarize old turns into a short state digest; drop superseded tool results and intermediate scratch work; keep recent turns verbatim and compress the tail. In agent loops, compact once history crosses a token threshold rather than every turn.
**Saves**: Can hold per-turn input roughly flat instead of letting it climb, turning a runaway late-session cost back into a bounded one. The summarization call itself costs tokens, so compact in batches, not constantly.

## Output shaping
**What**: Constrain what the model emits — format, length, and verbosity.
**When**: Chatty/unconstrained output (bloat §6). Output tokens are the priciest class, so this is high-leverage.
**Levers**:
- Set a realistic `max_tokens` — a hard ceiling on the most expensive tokens.
- Ask for the tightest useful format: a value, a list, JSON, a table — not prose. Use structured output / tool-call output when the result is data.
- Instruct "answer directly, no preamble, no restating the question." Kills "Sure! I'd be happy to..." filler.
- For extraction/classification, demand just the label/fields, not an explanation, unless the explanation is the product.
**Before/after**:
- Before: "Explain whether this review is positive or negative." → a paragraph (~120 output tokens).
- After: "Respond with exactly one word: positive or negative." → 1 token. ~99% less output on that call, billed at the premium output rate.
**Saves**: Disproportionate to the token count because output is billed at a multiple of input. Also reduces latency.

## Prompt shaping (input-side tightening)
**What**: The same discipline applied to your own prompt: deduplicate rules, cut filler and preambles, state each instruction once, remove instructions for unused paths.
**When**: Verbose/redundant system prompts (bloat §5), verbose few-shot (§9), redundant tool descriptions (§11).
**Saves**: Multiplied by every call, so even a few hundred tokens trimmed off a system prompt compounds hard at volume. Pair with caching for the remainder.

## Tool-result trimming
**What**: Make tools return only what the model needs.
**When**: Oversized tool payloads (bloat §4) — the worst offender in agent loops because results persist in history.
**Tactics**: select only needed fields; paginate/cap result counts; summarize large outputs (e.g. return a 5-line digest of a 500-line log) before handing back; strip HTML boilerplate/whitespace; return a reference/handle the model can expand on demand instead of the whole blob; never return raw base64 unless an image is genuinely needed.
**Saves**: Compounds — trimming 2,000 tokens off a result saves it on arrival *and* on every subsequent turn it would otherwise ride along in history.

## Model splitting (route to cheaper models)
**What**: Send high-volume, low-difficulty subtasks (classification, routing, extraction, formatting, simple summarization) to a cheaper/smaller model; reserve the top model for hard reasoning.
**When**: One expensive model doing everything, including trivial work (bloat §10).
**Saves**: The per-token price gap across that subtask's whole volume — often the single biggest *dollar* saving even though token counts are unchanged. In agent designs, a cheap "router/triage" model that decides what the expensive model should do can slash overall cost.
**Watch**: Validate the cheaper model meets the quality bar on the specific subtask before switching; the saving is worthless if it forces retries.

## Lazy / deferred context loading
**What**: Don't front-load context the model might need — let it pull context on demand via tools, or load it only on the turn that requires it.
**When**: Pipelines that attach everything "just in case" (bloat §2). Especially powerful in agent/MCP designs.
**How**: Expose retrieval/file-read/search as tools and let the model request specifics, rather than pre-stuffing the prompt. Defer large references behind a fetch the model calls only when relevant.
**Saves**: You stop paying for context that most calls never use. Trades a possible extra tool round-trip against not re-sending large context on every call — usually a clear win when the context is large and only sometimes needed.

---

## Combining techniques
The biggest wins stack: **trim** the component to its minimum, **then cache** what remains, **then shape** the output, **then route** trivial calls to a cheaper model. Sequence your recommendations so each builds on the last, and recompute the running token budget after each so the reported savings reflect the combined effect, not double-counted overlaps.
