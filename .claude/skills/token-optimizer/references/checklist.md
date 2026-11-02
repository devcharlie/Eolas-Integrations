# Audit Checklist

Run through this against the user's case before writing the report. It's a net to catch common sinks you might have missed. Check only what applies to the artifact type; note items checked and skipped.

## Measure (always)
- [ ] Built a token budget table splitting the workload into components.
- [ ] Multiplied each component by how many times it's actually sent (the multiplier is where surprises hide).
- [ ] Identified the top 2-3 components by total tokens — these are the targets.
- [ ] Labeled numbers as quick-estimate (chars/4, chars/3.5) vs exact (count-tokens). Used `scripts/estimate_tokens.py` for fast ranking where helpful.
- [ ] Counted the system prompt AND tool definitions (commonly forgotten, often the biggest hidden cost).

## System / static prefix
- [ ] System prompt: any duplicated rules, filler preambles, or instructions for unused paths to cut?
- [ ] Few-shot examples: more or longer than needed to establish the pattern?
- [ ] Tool definitions: descriptions/schemas longer than necessary? Tools exposed that this task never uses?
- [ ] Is there a stable prefix that's re-sent but NOT cached? (Usually the #1 win.)

## Context / retrieval
- [ ] Whole files/docs/schemas pasted where only a slice is relevant?
- [ ] RAG: is top-k or chunk size larger than needed? What's the used-vs-retrieved ratio?
- [ ] Is retrieved/attached context re-sent across turns after it was already used?
- [ ] Could context be lazy-loaded via a tool instead of front-loaded?

## Conversation / agent loop
- [ ] Does per-turn input grow unbounded (no compaction)?
- [ ] Are old/superseded tool results still riding along in history?
- [ ] Tool results: returning raw blobs vs only the needed fields? Any base64 / huge logs?
- [ ] Iteration count: is the loop taking more steps than necessary (each step re-sends the prefix)?

## Output
- [ ] Is `max_tokens` set to a realistic ceiling?
- [ ] Is output verbose where a value / list / JSON would do?
- [ ] Any "Sure, I'd be happy to..." preamble or question-restating to suppress?
- [ ] Is the most expensive token class (output) being spent on things that don't need prose?

## Model / routing
- [ ] Is the most expensive model doing trivial, high-volume subtasks a cheaper one could handle?
- [ ] Could a cheap triage/router model reduce calls to the expensive one?

## Claude Code specific (if applicable)
- [ ] See `references/claude-code.md` — CLAUDE.md bloat, large file reads vs grep/ranges, MCP tool surface, history compaction, subagent fan-out.

## Before reporting
- [ ] Each recommended fix has an estimated saving in tokens AND percent (dollars if pricing known).
- [ ] Fixes are ranked by savings-to-effort, quick wins first.
- [ ] Tradeoffs (quality/latency/effort) stated honestly for each fix.
- [ ] Combined total recomputed (not just summed individually) to avoid double-counting overlapping savings.
- [ ] Pricing/volume assumptions behind any dollar figure are stated.
