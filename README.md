# Zubaan

Zubaan is a voice-first prototype for the Scaler × Wispr Flow hackathon. Workers can record wage terms, ask employers to confirm them, and report payments. The shared room and role links are for demonstrations. Enter fictional details for your own walkthrough.

If you're contributing with a coding agent, start with [the project context and rules](AGENTS.md).

## Run the demo

With Docker and Docker Compose installed, run:

```sh
docker compose up --build
```

Open [Zubaan](http://localhost:4173). The app starts without a `.env` file or API key. When neither transcription provider is configured, the voice controls show **Wispr key not set** and you can type your own answers. The SQLite record persists in the `zubaan-data` Docker volume.

1. Open the [Worker view](http://localhost:4173/ux12v31/worker) and tap your language. A fresh room opens the first wage question. If you already have a record or draft, the app reads the worker menu so you can choose what to do. Speak or type your wage and shift length, answer the follow-up questions, review the terms, then request employer confirmation.
2. Open the [Employer view](http://localhost:4173/ux12v31/employer) in another tab and choose a language. With Sarvam configured, the employer sees and can hear the shared terms in that language. **Original agreement** opens the worker's original wording when a translation is shown. Confirm the terms or give a different amount.
3. Report a payment in the worker view. If an employer confirmed the terms and you report a full shift, Zubaan compares the amount received with the agreed wage.
4. To share selected records, open **Ask for help**, approve the items, then open the [Caseworker view](http://localhost:4173/ux12v31/caseworker).

After saving an agreement or payment, Zubaan asks the worker about other concerns in their selected language. They can finish, or describe what happened and review it as a separate private report. They can choose later whether to share the report with a caseworker.
Workers can open each saved workplace report directly from **Saved reports** on the Worker home.

## Enable live transcription

Copy `.env.example` to `.env` and replace the placeholder for your provider: `WISPR_API_KEY` for Wispr Flow or `SARVAM_API_KEY` for Sarvam AI. Then run `docker compose up -d --force-recreate` and refresh the browser. Both placeholders are treated as unset. If both real keys are configured, Wispr takes priority. Leave the Wispr key blank or at its placeholder to use Sarvam.

Select **Speak**, allow the named provider to transcribe, grant browser microphone access, and tap **Stop recording** when finished. Zubaan sends mono PCM WAV audio at 16 kHz to the selected provider and puts the returned text in an editable field. Sarvam uses `saaras:v4` in `transcribe` mode for clips up to 30 seconds. Review the text before continuing. [Wispr REST API](https://api-docs.wisprflow.ai/rest_api_transcribe) · [Sarvam speech-to-text API](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)

Microphone capture needs HTTPS or localhost. Zubaan ships with conversational Sarvam Bulbul v4 Flash clips for the guide in all nine languages. These play with or without API credentials. Dynamic agreement and record readbacks use the browser’s available speech voices.

The Employer and Caseworker views format wages, hours, dates, and weekdays in the selected language. With `SARVAM_API_KEY` configured, they translate the shared free-text terms, including written payday phrases. The Caseworker view shows the original alongside the selected language, which defaults to English. Employer readback uses the same translated terms shown on screen.

Both views look up each piece of text in the same database cache by original wording, source language, and target language before using Sarvam. Worker-entered English takes priority in the English view. The app preserves the original records and uses only the terms visible to each role. Cached translations still load without a key, and the original remains available if a translation is missing. [Sarvam translation API](https://docs.sarvam.ai/api-reference/text/translate-text)

To regenerate bundled clips after editing the localized prompts, install FFmpeg and run `node --env-file=.env scripts/generate-prompts.mjs` with a Sarvam key in your local `.env`. Pass specific MP3 filenames to regenerate just those clips. This is a one-time synthesis step that uses only the app’s built-in interface copy.

The fixed links represent demo roles. Audio is saved with a record only when the worker chooses to keep it. The caseworker receives a snapshot of the entries and recordings the worker approved, and the worker can revoke it.

## Run with Node.js

Use Node.js 22.13 or later and run `npm start`. If you created a `.env` file, use `node --env-file=.env server/local.mjs` to load it. The defaults are port `4173` and SQLite at `.zubaan/demo.sqlite`. The example file lists the local port, bind address, database path, and optional TLS certificate settings.

Run `npm test` for local checks. `npm run build` builds the separate Cloudflare Worker bundle at `dist/server/index.js`.

## Deploy to Vercel

Link this repository to a Vercel project and connect a Turso Cloud database through [Vercel Marketplace](https://vercel.com/marketplace/tursocloud/database). The integration sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for the environments you select. The server applies the SQLite schema from `drizzle/` when it first uses the database. Turso stores the demo record and translation cache across deployments.

Set `SARVAM_API_KEY` and optionally `WISPR_API_KEY` in Vercel's server environment variables, then deploy with `vercel deploy --prod`. Open `/ux12v31/worker` on the deployed URL to check the demo. The local Docker volume does not get uploaded. Use fictional data on the hosted demo because the role links are shared.
