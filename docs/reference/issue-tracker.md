# Issue tracker

Issues and PRDs live in GitHub Issues for `clockblocker/texteater`. Use `bgh`
(`better-gh`) for GitHub issues, PRs, CI checks, and Wayfinder operations. Run
`bgh guide` or `bgh <subcommand> --help` for flags and examples.

Post a final result before closing work. File `better-gh` bugs or feature
requests as GitHub issues on `clockblocker/better-gh` (`bgh issue create -R
clockblocker/better-gh ...`).

## Triage labels

Use these five roles:

| Role | GitHub label |
| --- | --- |
| Needs maintainer triage | `needs-triage` |
| Waiting for information | `needs-info` |
| Ready for an agent | `ready-for-agent` |
| Requires human implementation | `ready-for-human` |
| Will not be implemented | `wontfix` |

## Wayfinder work

- A map is an issue labelled `wayfinder:map`.
- Its child issues use `wayfinder:research`, `wayfinder:prototype`,
  `wayfinder:grilling`, or `wayfinder:task`.
- Use native sub-issues and dependencies (`bgh issue link`, `bgh map chart`).
- The frontier is the map's open, unblocked, unassigned children in map order
  (`bgh map frontier <map-number>`).
- Claim work by assigning it to the current user (`bgh map claim <number>`).
- Resolve a child by posting the result, closing it, and adding a linked
  one-line decision to the map (`bgh map resolve <number>`).
