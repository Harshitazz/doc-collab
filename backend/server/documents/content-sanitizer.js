import sanitizeHtml from "sanitize-html";

export function sanitizeDocumentContent(content) {
  return sanitizeHtml(String(content || ""), {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "h1",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "a",
    ],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
  });
}

export function documentText(content) {
  return sanitizeDocumentContent(content)
    .replace(/<br\s*\/?>(\n)?/gi, "\n")
    .replace(/<\/p>|<\/h[1-3]>|<\/li>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
