import { createRoot, createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { GlobeScene } from "@/domain/globe-scene-data.ts";

import { useGlobeLanding } from "./globe-landing.ts";

const KINGSTON = { lat: 17.97, lng: -76.79, name: "Kingston" };
const LONDON = { lat: 51.51, lng: -0.13, name: "London" };

/**
 * An open city's scene: one line arriving from Kingston.
 * @param id The city's id, so two scenes differ.
 * @returns The scene.
 */
function arriving(id: string): GlobeScene {
  return {
    detail: "",
    direction: "in",
    ends: [{ detail: "Jamaica", id: "JAM", kind: "state", name: "Jamaica", place: KINGSTON }],
    id,
    origin: LONDON,
    title: "London",
  };
}

describe("useGlobeLanding", () => {
  it("holds a new choice's card until its lines land, and never before the globe first lands", () => {
    expect.hasAssertions();
    const [scene, setScene] = createSignal(arriving("gb-london"));
    const { dispose, landing } = createRoot((stop) => ({
      dispose: stop,
      landing: useGlobeLanding(scene),
    }));
    const before = landing.drawing();
    landing.onLanded(landing.marks());
    flush();
    setScene(arriving("gb-london-2"));
    flush();
    const choosing = landing.drawing();
    landing.onLanded(landing.marks());
    flush();
    expect([before, choosing, landing.drawing()]).toStrictEqual([false, true, false]);
    dispose();
  });
});

describe("useGlobeLanding on a canvas that starts empty", () => {
  it("keeps an open card in sight when the canvas lands its empty start first", () => {
    expect.hasAssertions();
    const { dispose, landing } = createRoot((stop) => ({
      dispose: stop,
      landing: useGlobeLanding(() => arriving("gb-london")),
    }));
    landing.onLanded({ ...landing.marks() });
    flush();
    expect(landing.drawing()).toBe(false);
    dispose();
  });
});

describe("useGlobeLanding without frames", () => {
  it("never holds a card when the globe has not landed, even after a wait runs out", () => {
    expect.hasAssertions();
    vi.useFakeTimers();
    const [scene, setScene] = createSignal(arriving("gb-london"));
    const { dispose, landing } = createRoot((stop) => ({
      dispose: stop,
      landing: useGlobeLanding(scene),
    }));
    flush();
    vi.runAllTimers();
    setScene(arriving("gb-london-2"));
    flush();
    expect(landing.drawing()).toBe(false);
    dispose();
    vi.useRealTimers();
  });

  it("stops a card waiting when the lines never land", () => {
    expect.hasAssertions();
    vi.useFakeTimers();
    const [scene, setScene] = createSignal(arriving("gb-london"));
    const { dispose, landing } = createRoot((stop) => ({
      dispose: stop,
      landing: useGlobeLanding(scene),
    }));
    landing.onLanded(landing.marks());
    setScene(arriving("gb-london-2"));
    flush();
    const waited = landing.drawing();
    vi.runAllTimers();
    flush();
    expect([waited, landing.drawing()]).toStrictEqual([true, false]);
    dispose();
    vi.useRealTimers();
  });
});
