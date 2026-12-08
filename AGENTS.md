## Repository work

- Before writing or refactoring TypeScript, read
  `docs/reference/code-conventions.md`.
- Before driving a browser against an app or writing a UI test, read
  `docs/reference/browser-tooling.md`.
- Before building or changing a prototype or demo surface, read
  `app/playground/docs/adr/0001-show-only-the-prototype-in-a-demo-surface.md`.
- For GitHub issues, PRs, CI, PRDs, labels, or Wayfinder work, use `bgh`
  (`better-gh`) and read `docs/reference/issue-tracker.md`. File `better-gh`
  bugs or feature requests as issues on `clockblocker/better-gh`.
- Before exploring or changing domain language or decisions, read
  `docs/reference/domain-documentation.md`.
- Before creating, moving, retaining, or deleting developer documentation,
  read `docs/reference/developer-documentation.md`.

## TypeScript Inspection (`typeprobe`)

- Use `typeprobe api <pkg> [Symbol...] [--grep <re>]` instead of grepping
  `node_modules/**/*.d.ts`, and `typeprobe eval --cost --no-any` (or
  `--completions`) via stdin instead of scratch `.ts` files or raw `tsc`.
- Use `typeprobe audit <dir|file> --readable --no-any --cost` and
  `typeprobe diff HEAD --fail-on-regressions` to catch silent `any` leaks,
  hover walls, and instantiation budgets (keep `tsc --noEmit` for whole-repo
  error checking).
- Run `typeprobe guide` or `typeprobe guide --testing` for exact flags,
  Type-Craft stopping rules, and `typeprobe/testing` helper signatures. File
  `typeprobe` bugs or feature requests as issues on `clockblocker/typeprobe`.

`VISION.md` files are human-owned. Create, edit, move, rename, or delete one
only when the user explicitly names that file and operation.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
