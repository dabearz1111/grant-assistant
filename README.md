# Grant Assistant

A small web app that helps under-resourced nonprofits get a running start on grant
applications. You save your organization's basic details once, paste in a funder's
grant announcement (an "RFP"), and the app uses Claude to give you three things back:

1. **A tailored first-draft narrative** — a plain-English starting draft that already
   weaves in your mission, budget, focus areas, and location.
2. **Eligibility-mismatch flags** — a short list of places where your organization
   might *not* fit the funder's rules (wrong region, budget too big, wrong age group,
   and so on), each with a one-line reason.
3. **A required-attachments checklist** — the documents the RFP says you'll need to
   submit (501(c)(3) letter, project budget, board list, etc.), pulled out of the text.

The goal is to save a small nonprofit's staff hours of blank-page work and to catch
obvious "we're not even eligible" problems *before* they spend a week writing.

## Who it's for

Small nonprofits that don't have a dedicated grant writer. Everything runs from one
page. Your organization profile is stored **in your own browser** (via `localStorage`)
— it is never sent to or saved on a server.

## Run it

You need Node 18+ installed.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

**It works with zero setup.** If you don't provide an API key, the app runs in
**demo mode**: it returns a realistic, clearly-labeled sample so you can see the whole
flow immediately. A yellow "Demo mode" banner appears above the results.

To get live results from Claude, add a key:

```bash
cp .env.example .env.local
# then edit .env.local and paste your real ANTHROPIC_API_KEY
npm run dev
```

The API key is read only in the server-side API route (`app/api/generate/route.ts`)
and is never exposed to the browser.

Try it with the seeded sample data in `sample-data/`:
- `sample-data/sample-org-profile.json` — an example org profile.
- `sample-data/sample-rfp.txt` — a one-page fictional foundation RFP. Paste it into
  the "Grant RFP" box.

### Other commands

```bash
npm run build   # production build
npm test        # run the unit tests (Vitest)
```

## Guardrails

Grant eligibility is high-stakes: a nonprofit can waste weeks applying for something
it was never eligible for, or submit a draft that overstates what it can verify. This
tool is deliberately built to reduce that risk rather than hide it:

- **Everything is labeled a FIRST DRAFT, not a submission.** A persistent note sits
  directly above the output: *"This is an AI-generated first draft. Verify every
  eligibility claim and requirement against the funder's official RFP before
  submitting."*
- **The tool flags what it cannot verify.** Instead of confidently asserting "you're
  eligible," it surfaces a list of *possible mismatches* and tells the user to confirm
  each one against the funder's actual criteria. When it's unsure, it flags rather than
  assumes a fit.
- **The AI key stays server-side.** The model is only ever called from a server API
  route, so the key can't leak to the browser.
- **Structured output is validated.** The model is asked to return JSON matching a Zod
  schema; if the response doesn't parse, the app fails gracefully with a clear message
  instead of showing garbage.

The tool is an assistant, not an authority. It does not give legal advice and does not
guarantee eligibility.

## How it works (architecture)

- **Next.js 14 (App Router) + TypeScript + Tailwind CSS v3.**
- The single interactive page (`app/page.tsx`) is a client component, so `next build`
  never makes a model call at build time.
- `app/api/generate/route.ts` is the only place the Anthropic SDK is used. It builds a
  prompt, calls `claude-sonnet-5`, extracts the text, and validates it against a Zod
  schema. With no key set, it returns the canned demo object instead.
- `lib/schema.ts` holds the deterministic, testable pieces: the org-profile
  serialize/deserialize used for `localStorage`, and the Zod schema + parser for the
  model's structured response.
- `lib/prompt.ts` holds the prompt builder and the demo sample.

## Tests

`npm test` runs Vitest against the deterministic logic in `lib/`:

- Org-profile round-trips correctly to/from the `localStorage` string shape, and
  degrades gracefully on missing or malformed data.
- The Zod schema accepts well-formed model responses and rejects malformed ones.
- The response parser handles raw JSON, fenced JSON, and JSON wrapped in prose.

## What I'd do differently

- **Persist past drafts.** Right now a generated draft disappears on refresh. A simple
  local history (still browser-only) would let staff compare drafts across RFPs.
- **Stream the narrative.** The narrative is the slow part; streaming it token-by-token
  would make the app feel much faster than the current single request/response.
- **Ground the eligibility flags harder.** Today the flags are the model's best read of
  the RFP text. A stronger version would extract the funder's rules into explicit
  fields (budget cap, region, grades served) and check the org profile against each,
  so every flag traces back to a specific line of the RFP.
- **Add real input limits and retries.** Very long RFPs should be chunked, and transient
  API failures should retry with backoff rather than surfacing immediately.
- **Broaden test coverage** to the API route itself (with the SDK mocked), not just the
  pure `lib/` logic.

## License

MIT — see [LICENSE](./LICENSE).
