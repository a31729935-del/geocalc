# GeoCalc Free Practice Question API

Static JSON files in a public GitHub repository. No server, no database, no API key, no token.
The app reads them from `https://raw.githubusercontent.com/…` and keeps a copy on the device.

## 1. Publish it

1. On GitHub create a **public** repository, for example `geocalc-questions`.
2. Upload this `question-bank` folder (keep the folder structure), on branch `main`.
3. Open `https://raw.githubusercontent.com/YOUR-USER/geocalc-questions/main/question-bank/manifest.json`
   in a browser. You should see JSON.
4. In the app's `js/qbank_config.js` set
   ```js
   baseUrl: 'https://raw.githubusercontent.com/YOUR-USER/geocalc-questions/main/question-bank/',
   ```
5. Run `node tools/build.js` (updates the offline cache version), then re-host or rebuild the app.
6. Open **Question Bank & Quizzes**. The status line should say "Questions updated."

The app repository itself can be used instead of a separate one. Never commit a token or password:
reading a public repository needs none.

## 2. Files

```
manifest.json            generated: list of files with SHA-256, bank version, retired ids, names
taxonomy.json            display names of classes, subjects, chapters, topics (en / bn / hi)
retired.json             ids to withdraw, e.g. ["gc-mcq-0007"] (removes all its languages)
en/ bn/ hi/              one folder per language:
  mcq.json  viva.json  practical.json  numerical.json  explanations.json
schema/                  JSON Schemas (draft 2020-12)
```

Sample content: 53 questions (19 MCQ, 9 viva, 9 practical, 16 numerical) in each of 3 languages,
each with a short explanation and a longer one in `explanations.json`.

## 3. Question format

```json
{ "id": "gc-mcq-0020-en", "qid": "gc-mcq-0020", "type": "mcq",
  "class": "12", "subject": "geography", "chapter": "population", "topic": "density",
  "difficulty": "easy", "language": "en",
  "question": "…?", "options": ["…", "…", "…", "…"], "correctAnswer": 0,
  "explanation": "…" }
```

| Field | Rule |
|---|---|
| `id` | unique across the bank (`qid` + language) |
| `qid` | same for all translations; progress and retirement use it |
| `type` | `mcq`, `viva`, `practical`, `numerical`; must match the file |
| `difficulty` | `easy`, `medium`, `hard` |
| `options` | 2–6 different strings; `[]` for viva |
| `correctAnswer` | 0-based option index; for viva, the model answer text |
| `check` | optional, numerical only: `{"expression": "…", "value": 0, "unit": "…"}` used by tests |

Longer explanation (`explanations.json`):
`{ "id": "ex-gc-mcq-0020-en", "questionId": "gc-mcq-0020-en", "language": "en", "detail": "…" }`

## 4. Add or correct questions

1. Edit the language files (and `taxonomy.json` for a new chapter or topic).
2. `node tools/build.js` – validates everything, stops on invalid or duplicate entries,
   rewrites `manifest.json` (and the app's built-in copy).
3. `node tests/qbank.js && python3 tests/schema_check.py`
4. Commit and push **the data files and `manifest.json` together**.

Run these from the full app folder; `tools/` uses files in `js/`.
`tests/qbank.js` expects all three languages to stay in step and every question to have a long explanation.
For a new numerical question, add `check` to the English record.
The tests confirm arithmetic and structure only; someone who knows the subject should check new facts and translations.

## 5. How updating works

- Built-in and saved questions appear immediately; the network never blocks practice.
- At most one automatic `manifest.json` check per language every 12 hours (`checkIntervalHours`);
  5 minutes' pause after a failure. "Check for updates" / "Retry" check at once.
- Only files whose SHA-256 changed are downloaded, and only for the selected language.
- Requests use `cache: 'no-cache'`, so the browser itself revalidates (ETag / 304). The app sets
  no `If-None-Match` header on purpose: it would need a CORS preflight, which
  raw.githubusercontent.com
  [rejects](https://github.com/orgs/community/discussions/24659).
- A file that fails to download, fails its checksum or cannot be read is ignored; the old copy stays.
- GitHub caches raw files for a few minutes, so just after a push you may see one failed check.
  Where the browser offers no `crypto.subtle`, the checksum step is skipped.
- Storage: IndexedDB `geocalc-qbank`, falling back to `localStorage`.
  Scores: `localStorage` key `geocalc.qbprog`.

Raw file hosting is meant for light use and GitHub may rate-limit heavy traffic.
Anyone can read a public repository, including the answers; do not use it for real examinations.
The repository's licence decides what others may do with your questions.
