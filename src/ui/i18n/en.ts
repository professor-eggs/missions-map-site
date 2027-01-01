import type { DisplayedMissionType, Messages } from "./messages.ts";

/**
 * "1 city" or "7 cities".
 * @param count How many.
 * @param one The singular.
 * @param many The plural.
 * @returns The phrase.
 */
function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en")} ${count === 1 ? one : many}`;
}

/** How each kind of mission is named when a country has two in one city. */
const MISSION_KINDS: Readonly<Record<DisplayedMissionType, string>> = {
  embassy: "Embassy",
  high_commission: "High Commission",
  other: "Other diplomatic mission",
  permanent_mission: "Permanent Mission",
  unspecified: "Diplomatic mission",
};

/** Dates as "1 December 2026", read as calendar dates (no time zone shift). */
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** English, the launch language. */
const EN: Messages = {
  aboutFileNote: "For information",
  aboutFileTab: "About",
  aboutLink: "About",
  aboutSections: [
    {
      heading: "What this site shows",
      headingHidden: true,
      id: "what",
      links: [],
      paragraphs: [
        "A personal project putting a spotlight on where CARICOM countries are represented worldwide. The focus is on Embassies, High Commissions, & Permanent Missions to the UN. Joint OECS Missions are also featured. Consular posts are not represented in the data.",
      ],
    },
    {
      heading: "Suggest a correction",
      headingHidden: true,
      id: "corrections",
      links: [{ href: "/corrections", licence: false, text: "Suggest a correction" }],
      paragraphs: ["Use the corrections form to submit any suggested updates."],
    },
  ],
  aboutTitle: "About",
  allMarks: (count) => `${count.toLocaleString("en")} in all, one for each mark in the table`,
  cityColumn: "City",
  cityWidthLabel: "Width of the City column",
  close: "Close",
  columnsLabel: (showingNames) =>
    showingNames
      ? "Columns show country names. Switch to flags"
      : "Columns show flags. Switch to country names",
  correctionForm: {
    evidenceHint: "A link to an official page that shows it, such as a foreign ministry website.",
    evidenceLabel: "Source (optional)",
    failed: "It could not be sent. Please try again later, or open a correction on GitHub.",
    fieldErrors: {
      evidence: () => "Please give a web address starting with https://, or leave this blank.",
      message: (max) =>
        `Please say what should change, in no more than ${max.toLocaleString("en")} characters.`,
      name: (max) =>
        `Please give a name of no more than ${max.toLocaleString("en")} characters, on one line and without < or >, or leave this blank.`,
    },
    githubLink: "Or open a correction on GitHub",
    invalid: "Please correct the field marked above, then send again.",
    mapLocationTopic: (source, city, kind) =>
      kind === ""
        ? `Map location: ${source} in ${city}`
        : `Map location: ${source} · ${kind} in ${city}`,
    messageHint: "Name the country and the city, and say what is wrong or missing.",
    messageHintTopic:
      "Say what is wrong with this map location, and where the diplomatic mission is.",
    messageLabel: "What should change?",
    nameLabel: "Your name (optional)",
    send: "Send",
    sending: "Sending…",
    sent: "Thank you. Your correction has been sent. To send another, use the form again.",
    spamCheck: "Spam check",
    spamCheckUnavailable:
      "The spam check is not working right now, so this form cannot send. Please try again later, or open a correction on GitHub.",
    stale:
      "This map location is no longer on the map, so it could not be sent. The map may have just been updated: please try again in a few minutes, or open a correction on GitHub.",
    tooMany:
      "Too many corrections were sent from here in the last minute. Please wait a minute, then send again.",
    unchecked: "Please complete the spam check, then send.",
    unverified: "The spam check did not pass. Please complete it again, then send.",
  },
  correctionsIntro:
    "Tell us about a diplomatic mission that has moved, opened or closed, or a map location that is wrong.",
  correctionsTitle: "Suggest a correction",
  countryCities: (count) => `Diplomatic missions in ${plural(count, "city", "cities")}`,
  credit: "A MangoByte project",
  creditsSections: [
    {
      heading: "Licence of the mission data",
      id: "licence",
      links: [
        {
          href: "https://creativecommons.org/licenses/by/4.0/",
          licence: true,
          text: "CC BY 4.0 licence",
        },
      ],
      paragraphs: ["The list of diplomatic missions is published under CC BY 4.0."],
    },
    {
      heading: "Other sources",
      id: "sources",
      links: [
        {
          href: "https://opendatacommons.org/licenses/odbl/1-0/",
          licence: false,
          text: "ODbL 1.0 licence",
        },
        { href: "https://github.com/mledoze/countries", licence: false, text: "mledoze/countries" },
        { href: "https://www.naturalearthdata.com/", licence: false, text: "Natural Earth" },
        { href: "https://commons.wikimedia.org/", licence: false, text: "Wikimedia Commons" },
      ],
      paragraphs: [
        "Country names are based on the mledoze/countries dataset, with edits. They are under the Open Database License (ODbL 1.0) and keep that licence.",
        "Capital coordinates are based on Natural Earth, with manual corrections, and the map's outlines come from Natural Earth. Natural Earth is in the public domain.",
        "Flags are the Wikimedia Commons files, unaltered and in the public domain.",
      ],
    },
  ],
  creditsTitle: "Sources and licence",
  dataLicence: "Mission data licence: CC BY 4.0",
  footerLinks: "Site links",
  globeFailed: "The globe could not be loaded. The table lists the same diplomatic missions.",
  globeLabel:
    "Globe of the cities in the table, with lines for the country or city chosen. Arrow keys turn it, plus and minus zoom. The table is the accessible alternative.",
  globeLoading: "Loading the globe…",
  globeNoSeat: (name) => `No seat is stored for the ${name}, so it has no line on the globe.`,
  globeRegion: "Globe",
  globeResetLabel: "Turn the globe back to what is open",
  globeRole: "globe",
  hasMission: (country) => `${country} has a diplomatic mission here`,
  lastUpdated: (isoDate) => `Last updated: ${DATE.format(new Date(`${isoDate}T00:00:00Z`))}`,
  loadFailed: "The data could not be loaded. Please try again later.",
  loading: "Loading the diplomatic missions…",
  mapFailed: "The map could not be loaded. The table lists every city.",
  mapHeightLabel: (globe) => `Height of the ${globe ? "globe" : "map"} above the table`,
  mapLabel:
    "Map of the cities in the table. Arrow keys pan, plus and minus zoom. The table is the accessible alternative.",
  mapLoading: "Loading the map…",
  mapRegion: "Map",
  mapRole: "map",
  mapsHint: "Choose a country to open its diplomatic mission in Google Maps.",
  minimiseCard: "Minimise the card",
  missionCount: (count) => plural(count, "diplomatic mission", "diplomatic missions"),
  missionKind: (type) => MISSION_KINDS[type],
  newTab: "(opens Google Maps in a new tab)",
  noMapLocation: "No checked map location yet for:",
  notFoundHome: "Go to the home page",
  notFoundText: "There is no page at this address.",
  notFoundTitle: "Page not found",
  opensInMaps: "Opens in Google Maps:",
  pageLabel: (onAbout, globe) =>
    onAbout ? `Back to the ${globe ? "globe" : "map"}` : "Open About",
  percent: (count) => `${String(count)} percent`,
  pixels: (count) => `${String(count)} pixels`,
  regionCities: (count) => plural(count, "city", "cities"),
  resetView: "Caribbean",
  resetViewLabel: "Show the whole Caribbean again",
  restoreCard: "Show the card again",
  sealName: "Missions Map",
  searchLabel: "Find a host city or country",
  searchNear: "No city matches. Did you mean:",
  searchPlaceholder: "Host",
  searchStatus: (count, near) => {
    if (count === 0) {
      return "No city matches";
    }
    return near
      ? `No city matches. ${plural(count, "similar name", "similar names")}`
      : plural(count, "city found", "cities found");
  },
  siteTitle: "CARICOM diplomatic missions",
  sourceCode: "Source code on GitHub",
  splitLabel: (globe) => `Width of the table beside the ${globe ? "globe" : "map"}`,
  sponsor: "Renee L.",
  stampDate: (isoDate) => DATE.format(new Date(`${isoDate}T00:00:00Z`)),
  stampLabel: "Last updated",
  suggestCorrection: "Suggest a correction",
  suggestMapLocation: "Suggest a map location",
  summary: ({ cities, countries, missions, organizations }) =>
    `${plural(missions, "diplomatic mission", "diplomatic missions")} in ${plural(cities, "city", "cities")}, held by ${plural(countries, "CARICOM country", "CARICOM countries")}${organizations.map((name) => ` and the ${name}`).join("")}`,
  tableCaption: "Which CARICOM countries have a diplomatic mission in which city",
  themeLabel: (current, next) => `Colour theme: ${current}. Switch to ${next}`,
  themeNames: { dark: "Dark", light: "Light" },
  totalColumn: "Total",
  totalColumnHint: (organizations) =>
    `Total: how many ${new Intl.ListFormat("en", { type: "conjunction" }).format(["CARICOM countries", ...organizations.map((name) => `the ${name}`)])} have a diplomatic mission in each city`,
  totalRow: "Total",
  totalRowCounts: "cities",
  totalRowHint: (organizations) =>
    `Total: in how many cities each ${new Intl.ListFormat("en", { type: "disjunction" }).format(["CARICOM country", ...organizations.map((name) => `the ${name}`)])} has a diplomatic mission`,
  viewLabel: (showingGlobe) =>
    showingGlobe ? "Showing the globe. Switch to the map" : "Showing the map. Switch to the globe",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
};

export { EN };
