import "@testing-library/jest-dom/vitest";

// jsdom kent scrollIntoView niet; de tijdlijn scrolt naar het gelinkte item.
// De CSS-tests draaien zonder DOM, daar bestaat Element niet.
if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom kent ook geen layout voor tekstselecties; de Tiptap-editor (ProseMirror)
// vraagt die op om naar de cursor te scrollen.
if (typeof Range !== "undefined") {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}

// Na het kiezen van een mention roept Tiptap selection.collapseToEnd() aan. In een
// browser is er dan altijd een selectie, in jsdom soms niet en dan gooit hij een fout.
if (typeof Selection !== "undefined") {
  const collapseToEnd = Selection.prototype.collapseToEnd;
  Selection.prototype.collapseToEnd = function () {
    if (this.rangeCount > 0) collapseToEnd.call(this);
  };
}
