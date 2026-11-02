# Token-Bloat Patterns

A catalogue of the common ways LLM workloads waste tokens. For each: how to spot it, why it costs, and the fix (cross-referenced to `techniques.md`). Walk your token budget against this list during the Diagnose phase.

Patterns are ordered roughly by how often they're the biggest sink in real systems.

---

## 1. No prompt caching on a stable prefix
**Spot it**: A long, identical prefix (system prompt + tool defs + few-shot examples + a fixed document) is re-sent on every API call or every turn, with no cache control set. The token budget shows a large component with a high "times sent" multiplier.
**Cost**: You pay full input price for the same tokens over and over. A 10,000-token stable prefix across 1,000 calls is 10M input tokens billed at full rate.
**Fix**: Prompt caching (see techniques.md §Caching). Cached prefix reads are dramatically cheaper than full-price input. This is usually the single highest-ROI change for any repeated workload, and it requires no content changes — just marking the stable prefix as cacheable.

## 2. Re-sending unchanged context every turn
**Spot it**: A multi-turn conversation or agent loop where the same documents, instructions, or retrieved context ride along in every request even though they haven't changed and were already "seen".
**Cost**: Grows linearly with turn count. The 5,000-token doc you attached on turn 1 is re-billed on turns 2-20.
**Fix**: Cache the stable parts (§Caching); for genuinely dynamic-but-stale context, summarize/compact it (§Compaction); lazy-load context only when a turn actually needs it (§Lazy loading).

## 3. Dumping whole files instead of relevant slices
**Spot it**: The prompt includes entire files, full API docs, complete database schemas, or whole web pages when only a fraction is relevant to the task.
**Cost**: Often 5-50× the necessary tokens. A 2,000-line file pasted to answer a question about one function.
**Fix**: Retrieval over stuffing (§Retrieval) — send only the relevant slice. Grep/search to the relevant region first; pass line ranges, not files. For docs, pass the relevant section, not the manual.

## 4. Oversized tool-result payloads
**Spot it**: A tool returns a large raw blob — full HTTP responses, entire query result sets, unfiltered directory listings, base64 images, verbose logs. In an agent loop this result then lives in history and is re-sent every subsequent turn.
**Cost**: Double whammy: large on arrival, and re-sent for the rest of the conversation. A tool that returns 8 KB of JSON when the model needs 3 fields wastes ~2,000 tokens per turn thereafter.
**Fix**: Tool-result trimming (§Tool trimming) — have the tool return only the fields the model needs, paginate or cap result size, summarize large outputs before returning, and strip boilerplate. Consider returning a handle/reference the model can expand on demand rather than the full payload.

## 5. Verbose / redundant system prompts
**Spot it**: System prompt restates the same instruction multiple ways, includes long preambles ("You are a helpful assistant that always strives to..."), exhaustive politeness, duplicated rules, or instructions for cases that never occur. Often grows by accretion as people append fixes.
**Cost**: Paid on every single call. A bloated system prompt is the most-multiplied component in most systems.
**Fix**: Tighten the prompt (§Output/prompt shaping). Deduplicate rules, cut filler, state each instruction once, and remove instructions for unused features. Move rarely-needed detail behind a tool or reference the model can pull on demand. Then cache what remains (§Caching).

## 6. Chatty, unconstrained model output
**Spot it**: Responses include long preambles ("Sure! I'd be happy to help with that. Let me explain..."), restated questions, hedging, or full prose where a list or single value was wanted. No `max_tokens` cap, or one set far above real need.
**Cost**: Output tokens are typically billed several times the rate of input tokens, so verbose output is disproportionately expensive. In an agent loop, verbose intermediate output also re-enters history and re-bills as input later.
**Fix**: Output shaping (§Output/prompt shaping) — ask for concise formats, set a realistic `max_tokens`, request structured/JSON output, and explicitly instruct "no preamble, answer directly". This cuts the most expensive token class.

## 7. No compaction of long histories
**Spot it**: A long-running conversation or agent that keeps full verbatim history indefinitely. Input tokens per turn climb steadily as the transcript grows.
**Cost**: Quadratic-ish in practice — every new turn re-sends the entire growing history, so cost per turn rises and the totals balloon late in a session.
**Fix**: Summarization / compaction (§Compaction) — periodically replace old turns with a compact summary, drop superseded tool results, and keep only what later turns actually reference.

## 8. Over-broad retrieval (RAG returning too much)
**Spot it**: The retriever returns top-k chunks where k is large, chunks are big, or many returned chunks are irrelevant. The model uses 2 chunks but you paid for 10.
**Cost**: The retrieved-context row dominates the budget and most of it is wasted.
**Fix**: Retrieval tuning (§Retrieval) — lower k, use a reranker to keep only truly relevant chunks, shrink chunk size, and consider a two-stage retrieve-then-rerank. Don't re-send retrieved context across turns if it was already used (§2).

## 9. Verbose few-shot examples
**Spot it**: Many long few-shot examples in the prompt, more than needed to establish the pattern, or examples far longer than real inputs.
**Cost**: Paid on every call (and a prime caching candidate if kept).
**Fix**: Use fewer, shorter, representative examples; trim each to the minimum that conveys the pattern. If the model is already reliable, drop examples entirely and test. Whatever remains, cache it (§Caching).

## 10. Wrong model for the job
**Spot it**: The most capable (and most expensive) model used for simple, high-volume subtasks — classification, extraction, routing, formatting — that a smaller/cheaper model handles fine.
**Cost**: Per-token price difference across the entire volume of those calls.
**Fix**: Model splitting (§Model splitting) — route cheap subtasks to a cheaper model, reserve the expensive model for the hard reasoning. Often the largest dollar saving even when token counts don't change.

## 11. Redundant tool definitions
**Spot it**: Many tools defined with long descriptions and verbose JSON schemas, all sent on every turn, including tools rarely or never used in a given context.
**Cost**: Tool schemas count as input on every turn of an agent loop. 20 verbose tools can be thousands of tokens re-sent constantly.
**Fix**: Trim tool descriptions to essentials, only expose the tools relevant to the current task/phase, and cache the tool block if it's stable (§Caching). For MCP servers, prune the tool surface you load (see claude-code.md).

---

When several patterns apply, remember the multiplier rule from measuring-tokens.md: a pattern on a component that's sent 50 times matters far more than the same pattern on a one-shot component. Rank fixes by `tokens_saved_per_occurrence × occurrences`.
