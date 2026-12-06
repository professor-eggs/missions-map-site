import { describe, expect, it } from "vitest";

import type { City } from "@/domain/city.ts";

import { cityZoom, countryZoom, maxZoom, screenOf, startTransform, worldZoom } from "./camera.ts";
import { placeCard, restingDotY } from "./card-placement.ts";
import { dotAt, mapDots } from "./map-dots.ts";

const SIZE = { height: 800, width: 1000 };
const MIDDLE = { left: 500, top: 400 };
const START = { lat: 16, lng: -70 };
const CLOSE = 6;
const ZOOM = { city: 1.8, cityMost: 3, country: 1.4, double: 2, most: 60 };
const KINGSTON = { lat: 17.99, lng: -76.79 };
const BRIDGETOWN = { lat: 13.1, lng: -59.61 };
const TOKYO = { lat: 35.69, lng: 139.69 };
const PLACING = { gap: 18, margin: 12 };
const PICK = { nudge: 5, reach: 14 };

/**
 * A test city.
 * @param id Its id.
 * @param where Its coordinates.
 * @returns The city.
 */
function testCity(id: string, where: Readonly<{ lat: number; lng: number }>): City {
  return {
    countryIso3: "JAM",
    countryName: "Jamaica",
    id,
    lat: where.lat,
    lng: where.lng,
    name: id,
    regionId: "caribbean",
  };
}

const CITIES = [
  { city: testCity("jm-kingston", KINGSTON), sourceIds: new Set(["BLZ", "JAM"]) },
  { city: testCity("bb-bridgetown", BRIDGETOWN), sourceIds: new Set(["JAM"]) },
  { city: testCity("jp-tokyo", TOKYO), sourceIds: new Set(["JAM"]) },
];

describe("camera", () => {
  it("opens with the Caribbean centred", () => {
    expect.hasAssertions();
    const [left, top] = screenOf(startTransform(SIZE), START.lng, START.lat);
    expect(left).toBeCloseTo(MIDDLE.left, CLOSE);
    expect(top).toBeCloseTo(MIDDLE.top, CLOSE);
  });

  it("zooms to a city between 1.8 and 3 times the opening zoom, keeping a closer choice", () => {
    expect.hasAssertions();
    const start = startTransform(SIZE).k;
    expect(cityZoom(SIZE, start)).toBeCloseTo(start * ZOOM.city, CLOSE);
    expect(cityZoom(SIZE, start * ZOOM.double)).toBeCloseTo(start * ZOOM.double, CLOSE);
    expect(cityZoom(SIZE, start * ZOOM.most)).toBeCloseTo(start * ZOOM.cityMost, CLOSE);
    expect(countryZoom(SIZE)).toBeCloseTo(start * ZOOM.country, CLOSE);
  });

  it("never zooms in past 60 times the whole world", () => {
    expect.hasAssertions();
    expect(maxZoom(SIZE) / worldZoom(SIZE)).toBeCloseTo(ZOOM.most, CLOSE);
  });
});

describe("card placement", () => {
  const card = { cardHeight: 200, cardWidth: 300, mapWidth: 1000 };

  it("hangs a card above its dot, centred on it", () => {
    expect.hasAssertions();
    expect(placeCard({ ...card, dotX: 500, dotY: 500 })).toStrictEqual({
      below: false,
      left: 350,
      originX: 150,
      top: 282,
    });
  });

  it("puts the card below a dot near the top, and keeps it inside the map sideways", () => {
    expect.hasAssertions();
    expect(placeCard({ ...card, dotX: 980, dotY: 40 })).toStrictEqual({
      below: true,
      left: 688,
      originX: 292,
      top: 58,
    });
  });

  it("rests the dot so the card above it and the dot fit in the map together", () => {
    expect.hasAssertions();
    const dotY = restingDotY(card.cardHeight, SIZE.height);
    expect(dotY - card.cardHeight - PLACING.gap).toBeGreaterThanOrEqual(PLACING.margin);
    expect(dotY).toBeLessThan(SIZE.height);
  });
});

describe("map dots", () => {
  const transform = startTransform(SIZE);

  it("leaves out cities off the screen and sizes dots by their diplomatic missions", () => {
    expect.hasAssertions();
    const dots = mapDots({ cities: CITIES, size: SIZE, transform });
    expect(dots.map((dot) => dot.cityId)).toStrictEqual(["jm-kingston", "bb-bridgetown"]);
    const [kingston, bridgetown] = dots.map((dot) => dot.radius);
    expect(kingston).toBeGreaterThan(Number(bridgetown));
  });

  it("dims cities without the open country's diplomatic mission and marks the open city", () => {
    expect.hasAssertions();
    const dots = mapDots({
      activeId: "jm-kingston",
      cities: CITIES,
      size: SIZE,
      sourceId: "BLZ",
      transform,
    });
    expect(dots.map((dot) => [dot.cityId, dot.dim, dot.active])).toStrictEqual([
      ["jm-kingston", false, true],
      ["bb-bridgetown", true, false],
    ]);
  });

  it("picks the nearest dot within reach of a click, and nothing farther", () => {
    expect.hasAssertions();
    const dots = mapDots({ cities: CITIES, size: SIZE, transform });
    const [left, top] = screenOf(transform, KINGSTON.lng, KINGSTON.lat);
    expect(dotAt(dots, [left + PICK.nudge, top], PICK.reach)).toBe("jm-kingston");
    expect(dotAt(dots, [0, 0], PICK.reach)).toBeUndefined();
  });
});
