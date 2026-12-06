# 0012: Let one Worker module write to the log

- Status: approved by Xavier, 2026-12-02 (merge of PR #12)
- Files: `.oxlintrc.json`, `src/server/tsconfig.json` (comment only)
- Requested by: agent session building the data layer (`/api/atlas`)

## The change

Add one override to `.oxlintrc.json` that turns `eslint/no-console` off for `src/server/log.ts`
only, the same way `cli/output.ts` is the only CLI module allowed to print.

```diff
+    {
+      // Only this module may write to the Worker log (Cloudflare reads the console there).
+      "files": ["src/server/log.ts"],
+      "rules": { "eslint/no-console": "off" }
+    }
```

Also corrects a comment in `src/server/tsconfig.json`: since the scaffold PR, `npm run types`
regenerates `worker-configuration.d.ts`, not `npm run typecheck`. No setting changes there.

## Why

`GET /api/atlas` answers 500 when the database is down or the data fails validation. The visitor
must never see the validation problems, but someone must: on Cloudflare Workers the only way to
write to the Worker's log is the console. Today `no-console` blocks it everywhere in `src/`, so
the Worker would fail silently and nobody would know why the map is empty.

## Before and after

|              | Before (current)                                  | After (proposed)                                                    |
| ------------ | ------------------------------------------------- | ------------------------------------------------------------------- |
| What it does | No module in `src/` may use the console.          | Only `src/server/log.ts` may; every other `src/` file still cannot. |
| What we gain |                                                   | A 500 from the API leaves its cause in the Worker log.              |
| What we lose | Nothing to lose; but data failures are invisible. | One small file can log. A careless log there could record too much. |

## Verdict

**Strictly better**: the rule still holds for every other file, so a stray `console.log` in a
component or domain function is still caught. The one allowed file logs only server-side errors,
which never reach the visitor.

## Alternatives considered

- Let the Worker throw and rely on Cloudflare logging the uncaught exception. Rejected: the
  visitor then gets Cloudflare's own error page instead of the API's JSON error, and the
  validation problems would have to be packed into an exception message.
- Turn `no-console` off for all of `src/server/`. Rejected: wider than needed.
- Return the problems in the 500 body. Rejected: it shows internal data problems to the public.
