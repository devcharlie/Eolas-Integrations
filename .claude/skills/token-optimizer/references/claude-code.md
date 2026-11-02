# Claude Code & MCP/Agent Token Sinks

Token optimization specific to Claude Code sessions and the MCP/LLM tooling the user builds. Claude Code is itself an agent loop, so the agent-loop patterns from `bloat-patterns.md` apply — but it has its own recurring sinks worth checking directly.

## Where tokens go in a Claude Code session
Every turn re-sends: the system prompt, all loaded tool definitions (built-in + every connected MCP server's tools), `CLAUDE.md` files, and the growing conversation transcript (including every file you've read and every command output). The transcript and the MCP tool surface are usually the two biggest controllable sinks.

## Common sinks and fixes

### Bloated CLAUDE.md
`CLAUDE.md` (project and global) is injected into context for the whole session. Long, rambling, or duplicated instructions cost tokens on every turn.
- **Fix**: Keep it tight and factual. Cut history/rationale that the model doesn't need at runtime. Push detailed playbooks into skills (loaded on demand) instead of CLAUDE.md (always loaded). Deduplicate between global and project CLAUDE.md.

### Reading whole files instead of slices
Reading a large file dumps its entire contents into the transcript, where it's then re-sent for the rest of the session.
- **Fix**: Prefer Grep to locate the relevant region, then Read with an offset/limit to pull only the needed lines. Use Glob to find files instead of reading directories. Avoid re-reading a file already in context. For "what calls X" questions, Grep beats reading every candidate file.

### Large command outputs in the transcript
A command that prints thousands of lines (verbose test output, full logs, big JSON, `find` over a huge tree) injects all of it into history permanently.
- **Fix**: Filter at the source — pipe to head/tail/grep, request summaries, use `--quiet` flags, select specific fields. Prefer the dedicated Grep/Glob tools over shelling out to `grep`/`find`, which return broader output. Don't print whole files to stdout when Read with a range would do.

### Over-broad MCP tool surface
Every connected MCP server contributes its tool definitions to context on every turn. A registry of dozens of MCP tools (each with a JSON schema and description) can be thousands of tokens re-sent constantly — even for tools never used in the session.
- **Fix**: Only connect the MCP servers a project actually needs. For servers with many tools, prefer ones that support deferred/lazy tool loading (tools fetched on demand) over loading the full surface up front. When designing your own MCP servers, keep tool descriptions and input schemas lean — they're re-sent every turn for every consumer. Consolidate overlapping tools.

### No history compaction in long sessions
A long Claude Code session accumulates a large transcript; per-turn input climbs.
- **Fix**: Use the session's compaction/summary mechanism (e.g. `/compact`) to collapse old history once it's large, or start a fresh session for an unrelated task rather than carrying an unrelated transcript. Keep one session scoped to one coherent task.

### Subagent fan-out costs
Spawning subagents multiplies token usage — each carries its own context. Useful for parallelism, but each subagent re-pays for its own system prompt and instructions.
- **Fix**: Give subagents tight, self-contained prompts (don't dump the whole parent context into each). Use subagents for genuinely parallel/large search-and-summarize work where the saved main-thread context outweighs the per-subagent overhead, not for trivial tasks.

## When auditing the user's own MCP/LLM tooling
The user builds MCP servers and LLM tooling, so apply the agent-design lens:
- **Tool schemas are re-sent every turn** for every consumer of the server — treat description/schema length as a recurring cost, not a one-time doc.
- **Tool results persist in the consumer's history** — design tools to return trimmed, model-ready output (the needed fields, a summary, or a reference to expand), not raw upstream payloads. This is the highest-leverage thing a tool author controls (see techniques.md §Tool-result trimming).
- **Favor lazy loading** — expose retrieval/fetch as tools so consumers pull context on demand rather than the server front-loading everything.
- **Make stable prefixes cacheable** — if your tooling builds prompts, order them so the stable prefix comes first and can be cached by the caller (techniques.md §Caching).

For exact Claude pricing, caching mechanics, model IDs, and token-counting API details when quantifying any of the above, consult the `claude-api` skill.
