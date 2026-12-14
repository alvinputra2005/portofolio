import { test } from "node:test";
import assert from "node:assert/strict";
import { newestFirstByDate as newestCredentialsFirst } from "../src/lib/date-order";
import manifest from "../src/data/local-credentials.json";

test("certifications and awards follow the actual event months, newest first", () => {
  assert.deepEqual(newestCredentialsFirst(manifest.credentials.filter(item => item.kind === "certificate")).map(item => item.id), ["local-harisenin-ui-ux", "local-dunia-coding-ui-ux"]);
  assert.deepEqual(newestCredentialsFirst(manifest.credentials.filter(item => item.kind === "award")).map(item => item.id), [
    "local-universitas-negeri-malang", "local-iiice-2026-gold", "local-garuda-hacks-7", "local-international-student-summit", "local-lintas-ormawa-lkti", "local-lintas-ormawa-lkti-2", "local-fesmaro-2025", "local-1000x-innovation", "local-geophoria-undiksha", "local-techpioneers-2024",
  ]);
});

test("ranges use their end month, ties remain stable, undated entries come last, and inputs stay intact", () => {
  const items = [
    { id: "unknown" }, { id: "older", year: "2024", dateRange: "November 2024" },
    { id: "range", dateRange: "November–Desember 2024" },
    { id: "same-date", dateRange: "December 2024" },
    { id: "cross-year", dateRange: "December 2024–January 2025" },
    { id: "iso", dateRange: "2025-02-01" },
  ];
  const original = structuredClone(items);
  assert.deepEqual(newestCredentialsFirst(items).map(item => item.id), ["iso", "cross-year", "range", "same-date", "older", "unknown"]);
  assert.deepEqual(items, original);
});
