# Zubaan

Zubaan is a voice-first prototype for the Scaler × Wispr Flow hackathon. Workers can record wage terms, ask employers to confirm them, and report payments. The shared room and role links are for demonstrations. Enter fictional details for your own walkthrough.

If you're contributing with a coding agent, start with [the project context and rules](AGENTS.md).

## Run the demo

With Docker and Docker Compose installed, run:

```sh
docker compose up --build
```

Open [Zubaan](http://localhost:4173). The app starts without a `.env` file or API key. The voice controls show **Wispr key not set** in that case, and you can type your own answers. The SQLite record persists in the `zubaan-data` Docker volume.

1. Open the [Worker view](http://localhost:4173/ux12v31/worker) and select **Record a job**. Speak or type your wage and shift length, answer the follow-up questions, review the terms, then request employer confirmation.
2. Open the [Employer view](http://localhost:4173/ux12v31/employer) in another tab. Read or play the terms, then confirm them or give a different amount.
3. Report a payment in the worker view. If an employer confirmed the terms and you report a full shift, Zubaan compares the amount received with the agreed wage.
4. To share selected records, open **Ask for help**, approve the items, then open the [Caseworker view](http://localhost:4173/ux12v31/caseworker).

## Enable live transcription

Copy `.env.example` to `.env`, replace the `WISPR_API_KEY` placeholder with an approved Wispr developer key, and run `docker compose up -d --force-recreate`. The key stays on the server. The placeholder is treated as unset.

Select **Speak**, allow microphone access, and tap **Stop recording** when finished. The browser sends mono PCM WAV audio at 16 kHz to the server. Zubaan passes the clip to Wispr and puts the returned text in an editable field. Review it before continuing. [Wispr REST API](https://api-docs.wisprflow.ai/rest_api_transcribe)

Microphone capture needs HTTPS or localhost. The app bundles spoken interface prompts. Dynamic readbacks use the browser’s available speech voices. Wages, hours, and weekdays are formatted in the selected language. Free-text terms keep their original wording unless the worker supplies an English version for the English view. The Odia interface clips use [Meta’s MMS Odia speech model](https://huggingface.co/facebook/mms-tts-ory) (CC BY-NC 4.0).

The fixed links represent demo roles. Audio is saved with a record only when the worker chooses to keep it. The caseworker receives a snapshot of the entries and recordings the worker approved, and the worker can revoke it.

## Run with Node.js

Use Node.js 22.13 or later and run `npm start`. If you created a `.env` file, use `node --env-file=.env server/local.mjs` to load it. The defaults are port `4173` and SQLite at `.zubaan/demo.sqlite`. The example file lists the local port, bind address, database path, and optional TLS certificate settings.

Run `npm test` for local checks. `npm run build` builds the separate Cloudflare Worker bundle at `dist/server/index.js`.
