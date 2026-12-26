/**
 * Puts a copy of the hidden `.pg-footer`, if there is one, into the bottom
 * margin of every page but the first, where the header names the person. So it
 * takes no room from the content and moves no page break. Its
 * `.pg-footer-number` gets the number of the page.
 */
export function addFooters(pages: HTMLElement): void {
  const footer = document.querySelector<HTMLElement>(".pg-footer");
  if (!footer) return;
  Array.from(pages.children).forEach((page, index, all) => {
    if (index === 0) return;
    const copy = footer.cloneNode(true) as HTMLElement;
    copy.hidden = false;
    const number = copy.querySelector(".pg-footer-number");
    if (number) number.textContent = `${index + 1} / ${all.length}`;
    page.append(copy);
  });
}
