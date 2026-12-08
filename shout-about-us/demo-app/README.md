# Review inbox (demo)

A small inbox for one restaurant location, built on the Shout About Us sandbox. For demonstration only.

- Lists the location's reviews from every connected site, with filters for **Needs reply** and **Replied**.
- Drafts a reply with the vendor's AI in a chosen tone. The draft is always editable.
- Posts only after someone clicks **Approve and post** and confirms. Sites where a reply can't be changed later get an extra warning.
- Checks each site's reply rules while you type (length, links, emoji, reply window, one reply only) and again on the server before posting. Rules the review site enforces afterwards show up as a plain-language status on the reply.
- Light and dark themes (or follow the system), and a layout that works on phones.
- **Ask the assistant**: a read-only chat that answers questions about your reviews and about the vendor's documentation. It never posts.

What was hard to build, in plain language: [CHALLENGES.md](CHALLENGES.md). What we found about the vendor: [the assessment](../README.md).

## Run it

Run every command in this README from the `shout-about-us/demo-app` folder.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. With `SAU_API_KEY` empty, the app creates a sandbox key on start. That key, and any replies posted with it, reset when the server restarts.

## Set up the assistant

The assistant runs on Claude Managed Agents. It reads reviews through this app's server and reads the vendor's public documentation server (`https://docs.shoutaboutus.com/mcp`) with its read-only tools only.

1. Sign in to Claude once on this machine:

   ```bash
   ant auth login   # or set ANTHROPIC_API_KEY
   ```

2. Create the agent and its environment. This saves `ASSISTANT_AGENT_ID` and `ASSISTANT_ENVIRONMENT_ID` to `.env.local`. Run it again after changing `src/lib/assistant/definition.ts` to update the agent.

   ```bash
   npm run setup:assistant
   ```

3. Restart `npm run dev`.

Each chat is capped at $2 of usage. **New chat** starts a fresh one.

## Tests

```bash
npm test             # unit tests (Vitest)
npm run test:e2e     # browser tests (Playwright)
```

- **Unit tests** sit next to the code they test (`*.test.ts`). They cover the reply rules, the mapping of vendor responses and errors, the API routes and the assistant's tools and chat loop. The vendor and Claude are mocked, so they run offline and cost nothing.
- **Browser tests** (`e2e/`) drive the real UI in Chromium with the app's `/api` answers mocked: listing and filters, AI drafts, rule checks while typing, the approve dialog, posting and its status, blocked replies and the assistant panel. They start `npm run dev` if it isn't already running.
- **Live smoke test**: `npm run test:e2e:live` posts one real reply to the vendor sandbox and waits for it to go live. It never runs by default.

The first time, install the browser for Playwright with `npx playwright install chromium`.

## Where things live

| Path | What it does |
|---|---|
| `src/lib/vendor/` | Calls the vendor API and turns its responses into the app's review shape |
| `src/lib/reviews/` | Reply rules, error messages, formatting |
| `src/app/api/` | The app's own API used by the browser; the vendor key stays on the server |
| `src/components/inbox/` | Inbox, review panel, reply editor, approve dialog |
| `src/components/ui/` | Base components from shadcn/ui (Radix and Tailwind); restyle them through the tokens in `globals.css` |
| `src/lib/assistant/` | Assistant definition, its review tools, and the chat session loop |
| `scripts/setup-assistant.ts` | One-time assistant setup |
| `e2e/`, `test/` | Browser tests, shared test data and helpers |
