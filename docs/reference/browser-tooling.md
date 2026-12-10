# Browser tooling

Poke an app with local `browse`; write anything meant to be rerun as a
Playwright test.

## Poking with browse

A poke is interactive, step-by-step exploration of an app's UI by an agent or a
human: open a page, read its accessibility snapshot, click or hover, read
state. `browse` is Browserbase's CLI, installed globally with
`npm install -g browse` rather than as a repository dependency.

Run `browse` locally only. Don't open `--remote` sessions or run
`browse cloud`, `browse functions` or anything else that calls Browserbase,
and keep `BROWSERBASE_API_KEY` out of the environment.

Open every session with `--local`, and name the session on every command:

```sh
browse open <url> --local --session <name>
browse snapshot --session <name>
browse click @0-5 --session <name>
browse stop --session <name>
```

`--local` drives Chrome on this machine with no API key and no cost; add
`--headed` to watch it. When `BROWSERBASE_API_KEY` is set, `browse` defaults to
remote mode, a billed Browserbase cloud browser that cannot reach a dev server
on `127.0.0.1`. A command without `--session` targets the `default` session
rather than the one you opened. `browse skills show` covers the other commands;
skip its remote and cloud ones.

## Checks with Playwright

Write browser UI tests, regression checks and CI gates as Playwright tests.
Locators act on elements directly, so `locator.hover()` needs no coordinates;
assertions such as `expect(locator).toHaveCSS(...)` retry instead of
sleeping; and the runner keeps traces and can run in CI. When a poke finds
behaviour worth keeping, turn it into a Playwright test.

An app without a Playwright setup starts from
`app/web/playwright.config.ts`.

Playwright is the repository's only browser-automation library. Puppeteer
would duplicate it while driving only Chrome and offering no test runner.

## Motion Workbench (`bun run motion_workbench`)

Before shipping any UI animation, state transition, or enter/exit motion in
`app/web`, run the Motion Workbench instead of relying solely on discrete
happy-dom snapshots:

```sh
bun run motion_workbench list
bun run motion_workbench inspect folio-request --both-motion
bun run motion_workbench inspect all --theme light --dir rtl
bun run motion_workbench dev folio-request
bun run motion_workbench probe http://127.0.0.1:5173 --selector '[data-slot="text-reader"]' --click '[data-slot="folio-pill"]'
```

- **Zero-setup headless capture:** `inspect` spins up an ephemeral Vite server
  pointing at the DEV-only `/__motion/<scene>` stage (zero bytes in production
  builds, no Convex backend needed), samples 60fps `requestAnimationFrame`
  geometry/DOM/style/Web-Animations telemetry, and stitches a labeled keyframe
  filmstrip PNG (`read_file`-ready) plus a JSON report in
  `/tmp/tf-motion-workbench/`.
- **Automatic glitch detectors** (`app/web/tooling/motion-analyzer.ts`):
  `ghost-swap` (content or icon SVG mutating while fading out), `abrupt-pop`
  (visible element unmounting in one frame), `layout-shift` (anchor drift
  `> 0.5px`), `sibling-jitter` (stationary sibling jumping `> 2px` when another
  element resizes), `orphan-ghost` (invisible settled box leaving a horizontal
  hole beside a visible sibling), `non-composited-animation`, `flicker`, and
  `reduced-motion-sweep`.
- **Interactive browser scrubbing:** `dev [scene]` keeps `/__motion/<scene>`
  open with Play/Replay, slow-motion (`0.25×` / `0.5×` / `1×`), step jump,
  Dark/Light, LTR/RTL, and an optional Bounds overlay.
- **Adding a scene:** add a declarative scene file under
  `app/web/src/devtools/motion-workbench/scenes/` and register it in
  `app/web/src/devtools/motion-workbench/registry.ts`.

## Playtest CLI (`bun run playtest`)

To play-test word clicks, discontinuous hover-group previews, dealt Card stacks,
pronoun explanations, or drag-selection translations against a running local
`app/web` + Convex server:

```sh
bun run playtest scrolls
bun run playtest inspect <scrollId | title-substring>
bun run playtest click <scrollId | title-substring> --words "Türhüter,Eintritt"
bun run playtest click --text "Die Banken sind geöffnet." --sample 4 --max-live 4
bun run playtest strip <scrollId | title-substring>
```

- Runs Playwright Chromium (falling back to local Google Chrome when Playwright
  binaries are absent) with an isolated throwaway visitor ID that is cleaned up
  on exit (`--keep-visitor` retains it).
- Enforces a `--max-live` cap (default `8`) on cold/unattested clicks so a
  playtest never accidentally burns LLM tokens, and supports `--cold` to strip
  only the target Scroll before clicking.
- Waits deterministically on `NoteFrame`'s `data-reading-state` attribute,
  prints every dealt Card's content plus `bun run resolution_inspector request
  <id>` commands, and writes full JSON reports (and optional `--screenshots`)
  to `/tmp/tf-playtest/`.

## Component tests in `app/web`

`app/web` tests a component one of three ways, cheapest first:

- **Static markup**: `renderToStaticMarkup` from `react-dom/server`, when the
  test only asserts what one render shows for some props or data.
- **DOM renderer**: happy-dom with `@testing-library/react`, when the test
  clicks, awaits a state change or re-renders with new props, and fakes what
  sits behind the component (for example, a Convex client whose `mutation`
  the test answers). Name the file `*.dom.test.tsx` (or `*.dom.test.ts`) and
  make `import "./support/dom";` its first import;
  `tests/knowledge-settings-form.dom.test.tsx` is the example.
- **Playwright**: when the behaviour needs a real browser, such as layout,
  pointer gestures, motion, focus across the page or a running Convex backend.

A DOM test file gets happy-dom only through that import. Bun shares one
global object across the files of a run, so `bun run test` (the shared
`tooling/run-package-tests.ts`) runs the other files in a pass that ignores
`*.dom.test.*`, then the DOM files in a second process with `--isolate`.
Static-markup and Convex tests never see DOM globals. Root
`bun run test:tooling` fails a test file that imports `support/dom`, happy-dom
or `@testing-library/react` without the suffix. A global happy-dom preload
would replace `fetch`, `setTimeout`, `URL`, `Request` and `Response` for every
test, and libraries such as TanStack Query would take their browser branch
inside static renders.
