import type { JSX } from "@solidjs/web";
import { X } from "lucide";
import { For } from "solid-js";

import type { City } from "@/domain/city.ts";
import { placeLabel } from "@/domain/place-label.ts";
import type { Source } from "@/domain/source.ts";
import { Flag } from "@/ui/flag.tsx";
import { useMessages } from "@/ui/i18n/messages-context.ts";
import { Icon } from "@/ui/icon.tsx";
import { ScrollList } from "@/ui/scroll-list.tsx";

/** What a country card shows. */
interface CountryCardProps {
  readonly source: Source;
  readonly cities: readonly City[];
  readonly onCity: (cityId: string) => void;
  readonly onClose: () => void;
}

/**
 * A country's card: every city where it has a diplomatic mission, in table order. Clicking a
 * city opens it and keeps the country's column marked. No back link or switch (dropped by
 * Xavier, 2026-12-01). The OECS's joint embassies appear here, never under a member state.
 * @param props The country, its cities and the handlers.
 * @returns The card's content.
 */
function CountryCard(props: CountryCardProps): JSX.Element {
  const messages = useMessages();
  return (
    <>
      <div class="card-head">
        <div>
          <h2 id="card-title" tabindex="-1" class="country-title">
            <Flag source={props.source} decorative />
            {props.source.name}
          </h2>
          <div class="card-sub">{messages.countryCities(props.cities.length)}</div>
        </div>
        <button
          type="button"
          class="card-close"
          aria-label={messages.close}
          onClick={() => {
            props.onClose();
          }}
        >
          <Icon drawing={X} />
        </button>
      </div>
      <ScrollList
        class="city-list"
        items={() => (
          <For each={props.cities}>
            {(city) => (
              <li>
                <button
                  type="button"
                  class="city-row"
                  onClick={() => {
                    props.onCity(city.id);
                  }}
                >
                  <span>{city.name}</span>
                  <small>{placeLabel(city)}</small>
                </button>
              </li>
            )}
          </For>
        )}
      />
    </>
  );
}

export { CountryCard };
