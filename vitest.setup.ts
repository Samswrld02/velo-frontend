import "@testing-library/jest-dom/vitest";

// jsdom kent scrollIntoView niet; de tijdlijn scrolt naar het gelinkte item.
// De CSS-tests draaien zonder DOM, daar bestaat Element niet.
if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView = () => {};
}
