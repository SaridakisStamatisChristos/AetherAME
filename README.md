# AetherAME

A local-first axiomatic mathematical reasoning and discovery engine, reconstructed from the historical Axiomatic Mathematical Engine concept.

## Initial implementation

Dependency-free JavaScript, Node.js 22+. Exact rational polynomial normalization, identity decisions and deterministic counterexamples over Q. No GPU, paid API or network service required.

```sh
npm test
npm run ame -- "(x+y)^2=x^2+2*x*y+y^2"
npm run ame -- "x^2=x"
```

Library: import `analyze`, `parse`, and `verify` from `src/kernel.js`. An identity is universally valid in the supported polynomial domain; a nonidentity may still have solutions. Unsupported syntax or out-of-domain operations raise an error. This is not yet a general CAS or theorem prover.

See [architecture and roadmap](docs/ARCHITECTURE.md), [continuation](docs/CONTINUATION.md) and [historical archive](archive/README.md).
