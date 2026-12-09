/**
 * Pre-made Authored Guides entry point (ADR 0058). Exports only what host
 * packages consume (`authoredGuides`) for Node-side sync into Convex; isolate
 * Convex modules never import this subpath.
 */
export { authoredGuides } from "./guides/registry.js";
