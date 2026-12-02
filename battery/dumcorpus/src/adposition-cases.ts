/**
 * Lightweight runtime entry for German ADP Case Table validation (system
 * ADR 0053). Kept separate from `dumcorpus/inventories` so `dumdict/planning`
 * validates German Valency Frames without loading authored closed-class
 * inventories or Syncretism tables into operational RSS.
 */
export { frameAdpositionCaseIssues } from "./de/check-adposition-cases.js";
