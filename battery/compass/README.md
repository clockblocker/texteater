# compass

The pure Pane model and geometry of the Compass workspace. `app/web`'s
`src/workspace/compass/` holds the React renderer and Motion; this battery
holds what that renderer draws from.

- `compass`: the pure Pane model and its geometry, free of React. The reducer
  keeps a Pane with a Ground beneath its Covers, Decks, and the Held Card of a
  Lift, generic over the Subject an application presents.

Terminology lives in [GLOSSARY.md](./GLOSSARY.md).
