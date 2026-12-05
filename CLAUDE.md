# Progress updates (every chat, every task)

1. **Before starting**, post one line with an estimate:
   `Plan: ~N Claude tokens needed · ~M min`
2. **About every 2 minutes while working**, post one short line, and keep working (don't pause or wait for a reply):
   `~X% done · ~Y min left · ~A tokens used / ~B tokens still needed`
3. Nothing else in these updates: no extra explanation.
4. Token and time figures are estimates. Label them with `~`.

# Use few Claude tokens

- Read only the files or line ranges you need. Don't re-read files you already have.
- Keep replies short. No long summaries or recaps.
- Don't start subagents unless asked.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
