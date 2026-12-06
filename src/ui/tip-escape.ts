/**
 * Lets Escape hide a name tip wherever focus is, as long as the tip shows because of the
 * pointer or keyboard focus (WCAG 1.4.13: dismissible without moving either). Used by the
 * table's column heads and the globe's turn-back button; each clears `tip-off` itself on blur
 * and mouse leave.
 * @param root Where the tips' owners are, as a getter.
 * @param owner The selector of an element whose tip shows on hover and focus.
 * @returns What stops listening.
 */
function watchTipEscape(root: () => Element | undefined, owner: string): () => void {
  function hide(key: string): void {
    if (key !== "Escape") {
      return;
    }
    for (const head of root()?.querySelectorAll(`${owner}:hover, ${owner}:focus-visible`) ?? []) {
      head.classList.add("tip-off");
    }
  }
  function dismiss(event: Readonly<{ key: string }>): void {
    hide(event.key);
  }
  document.addEventListener("keydown", dismiss);
  return (): void => {
    document.removeEventListener("keydown", dismiss);
  };
}

export { watchTipEscape };
