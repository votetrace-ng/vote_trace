# Workspace Agent Rules: VoteTrace Nigeria

- For simple tasks, do not read the whole project docs.
- For code changes, inspect the relevant files, entrypoints, manifests, and tests first.
- Use `index.json` as the repo map when app flow, data shape, prompts, tests, or architecture may change.
- Read `architecture.md` when architecture, runtime behavior, config, dependencies, or user-visible behavior may change.
- Keep context targeted. Prefer `grep_search` or short file ranges instead of loading everything.
- **Task Tracking Rule:** Whenever a feature, fix, or setup step is completed, check off its item in `TASKS.md` and append a summary row to the Execution Log (or run `node scripts/task-logger.mjs log`).
- **Strict Site Copy Rule (No Em-Dashes):** NEVER use em-dashes (`—`, `&mdash;`, `\u2014`) anywhere in site copy, UI labels, headings, descriptions, page titles, metadata, placeholders, or user-facing API messages. Use periods, commas, colons, pipes (`|`), or parentheses instead.
- **Strict Real Data Only Rule:** NEVER seed, display, or fall back to sample, mock, or placeholder electoral data (polling units, parties, elections, candidates, or demo vote counts) unless explicitly authorized by the user.
- **Strict Commit Message Rule (Conventional Commits v1.0.0):** ALWAYS write Git commit messages using the Conventional Commits v1.0.0 standard: `<type>(<optional-scope>)[!]: <imperative summary>`. Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Keep the subject line lowercase, imperative mood, concise (<= 72 characters), with no trailing period and no em-dashes. For breaking changes, add `!` before `:` and/or a `BREAKING CHANGE:` footer; when needed, add a blank line followed by a brief body explaining why.
- **Strict Brand Typography & Logo Rule for Generated Images:** Whenever generating social cards, WhatsApp banners, or OG images for VoteTrace Nigeria, ALWAYS use the exact website font family defined in `apps/web/src/app/fonts.css` (`Space Grotesk` for primary sans/headings, `Space Mono` for badges/pills/metadata, `Anton` for display accents) and embed the official VoteTrace Index Fingerprint logo (`apps/web/public/icons/icon-512.png`).
