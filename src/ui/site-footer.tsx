import type { JSX } from "@solidjs/web";

import { useMessages } from "@/ui/i18n/messages-context.ts";
import { ABOUT_ROUTE, CORRECTIONS_ROUTE, CREDITS_ROUTE } from "@/ui/route.ts";
import { SiteLink } from "@/ui/site-link.tsx";

const MANGOBYTE = "https://mangobyte.dev";
/** The project sponsor's LinkedIn profile (Xavier, 2027-01-01). The é is percent-encoded. */
const SPONSOR = "https://www.linkedin.com/in/ren%C3%A9e-lloyd-a8385144";
/** The project's repository on GitHub. */
const REPOSITORY = "https://github.com/professor-eggs/missions-map-site";

/**
 * The footer, one scroll below the tool (on phones, where the page does not scroll, it ends the
 * table instead; see HomeTablePane): when the data was last updated (from the data), the
 * credit, the project sponsor's LinkedIn profile, how to suggest a correction and the licence of
 * the mission data (site spec, section 6). The non-affiliation line was taken out on request (2026-12-03). The
 * sources and licences have their own page, linked quietly from here rather than from About
 * (Xavier, 2026-12-03). The plain About link gives About an address to open in a new tab or
 * find in a links list, beside the header's switch. The last link is the source code on GitHub
 * (launch, Xavier, 2026-12-04).
 * @param props The data's last-updated date, as an ISO date.
 * @returns The footer.
 */
function SiteFooter(props: Readonly<{ updatedOn: string }>): JSX.Element {
  const messages = useMessages();
  return (
    <footer class="site-footer">
      <p class="updated">{messages.lastUpdated(props.updatedOn)}</p>
      <nav aria-label={messages.footerLinks}>
        <ul class="footer-links">
          <li>
            <a href={MANGOBYTE}>{messages.credit}</a>
          </li>
          <li>
            <a href={SPONSOR}>{messages.sponsor}</a>
          </li>
          <li>
            <SiteLink to={ABOUT_ROUTE} text={messages.aboutLink} />
          </li>
          <li>
            <SiteLink to={CORRECTIONS_ROUTE} text={messages.suggestCorrection} />
          </li>
          <li>
            <SiteLink to={CREDITS_ROUTE} text={messages.dataLicence} />
          </li>
          <li>
            <a href={REPOSITORY}>{messages.sourceCode}</a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}

export { SiteFooter };
