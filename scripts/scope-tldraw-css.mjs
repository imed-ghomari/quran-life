import postcss from "postcss";

/**
 * Scope every selector in the bundled tldraw stylesheet under the given
 * wrapper class (e.g. ".quran-life-tldraw").
 *
 * The plugin pins tldraw 3.x, whose stylesheet uses global class names
 * (.tl-container, .tlui-toolbar, ...) that later tldraw versions (and other
 * plugins embedding tldraw) still use with different layouts. Loaded
 * unscoped from our release styles.css, those rules leak into every other
 * tldraw surface in the vault and can break e.g. the official tldraw
 * plugin's toolbar positioning. Scoping keeps the bundled editor fully
 * styled inside our own mindmap views without affecting anything else.
 *
 * @keyframes names and @font-face blocks are left alone: keyframe names in
 * the tldraw stylesheet are tl-prefixed and do not collide in practice.
 */
export function scopeTldrawCss(cssText, scope = ".quran-life-tldraw") {
  const root = postcss.parse(cssText);

  const scopeSelector = (selector) => {
    const s = selector.trim();
    if (!s) return s;
    if (s === scope || s.startsWith(`${scope} `) || s.startsWith(`${scope}.`) || s.startsWith(`${scope}:`) || s.startsWith(`${scope}[`)) {
      return s;
    }
    if (s === ":root" || s.startsWith(":root ") || s.startsWith(":root.")) {
      return scope + s.slice(":root".length);
    }
    const startsWithElement = (el) =>
      s === el ||
      s.startsWith(`${el} `) ||
      s.startsWith(`${el}.`) ||
      s.startsWith(`${el}:`) ||
      s.startsWith(`${el}[`) ||
      s.startsWith(`${el}>`) ||
      s.startsWith(`${el}+`) ||
      s.startsWith(`${el}~`);
    if (startsWithElement("html")) {
      return scope + s.slice("html".length);
    }
    if (startsWithElement("body")) {
      return scope + s.slice("body".length);
    }
    return `${scope} ${s}`;
  };

  root.walkRules((rule) => {
    // Skip the inner selectors of @keyframes (from/to/percentages).
    const parentName = rule.parent?.name;
    if (parentName && parentName.includes("keyframes")) return;
    rule.selector = rule.selectors.map(scopeSelector).join(", ");
  });

  return root.toString();
}
