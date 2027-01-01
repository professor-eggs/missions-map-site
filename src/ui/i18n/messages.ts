import type { CorrectionField } from "@/domain/correction.ts";
import type { DisplayedMission } from "@/domain/displayed-atlas.ts";
import type { ThemeChoice } from "@/ui/theme-choice.ts";

/** The kinds of mission the site shows. */
type DisplayedMissionType = DisplayedMission["type"];

/** What the summary line counts. */
interface SummaryCounts {
  readonly missions: number;
  readonly cities: number;
  readonly countries: number;
  readonly organizations: readonly string[];
}

/** A link listed under a reading page's section, such as a credited source or a licence. */
interface ReadingLink {
  readonly text: string;
  readonly href: string;
  /** True when the link is the licence of the site's data (marked rel="license"). */
  readonly licence: boolean;
}

/** One section of a reading page (About, or Sources and licence). */
interface ReadingSection {
  /** The section's anchor, so other pages can link to it (e.g. "corrections", "licence"). */
  readonly id: string;
  readonly heading: string;
  /** The heading is read by screen readers but not shown, where the text runs on as prose
      (the About page, 2026-12-04). */
  readonly headingHidden?: true;
  readonly paragraphs: readonly string[];
  /** Links listed after the paragraphs; most sections have none. */
  readonly links: readonly ReadingLink[];
}

/** The words of the corrections form. */
interface CorrectionFormMessages {
  /**
   * What the form is about when a city card opened it: "Map location: Jamaica in Ottawa", with
   * the mission's kind when the country has more than one there (empty otherwise).
   */
  readonly mapLocationTopic: (source: string, city: string, kind: string) => string;
  readonly messageLabel: string;
  readonly messageHint: string;
  /** The message's hint when the form is about one map location, named in the line above it. */
  readonly messageHintTopic: string;
  readonly evidenceLabel: string;
  readonly evidenceHint: string;
  readonly nameLabel: string;
  readonly spamCheck: string;
  readonly send: string;
  readonly sending: string;
  readonly sent: string;
  /** Under a field the Worker refused, saying how to fix it; given the field's longest length. */
  readonly fieldErrors: Readonly<Record<CorrectionField, (max: number) => string>>;
  /** The status when a field was refused; that field is marked. */
  readonly invalid: string;
  /** The status when Send is pressed before the spam check is done. */
  readonly unchecked: string;
  /** The status when the Worker did not accept the spam check. */
  readonly unverified: string;
  /** The status when the map location the form is about is no longer on the site. */
  readonly stale: string;
  /** The status when too many corrections were sent from here in a short time. */
  readonly tooMany: string;
  /** Shown when the spam check cannot load or fails, so the form cannot send. */
  readonly spamCheckUnavailable: string;
  readonly failed: string;
  /** The link to the GitHub issue form, for those who prefer it. */
  readonly githubLink: string;
}

/**
 * The text every message catalogue provides. The approved spec keeps all site text in
 * catalogues so French or Dutch can be added later without touching components. Wording
 * follows the spec: "diplomatic missions", never bare "missions"; "CARICOM countries".
 */
