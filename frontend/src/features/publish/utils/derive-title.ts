/** Same limit as the API. */
const MAX_TITLE_LENGTH = 200;

export interface DerivedTitle {
  title: string;
  from: "title" | "h1" | "address";
}

function collapse(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

/**
 * The title the API will give a page, worked out the same way: the text of
 * `<title>`, else of the first `<h1>`, else the address. A preview only; the
 * API decides. DOMParser builds an inert document: nothing in it runs or loads.
 */
export function deriveTitle(html: string, address: string): DerivedTitle {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const fromTitle = collapse(doc.querySelector("title")?.textContent);
  if (fromTitle) return { title: truncate(fromTitle), from: "title" };

  const heading = doc.querySelector("h1");
  heading?.querySelectorAll("style, script").forEach((element) => element.remove());
  const fromHeading = collapse(heading?.textContent);
  if (fromHeading) return { title: truncate(fromHeading), from: "h1" };

  return { title: address, from: "address" };
}

function truncate(title: string): string {
  const characters = Array.from(title);
  return characters.length <= MAX_TITLE_LENGTH
    ? title
    : characters.slice(0, MAX_TITLE_LENGTH).join("").trimEnd();
}
