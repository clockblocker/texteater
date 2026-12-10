# compass

The pure single-pane workspace model, navigation planner, persistence codec, and
container-relative CSS geometry of Compass. `app/web`'s `src/workspace/compass/`
holds the React renderer and Motion; this battery holds what that renderer draws
from, with zero runtime or DOM dependencies.

- `compass`: pure single-pane `Ground + CoverStack + Deck` reducer, `planNavigation`,
  v2/legacy-v1 persistence codec (`encodeWorkspace` / `decodeWorkspace`), and
  container-relative CSS `Placement` math, generic over the application's `Subject`.

Terminology lives in [GLOSSARY.md](./GLOSSARY.md).
