import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import { runPublicExport } from "./public-data-command.ts";
import { expectedPublicFiles } from "./public-data/redact.ts";

const MISSION = {
  city_id: "jm-kingston",
  evidence: [{ checked_at: "2026-11-30", kind: "host_list", url: "https://example.gov/list" }],
  notes: "Private",
};

/**
 * Writes a JSON file, creating its folder.
 * @param file The path.
 * @param value The contents.
 */
async function put(file: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value));
}

/**
 * A data checkout and a site checkout in a fresh temporary folder.
 * @returns Their roots.
 */
async function checkouts(): Promise<{ readonly source: string; readonly target: string }> {
  const root = await mkdtemp(path.join(tmpdir(), "public-export-"));
  const source = path.join(root, "data-repo");
  const target = path.join(root, "site-repo");
  await put(path.join(source, "data", "missions", "JAM.json"), {
    missions: [MISSION],
    source_id: "JAM",
  });
  await Promise.all(
    expectedPublicFiles([]).map(async (name) => {
      await put(
        path.join(source, "data", name),
        name === "countries.json" ? { countries: [] } : [],
      );
    }),
  );
  await put(path.join(target, "data", "missions", "OLD.json"), { missions: [], source_id: "OLD" });
  return { source, target };
}

describe("the public data export", () => {
  it("writes the redacted copy and deletes files the data repository no longer has", async () => {
    expect.hasAssertions();
    vi.spyOn(console, "log").mockReturnValue();
    const { source, target } = await checkouts();
    await expect(runPublicExport(source, target)).resolves.toBe(0);
    const written = await readFile(path.join(target, "data", "missions", "JAM.json"), "utf8");
    expect(written).not.toContain("Private");
    await expect(readFile(path.join(target, "data", "missions", "OLD.json"))).rejects.toThrow(
      /ENOENT/u,
    );
  });

  it("changes nothing when a file cannot be published", async () => {
    expect.hasAssertions();
    const { source, target } = await checkouts();
    await put(path.join(source, "data", "review.json"), []);
    const complaint = vi.spyOn(console, "error").mockReturnValue();
    await expect(runPublicExport(source, target)).resolves.toBe(1);
    expect(complaint).toHaveBeenCalledWith(expect.stringMatching(/not a known public file/u));
    const old = await readFile(path.join(target, "data", "missions", "OLD.json"), "utf8");
    expect(old).toContain("OLD");
  });

  it("keeps a JSON file of this repository that the export does not publish", async () => {
    expect.hasAssertions();
    vi.spyOn(console, "log").mockReturnValue();
    const { source, target } = await checkouts();
    await put(path.join(target, "data", "flags", "manifest.json"), {});
    await expect(runPublicExport(source, target)).resolves.toBe(0);
    await expect(
      readFile(path.join(target, "data", "flags", "manifest.json"), "utf8"),
    ).resolves.toBe("{}");
  });

  it("names a data file that is not valid JSON", async () => {
    expect.hasAssertions();
    const complaint = vi.spyOn(console, "error").mockReturnValue();
    const { source, target } = await checkouts();
    await writeFile(path.join(source, "data", "regions.json"), "[{]");
    await expect(runPublicExport(source, target)).resolves.toBe(1);
    expect(complaint).toHaveBeenCalledWith(
      expect.stringMatching(/data\/regions\.json is not valid JSON/u),
    );
  });

  it("refuses a folder that is not a data checkout", async () => {
    expect.hasAssertions();
    vi.spyOn(console, "error").mockReturnValue();
    const { target } = await checkouts();
    await expect(runPublicExport(target, target)).resolves.toBe(1);
  });
});

describe("the public data export's safeguards", () => {
  it("refuses a partial data checkout and deletes nothing", async () => {
    expect.hasAssertions();
    const complaint = vi.spyOn(console, "error").mockReturnValue();
    const { source, target } = await checkouts();
    await put(path.join(target, "data", "organizations.json"), []);
    await rm(path.join(source, "data", "organizations.json"));
    await expect(runPublicExport(source, target)).resolves.toBe(1);
    expect(complaint).toHaveBeenCalledWith(expect.stringMatching(/missing: organizations\.json/u));
    await expect(readFile(path.join(target, "data", "organizations.json"), "utf8")).resolves.toBe(
      "[]",
    );
  });

  it("refuses a checkout missing a source state's missions file", async () => {
    expect.hasAssertions();
    const complaint = vi.spyOn(console, "error").mockReturnValue();
    const { source, target } = await checkouts();
    await put(path.join(source, "data", "source-states.json"), [{ id: "HTI" }]);
    await put(path.join(target, "data", "missions", "HTI.json"), { missions: [] });
    await expect(runPublicExport(source, target)).resolves.toBe(1);
    expect(complaint).toHaveBeenCalledWith(expect.stringMatching(/missing: missions\/HTI\.json/u));
    await expect(
      readFile(path.join(target, "data", "missions", "HTI.json"), "utf8"),
    ).resolves.toContain("missions");
  });

  it("writes files in this repository's format, whatever folder it writes to", async () => {
    expect.hasAssertions();
    vi.spyOn(console, "log").mockReturnValue();
    const { source, target } = await checkouts();
    const region = { id: "caribbean", name: "A region name long enough to pass eighty columns" };
    await put(path.join(source, "data", "regions.json"), [region]);
    await expect(runPublicExport(source, target)).resolves.toBe(0);
    const written = await readFile(path.join(target, "data", "regions.json"), "utf8");
    // This entry fits a line of 100 characters (this repository's width) but not of 80.
    expect(written).toBe(`[{ "id": "caribbean", "name": "${region.name}" }]\n`);
  });
});
