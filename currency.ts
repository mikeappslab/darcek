const marker = "🪙";
const icon = `<span class="coinIcon">${marker}</span>`;

// Keep the textual coin marker for assistive technology while styling its appearance.
export function coinHTML(html: string) {
  return html.replaceAll(marker, icon);
}

// Dynamic HUD and notification text is inserted as text nodes, never interpreted as HTML.
export function setCoinText(element: HTMLElement, value: string) {
  if (
    element.textContent === value &&
    (!value.includes(marker) || element.querySelector(".coinIcon"))
  ) return;
  const parts = value.split(marker);
  const fragment = document.createDocumentFragment();
  parts.forEach((part, index) => {
    if (index) {
      const coin = document.createElement("span");
      coin.className = "coinIcon";
      coin.textContent = marker;
      fragment.append(coin);
    }
    fragment.append(part);
  });
  element.replaceChildren(fragment);
}
