# Working on Zubaan

Zubaan is a voice-first hackathon prototype for wage agreements across languages. In the core flow, a worker records and reviews a wage agreement, requests employer confirmation, and the employer accepts the terms or gives a counteroffer. The worker can also log payments and choose which records to share with a caseworker.

The three roles share a demo room. Their links do not authenticate real users. Use fictional people, terms, and recordings during development.

## Where to start

| Area | Files |
| --- | --- |
| Screens and agreement workflow | `public/screens.mjs`, `public/app.mjs` |
| Microphone, WAV encoding, and playback | `public/voice.mjs` |
| Parsing amounts, dates, and spoken commands | `public/interpret.mjs` |
| Localized labels and readback | `public/i18n.mjs`, `public/locales.mjs`, `public/view.mjs` |
| Wispr calls and record endpoints | `server/api.mjs` |
| Validation, revisions, and visibility by role | `server/domain.mjs` |
| Local server and SQLite | `server/local.mjs`, `drizzle/` |
| Run and verify | `README.md`, `docker-compose.yml`, `test/zubaan.test.mjs` |

The app uses browser JavaScript and Node.js with SQLite for local development. Voice replies go from the microphone through the server to Wispr or Sarvam, then into an editable transcript before the app uses them. Typed input reaches the same review flow.

## Project rules

- Keep one core workflow working from start to finish. Use current user input and saved records for transcripts, terms, and readbacks. Keep fixed values in tests or clearly labeled examples.
- Keep `docker compose up` working on a clean checkout with no `.env` and no API key. Use Sarvam if the Wispr key is unset or a placeholder and the Sarvam key is configured. When neither is configured, show **Wispr key not set** and keep typed entry usable.
- Keep API keys on the server. Commit `.env.example` with placeholders and leave real secrets, local SQLite data, and user recordings out of Git and PRs. Test live transcription only with a configured key.
- Preserve the worker's opportunity to review and correct captured terms. Keep the original terms when the employer makes a counteroffer. A response must apply to the revision the employer reviewed.
- Preserve the separate choices for transcription, audio retention, and caseworker sharing. Update the supported locales when changing user-facing copy.

## Working from a fork

1. Sync your fork with `SyedYousufFaizan/zubaan:main` and create a feature branch. Inspect the relevant files and existing behavior before editing.
2. Run `docker compose up --build` and open `http://localhost:4173`. Use the Worker and Employer links from the README to exercise the workflow with typed input while Wispr is unavailable.
3. Run `npm test` for behavior changes. Check the affected flow yourself and report any checks that need a real key. Run `npm run build` when changing the hosted build or its inputs.
4. Push the feature branch to your fork and open a focused PR against upstream `main`. Explain what changed, give steps to verify it, and leave it open for review. Ask before deploying or submitting anything to the hackathon.
