import type { City } from "@/domain/city.ts";
import type { Source } from "@/domain/source.ts";
import type { HomeCard } from "@/ui/home-card.ts";
import type { HomeModel } from "@/ui/home-model.ts";
import type { MapShapes } from "@/ui/map/draw-map.ts";
import type { MapContent, MapTarget } from "@/ui/map/map-view.ts";

/**
 * Where the camera goes for an open city.
 * @param city The city.
 * @returns The target.
 */
function cityTarget(city: City): MapTarget {
  return { anchor: [city.lng, city.lat], key: `city:${city.id}`, zoom: "city" };
}

/**
 * Where the camera goes for an open country view: its capital. The OECS has no capital
 * stored, so its card docks and the camera stays.
 * @param source The country or the OECS.
 * @returns The target.
 */
function countryTarget(source: Source): MapTarget {
  const { capital } = source;
  return capital
    ? { anchor: [capital.lng, capital.lat], key: `country:${source.id}`, zoom: "country" }
    : { key: `country:${source.id}`, zoom: "country" };
}

/**
 * What the map shows for the open card: a city is ringed; a country view dims the cities
 * without its diplomatic mission and marks its capital.
 * @param model The page's lookups.
 * @param card The open card.
 * @param shapes The world's layers.
 * @returns The map's content.
 */
function homeMapContent(model: HomeModel, card: HomeCard, shapes: MapShapes): MapContent {
  const cities = model.dots;
  if (card.kind === "city") {
    return { activeId: card.city.id, cities, shapes, target: cityTarget(card.city) };
  }
  if (card.kind === "country") {
    const { capital, id } = card.source;
    const base = { cities, shapes, sourceId: id, target: countryTarget(card.source) };
    return capital ? { ...base, home: [capital.lng, capital.lat] } : base;
  }
  return { cities, shapes };
}

export { cityTarget, countryTarget, homeMapContent };
