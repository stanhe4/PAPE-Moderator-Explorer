# Actual local validation — 2026-11-26

## Data integrity: PASS

Original archive -> prepared files: exact SHA-256 match for HTML and all CSV files. HTML dataset -> CSV: exact fields and original row order across all 424 records, including numeric formatting and NA. No full-row or framework/moderator/category-key duplicates. Twelve browser CSV exports -> original embedded tables: all 424 records match exactly.

| Analysis | Total | Baseline slope | Baseline final-set | CON slope | CON final-set | Literal NA cells | Significant displayed p |
|---|---:|---:|---:|---:|---:|---:|---:|
| Subgroup | 180 | 45 | 45 | 45 | 45 | 20 | 28 |
| Omnibus | 64 | 16 | 16 | 16 | 16 | 1 | 3 |
| Pairwise | 180 | 46 | 46 | 44 | 44 | 0 | 10 (Holm) |

Literal NA counts exclude text such as `[NA, NA]`; those strings are also preserved in the exact comparison. Significance counts only classify the supplied displayed p strings at p < .05; no statistical estimates were recalculated. The four overview cards match 180 / 64 / 180 / 10. The manuscript's original Tables S16–S27 were not supplied for independent source-table verification.

## Desktop browser: PASS

Actual local HTTP HTML response 200; browser renders the viewer. Test URL uses the project subpath `/PAPE-Moderator-Explorer/` and a loopback-only server. Built-in Chromium performed 400 assertions covering:

- All three analysis tabs and all four frames, every original displayed cell and row order (424 records).
- Every Moderator option, every available significance/NA/single-study filter, combined filters, case-insensitive search and empty state.
- Text, estimate/test-statistic and p-column sorting in both directions.
- SE, df, CI and PI headers, correct source/table mapping, significant-p styling and missing-value cell styling.
- Actual clipboard TSV compared exactly for all twelve tables.
- All twelve CSV exports were actually downloaded and independently parsed and compared to original strings/order.
- Console: no warning or error entries observed.
- Desktop observed width 1280px, document width 1280px: no document-level horizontal overflow.

The supplied HTML has no src/href resources, external libraries, local absolute resource paths, network fetch, tracking, or ChatGPT-only components. Executable inline JavaScript passes Node's parser without modification.

## Limitations: explicitly incomplete

- Standalone Playwright Chromium launch was blocked by macOS sandbox MachPort permissions. A reusable test script is included; it must be run in a supported environment before publication.
- Built-in browser viewport override returned without error but observed innerWidth remained 1280px. Therefore **390/375px mobile layout and interactions were not validated**, and no desktop image is presented as mobile evidence.
- Real mobile/touch devices, Firefox and Safari were not tested.
- Clipboard permission-denied fallback is present in source but was not separately induced in the built-in browser. Normal clipboard content was actually verified.
- Public HTTPS/HTTP 200/no-login checks, deployment build logs and deployed-to-original byte comparison are deliberately deferred until explicit publication authorization.
- No claim of a publicly deployed or completely compatibility-verified website is made.

Machine-readable details: `validation/integrity.json` and `validation/browser-local.json`. Desktop screenshot and downloaded CSV test artifacts are delivered locally, outside the publishable repository. Test artifacts are not uploaded to a preview service.
