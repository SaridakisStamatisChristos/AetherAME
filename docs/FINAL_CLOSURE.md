# Remaining-gap continuation
Baseline ea82178b682e1617b59ed36c48f7ede905d34d79, PR #2. Preserve v1.0 and prior JSON interchange. Use Algorithm Foundry, Theorem Foundry, ACO and assurance evidence gates.

## Reasoning and persistence
- Ground term generation expands function applications from the problem signature, bounded to 24 terms. Iterative proof-depth portfolio with verified finite countermodels over domains of size 1–4, including functions and equality. A failed search is never a proof. Model verification evaluates the original sequent with exact finite interpretations. Limits remain.
- Optional Node-native SQLite graph store (Node >=22.13 for the unflagged built-in node:sqlite). No third-party runtime dependency. Rollback journal, synchronous=EXTRA, BEGIN IMMEDIATE, SHA-256 integrity, CAS and mathematical replay. OS-managed locks recover after process termination; no stale PID lock deletion. Existing JSON store preserved for compatibility, still has manual stale-lock recovery. SQLite relies on filesystem/OS durability guarantees; not proof against faulty disks or arbitrary power loss. Actual killed-writer regression included. CLI sqlite-claim, sqlite-graph, sqlite-import.

CI qualification pending. No merge or release authorization inferred.

## Discovery beyond polynomial identities
Seeded rational-expression generation includes division. Candidate grouping uses verified rational normal forms; certification proves equality on the intersection of real domains (not equality of domains), records square-free excluded-root polynomial, or supplies exact rational witness. Empty common domain is separate. Independent checker reconstructs cross-product via the separate polynomial kernel and verifies witness/domain. Circle-polynomial discovery uses s=sin(theta), c=cos(theta) and exact rational stereographic substitution, with continuity at the omitted point. Refutation at rational parameter is a real unit-circle witness. No unrestricted trigonometric identity decision or novelty claim. CLI rational-claim, rational-discover, circle-claim, circle-discover. CI pending.