interface Messages {
  readonly siteTitle: string;
  readonly loading: string;
  readonly loadFailed: string;
  /** The map pane's status line while the world's outlines load. */
  readonly mapLoading: string;
  /** The map pane's status line when they fail; the table still works. */
  readonly mapFailed: string;
  /**
   * The line under the title, e.g. "182 diplomatic missions in 52 cities, held by 14 CARICOM
   * countries and the OECS". Organisations are named by their short names from the data.
   */
  readonly summary: (counts: SummaryCounts) => string;
  readonly tableCaption: string;
  readonly cityColumn: string;
  /** The pinned last column: how many sources (CARICOM countries and the OECS) have a diplomatic
      mission in each city. Its heading is read by screen readers only. */
  readonly totalColumn: string;
  /** The hint on hovering the Total column's heading, which has no visible label; the
      organisations among the sources are named as in the summary line. */
  readonly totalColumnHint: (organizations: readonly string[]) => string;
  /** The pinned bottom row: how many cities each source has a diplomatic mission in. Its
      heading shows this word (Xavier put it back, 2026-12-06); screen readers then hear
      totalRowCounts after it ("Total cities"). */
  readonly totalRow: string;
  /** Read after totalRow by screen readers only, so the row heading says what its counts
      count; the word "Total" itself shows. */
  readonly totalRowCounts: string;
  /** The hint on hovering the Total row's heading, which shows only "Total"; organisations
      are named as in totalColumnHint. */
  readonly totalRowHint: (organizations: readonly string[]) => string;
  /** The grand total in the pinned corner, named so it is not read as a count of cities. */
  readonly allMarks: (count: number) => string;
  readonly hasMission: (country: string) => string;
  readonly mapLabel: string;
  /** What a screen reader calls the map, in place of "application". */
  readonly mapRole: string;
  /** The name of the map's landmark. */
  readonly mapRegion: string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  readonly resetView: string;
  readonly resetViewLabel: string;
  readonly close: string;
  /** The phone card's minimise button, and what its drawer says to screen readers. */
  readonly minimiseCard: string;
  readonly restoreCard: string;
  readonly missionCount: (count: number) => string;
  /** What a region heading's number counts, read by screen readers in place of the bare number. */
  readonly regionCities: (count: number) => string;
  /** A diplomatic mission's kind, shown only when one country has two in a city. */
  readonly missionKind: (type: DisplayedMissionType) => string;
  readonly countryCities: (count: number) => string;
  readonly mapsHint: string;
  readonly opensInMaps: string;
  readonly newTab: string;
  readonly columnsLabel: (showingNames: boolean) => string;
  /** The map or globe switch: what shows now, and what a press switches to. */
  readonly viewLabel: (showingGlobe: boolean) => string;
  /** The resize handles' names: between the table and the map or globe (by which is beside
   * the table), and on the City column. */
  readonly splitLabel: (globe: boolean) => string;
  /** The phone bar between the map (or globe) and the table, which sets the map's height. */
  readonly mapHeightLabel: (globe: boolean) => string;
  readonly cityWidthLabel: string;
  /** A size for screen readers: "200 pixels", "50 percent". */
  readonly pixels: (count: number) => string;
  readonly percent: (count: number) => string;
  readonly themeNames: Readonly<Record<ThemeChoice, string>>;
  readonly themeLabel: (current: string, next: string) => string;
  /** The header's city search: its name, which contains the placeholder's words. */
  readonly searchLabel: string;
  readonly searchPlaceholder: string;
  /** Shown above near spellings when no city matches. */
  readonly searchNear: string;
  /** Read out after each change of query: how many cities, or that none match. */
  readonly searchStatus: (count: number, near: boolean) => string;
  /** The switch to About and back: on About it goes back to the map or globe, elsewhere to About. */
  readonly pageLabel: (onAbout: boolean, globe: boolean) => string;
  /** The globe that can take the map's place: its pane, canvas, states and controls. */
  readonly globeRegion: string;
  readonly globeRole: string;
  readonly globeLabel: string;
  readonly globeLoading: string;
  readonly globeFailed: string;
  /** Said when a shown organisation has no stored seat, so it has no line. */
  readonly globeNoSeat: (name: string) => string;
  /** The name of the button that turns the globe back to frame what is open. */
  readonly globeResetLabel: string;
  /** "Last updated: 1 December 2026", from the data's ISO date. */
  readonly lastUpdated: (isoDate: string) => string;
  readonly credit: string;
  /** The footer's link to the project sponsor's LinkedIn profile, as the sponsor is to be shown
      (Xavier, 2027-01-01). */
  readonly sponsor: string;
  /** The name of the footer's links, so they can be reached as a landmark on phones, where the
      footer sits inside the main content at the end of the table. */
  readonly footerLinks: string;
  /** The footer's link to About, beside the header's switch, for a new tab or a links list. */
  readonly aboutLink: string;
  readonly suggestCorrection: string;
  /** The chip on a city-card row whose mission has no checked Google place. */
  readonly suggestMapLocation: string;
  /** The card footer's lead-in when that row is hovered or focused. */
  readonly noMapLocation: string;
  readonly dataLicence: string;
  /** The footer's link to the project's repository on GitHub. */
  readonly sourceCode: string;
  readonly aboutTitle: string;
  /** About's decorative file tabs and the seal's ring, as a despatch (style C). */
  readonly aboutFileTab: string;
  readonly aboutFileNote: string;
  /** The project's name on the seal's ring, before the credit. */
  readonly sealName: string;
  /** About's date stamp, set as two lines so the date never breaks: label, then the date. */
  readonly stampLabel: string;
  readonly stampDate: (isoDate: string) => string;
  readonly aboutSections: readonly ReadingSection[];
  /** The page for the data's sources and licences, linked from the footer. */
  readonly creditsTitle: string;
  readonly creditsSections: readonly ReadingSection[];
  readonly notFoundTitle: string;
  readonly notFoundText: string;
  readonly notFoundHome: string;
  readonly correctionForm: CorrectionFormMessages;
  /** The corrections page's title, and the paragraph above its form. */
  readonly correctionsTitle: string;
  readonly correctionsIntro: string;
}

export type { ReadingSection, DisplayedMissionType, Messages };
