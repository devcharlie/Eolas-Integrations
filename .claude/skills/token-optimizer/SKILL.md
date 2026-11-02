---
name: token-optimizer
description: Audits and reduces LLM token usage and cost across prompts, system prompts, conversation context, agent and tool designs, RAG pipelines, and Claude Code usage itself. Use this skill whenever the user wants to reduce token usage, cut their Claude or API bill, lower inference cost, optimize or trim a prompt, shrink the context window, fix context bloat, figure out why something is "using so many tokens" or "burning tokens", make an agent or tool loop cheaper to run, or speed up a slow LLM call by sending less. Trigger on phrasings like "reduce token usage", "why is this using so many tokens", "cut my Claude bill", "optimize this prompt", "trim the context window", "my agent is too expensive", "context bloat", "make this cheaper to run", "improve token usage", or any request about token budgets, prompt caching, retrieval-vs-stuffing, or output length even when the word "token" is never used.
---

# Token Optimizer

Diagnose where tokens are being spent in an LLM workload, then prescribe concrete fixes with estimated savings. This skill applies to single prompts, system prompts, multi-turn conversations, agent/tool-call loops, RAG pipelines, and Claude Code usage itself.

The goal is always the same: **find the biggest token sinks, fix the ones with the best savings-to-effort ratio, and quantify the win.** Don't optimize blindly — measure first, then target the heavy items.

## When to use this

Use this skill when the user wants to spend fewer tokens or less money on LLM work: optimizing a prompt, cutting an API/Claude bill, trimming context, debugging why something is expensive or slow, or designing an agent/tool/RAG pipeline to be cheaper. If the user just wants the LLM to produce better answers (quality, not cost), this skill is only relevant insofar as cost is involved.

## Workflow

Follow these phases in order. Skip phases that don't apply (e.g. no RAG → skip retrieval), but always do Measure before Prescribe — recommending fixes without knowing where tokens actually go produces generic advice that often misses the real sink.

### 1. Scope

Establish what you're optimizing and what "input" looks like:
- **Artifact type**: a single prompt? a system prompt? a full conversation/context window? an agent tool-call loop? a RAG pipeline? Claude Code session behavior?
- **Volume**: roughly how often does this run? (Per-call savings matter little at 10 calls/day and enormously at 10M calls/day. Caching and per-call overhead trade off very differently at scale.)
- **Constraints**: what must not change? (e.g. "the few-shot examples are load-bearing", "output must stay JSON", latency targets).

If you have the actual prompt/code/transcript, read it. If not, ask for it or work from the description — but say which you did.

### 2. Measure

Estimate or count the tokens for each component so you can rank them. See `references/measuring-tokens.md` for the full methodology. Quick version:
- **Quick estimate**: English text ≈ `chars / 4` tokens (≈ 0.75 tokens/word). Code and JSON are denser — use `chars / 3.5`. Good enough to rank components within ~10-20%.
- **Exact count**: use a tokenizer. For Claude, the Anthropic API's `count_tokens` endpoint (or the SDK's `client.messages.count_tokens(...)`) gives exact input token counts including system prompt and tools, and is free. For local estimates, `tiktoken` is fine for ballparking even on Claude.
- The bundled helper `scripts/estimate_tokens.py` gives a fast char-based estimate plus a breakdown for a file, a string, or a directory — use it to get numbers quickly without network calls.

Break the workload into a token budget table: how many tokens go to system prompt, tool definitions, retrieved context, few-shot examples, conversation history, the live user turn, and expected output. **Whatever is largest and most repeated is your primary target.** A 2,000-token system prompt re-sent on every one of 50 turns costs 100,000 input tokens; a one-time 2,000-token document costs 2,000. Repetition multiplies cost — always weight by how many times a component is sent.

### 3. Diagnose

Walk the token budget against the catalogue of common bloat patterns in `references/bloat-patterns.md`. For each component, identify which patterns apply (redundant/verbose system prompt, whole-file dumping, no prompt caching on a stable prefix, re-sending unchanged context every turn, oversized tool results, verbose few-shot examples, chatty unconstrained output, no history compaction, over-broad retrieval, etc.). Note the estimated tokens each pattern is costing.

### 4. Prescribe

For each diagnosed issue, recommend a specific fix from the techniques in `references/techniques.md` (prompt caching, retrieval over stuffing, summarization/compaction, output shaping, tool-result trimming, model splitting, lazy-loading context). Give a concrete before/after where it helps, and estimate the savings in **both tokens and percent**, plus dollars if you have or can reasonably assume pricing.

Rank fixes by savings-to-effort. Lead with the changes that are cheap to make and save the most. Be honest when a fix trades cost against quality or latency.

### 5. Report

Produce the report using the exact structure in the "Output format" section below. Run through the audit checklist in `references/checklist.md` first to make sure you didn't miss a common sink.

## Output format

Use this template for the final report:

```
# Token Audit: [artifact]

## Where tokens go
[Token budget table: component | est. tokens | × times sent | total | % of total.
Rank rows by total descending. Note quick-estimate vs exact-count.]

## Findings (ranked by savings)
For each issue, in priority order:
### [N]. [Short title] — saves ~[X] tokens (~[Y]%[, ~$Z])
- **Where**: which component / line / turn
- **Why it costs**: the bloat pattern
- **Fix**: the specific change (with before/after if useful)
- **Tradeoff**: quality/latency/effort cost, or "none"

## Estimated total savings
[Sum: from ~A tokens/call to ~B tokens/call, ~Y% reduction. If volume known,
project monthly/annual token and $ savings. State assumptions.]

## Quick wins vs. larger refactors
[Two short lists: do-now (minutes) vs. worth-planning (caching infra, RAG changes).]
```

Keep estimates clearly labeled as estimates. It's better to give a defensible range ("~30-40% reduction") than a false-precision single number. Always state the pricing/volume assumptions behind any dollar figure.

## Reference files

Read these as needed — they hold the detailed material kept out of this file:
- `references/measuring-tokens.md` — how to count/estimate tokens for prompts, contexts, tool loops, and whole agents; the count-tokens approach and chars-per-token heuristics.
- `references/bloat-patterns.md` — catalogue of common token-bloat patterns, each with how to spot it and the fix.
- `references/techniques.md` — the prescriptive toolkit (caching, retrieval, compaction, output shaping, tool trimming, model splitting, lazy loading) with before/after examples and savings notes.
- `references/checklist.md` — the actionable audit checklist to run against the user's case.
- `references/claude-code.md` — Claude Code-specific token sinks and fixes (the user works heavily in Claude Code and builds MCP/LLM tooling).

## Helper script

`scripts/estimate_tokens.py` — fast offline token estimator. Usage:
```
python scripts/estimate_tokens.py path/to/file        # estimate one file
python scripts/estimate_tokens.py --text "some string"  # estimate a string
python scripts/estimate_tokens.py path/to/dir --by-file # per-file breakdown of a directory
```
It reports char count, an English estimate (chars/4) and a code/JSON estimate (chars/3.5). It's a ballpark for ranking, not an exact billing count — for exact Claude counts use the API `count_tokens` endpoint.
