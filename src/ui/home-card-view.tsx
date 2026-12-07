import type { JSX } from "@solidjs/web";
import { Match, Switch } from "solid-js";

import { CityCard } from "@/ui/city-card.tsx";
import { CountryCard } from "@/ui/country-card.tsx";
import type { HomeCard } from "@/ui/home-card.ts";

/** What the card shows and reports. */
interface HomeCardViewProps {
  readonly card: HomeCard;
  readonly onCity: (cityId: string) => void;
  readonly onClose: () => void;
}

/**
 * The open card's content, a city or a country view.
 * @param props The card and its handlers.
 * @returns The content, or nothing when no card is open.
 */
function HomeCardView(props: HomeCardViewProps): JSX.Element {
  return (
    <Switch>
      <Match when={props.card.kind === "city" && props.card}>
        {(card) => <CityCard city={card().city} entries={card().entries} onClose={props.onClose} />}
      </Match>
      <Match when={props.card.kind === "country" && props.card}>
        {(card) => (
          <CountryCard
            source={card().source}
            cities={card().cities}
            onCity={props.onCity}
            onClose={props.onClose}
          />
        )}
      </Match>
    </Switch>
  );
}

export { HomeCardView };
