import path from "node:path";
import * as sass from "sass";
import postcss, { type AtRule, type Declaration, type Root, type Rule } from "postcss";

export const SM = "(max-width: 767px)";
export const MD_DOWN = "(max-width: 1023px)";
export const LG_DOWN = "(max-width: 1279px)";
export const MD_ONLY = "(min-width: 768px) and (max-width: 1023px)";

export interface DeclInfo {
  selector: string;
  media: string | null;
  prop: string;
  value: string;
}

let cache: Root | null = null;

export function compiledCss(): Root {
  if (!cache) {
    const { css } = sass.compile(path.resolve(__dirname, "../globals.scss"));
    cache = postcss.parse(css);
  }
  return cache;
}

const norm = (s: string | null): string | null =>
  s === null ? null : s.replace(/\s+/g, " ").trim();

function mediaOf(rule: Rule): string | null {
  const parent = rule.parent;
  if (parent && parent.type === "atrule" && (parent as AtRule).name === "media") {
    return norm((parent as AtRule).params);
  }
  return null;
}

/** Alle declaraties (selector per komma gesplitst). */
export function allDecls(): DeclInfo[] {
  const out: DeclInfo[] = [];
  compiledCss().walkRules((rule) => {
    const media = mediaOf(rule);
    for (const selector of rule.selectors.map((s) => s.trim())) {
      rule.each((node) => {
        if (node.type !== "decl") return;
        const d = node as Declaration;
        out.push({ selector, media, prop: d.prop, value: d.value });
      });
    }
  });
  return out;
}

/** Declaraties voor exact deze selector. media = null → alleen top-level regels. Latere regels winnen. */
export function decls(selector: string, media: string | null = null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of allDecls()) {
    if (d.selector === selector && d.media === norm(media)) out[d.prop] = d.value;
  }
  return out;
}

export function mediaQueries(): string[] {
  const set = new Set<string>();
  compiledCss().walkAtRules("media", (a) => {
    set.add(norm(a.params)!);
  });
  return [...set];
}
