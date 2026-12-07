# 0013: Let the spreadsheet's checksum module use bitwise operators

- Status: approved by Xavier on 2026-12-04 (decision card in the project thread)
- Files: `.oxlintrc.json`
- Requested by: agent session building the spreadsheet download (launch item 1)

## The change

Add one override that turns `eslint/no-bitwise` off for `src/domain/xlsx/crc32.ts` only.

```diff
+    {
+      // CRC-32 is defined in terms of bit operations; only the zip checksum may use them.
+      "files": ["src/domain/xlsx/crc32.ts"],
+      "rules": { "eslint/no-bitwise": "off" }
+    }
```

## Why

The table download writes an Excel file, which is a zip archive. Every file in a zip carries a
CRC-32 checksum, and Excel refuses a file whose checksums are wrong. The browser has no built-in
CRC-32, so the site computes it. CRC-32 is defined with exclusive-or and bit shifts.

With `no-bitwise` on everywhere, the first version emulated exclusive-or with arithmetic: a
65,536-entry lookup table, per-byte loops and divisions instead of shifts, about 90 lines. The
adversarial reviewer failed it as a workaround of the rule (AGENTS.md: "If a rule seems wrong, do
not work around it"), and noted it costs about 40 ms at page load and is hard to check by eye.

## Before and after

|              | Before (current)                                             | After (proposed)                                                                                                                       |
| ------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| What it does | No file may use `&`, `^`, `>>>` and the other bit operators. | Only `src/domain/xlsx/crc32.ts` may; every other file still cannot.                                                                    |
| What we gain |                                                              | The textbook 15-line CRC-32 that any reader can match to the standard.                                                                 |
| What we lose | Nothing; but the checksum needs a long arithmetic emulation. | One small file can use bit operators, where a typo (`&` for `&&`) is possible. Its tests against the standard check values catch that. |

## Verdict

**Strictly better**: the rule still holds in every other file, so the typo it guards against
(`&` for `&&`, `|` for `||`) stays caught across the codebase. The one file that needs bit
operators is pure, short and tested against the published CRC-32 check values.

## Alternatives considered

- Keep the arithmetic emulation: rejected by review as a workaround, slower and harder to verify.
- Add a dependency for zip or xlsx writing (for example `fflate` or `exceljs`): a new dependency
  for about 15 lines of standard code, and the larger ones add hundreds of kilobytes.
- Take the CRC from the browser's gzip `CompressionStream` trailer: clever, async, and still a
  way around the rule rather than through it.
