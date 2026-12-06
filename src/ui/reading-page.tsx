import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import type { ReadingSection } from "@/ui/i18n/messages.ts";
import { Seal } from "@/ui/seal.tsx";

/**
 * A reading page's sections. Each heading carries its anchor, so other pages can link to a
 * section such as "corrections".
 * @param props The sections.
 * @returns The sections.
 */
function ReadingSections(props: Readonly<{ sections: readonly ReadingSection[] }>): JSX.Element {
  return (
    <>
      <For each={props.sections}>
        {(section) => (
          <section>
            <h3
              id={section.id}
              tabindex="-1"
              class={{ "visually-hidden": section.headingHidden === true }}
            >
              {section.heading}
            </h3>
            <For each={section.paragraphs}>{(paragraph) => <p>{paragraph}</p>}</For>
            <Show when={section.links.length > 0}>
              <ul class="section-links">
                <For each={section.links}>
                  {(link) => (
                    <li>
                      <a href={link.href} {...(link.licence ? { rel: "license" } : {})}>
                        {link.text}
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </section>
        )}
      </For>
    </>
  );
}

/** What a reading page shows: its title, its sections and when the data was last updated. */
interface ReadingPageProps {
  readonly title: string;
  readonly sections: readonly ReadingSection[];
  /** The data's last-updated date, as an ISO date. */
  readonly updatedOn: string;
}

/**
 * A plain page of text in one reading column, such as the sources and licences page the footer
 * links to.
 * @param props The title, the sections and the last-updated date.
 * @returns The page.
 */
function ReadingPage(props: ReadingPageProps): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <main id="main" class="reading" tabindex="-1">
        <h2>{props.title}</h2>
        <p class="updated">{messages.lastUpdated(props.updatedOn)}</p>
        <ReadingSections sections={props.sections} />
      </main>
    </>
  );
}

/**
 * The About page, set as a despatch (style C, Xavier, 2026-12-03): a letterhead with the
 * site's seal, a coral margin rule with file tabs, and the data's last-updated date as a
 * rubber stamp. The tabs only decorate; the stamp is the page's date line.
 * @param props The data's last-updated date, as an ISO date.
 * @returns The page.
 */
function AboutPage(props: Readonly<{ updatedOn: string }>): JSX.Element {
  const messages = useMessages();
  return (
    <main id="main" class="reading" tabindex="-1">
      <article class="despatch">
        <div class="despatch-margin" aria-hidden="true">
          <span class="file-tab">{messages.aboutFileTab}</span>
          <span class="file-tab file-tab-lower">{messages.aboutFileNote}</span>
        </div>
        <header class="letterhead">
          <Seal lettering={`${messages.sealName} ✦ ${messages.credit} ✦`} />
          <div>
            <h2>{messages.aboutTitle}</h2>
            <p class="letterhead-meta">{messages.credit}</p>
          </div>
          <p class="date-stamp">
            <span>{messages.stampLabel}</span> <span>{messages.stampDate(props.updatedOn)}</span>
          </p>
        </header>
        <ReadingSections sections={messages.aboutSections} />
      </article>
    </main>
  );
}

/**
 * The sources and licences page, linked from the footer.
 * @param props The data's last-updated date, as an ISO date.
 * @returns The page.
 */
function CreditsPage(props: Readonly<{ updatedOn: string }>): JSX.Element {
  const messages = useMessages();
  return (
    <ReadingPage
      title={messages.creditsTitle}
      sections={messages.creditsSections}
      updatedOn={props.updatedOn}
    />
  );
}

export { AboutPage, CreditsPage };
