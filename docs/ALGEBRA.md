# Campaign B — exact symbolic algebra

All arithmetic is rational BigInt, with ascending coefficient order and reduced rational strings. Zero polynomial is []. No floating-point root decisions.

B1: univariate polynomial Euclidean division/GCD and rational-root factorization. The returned unit times the linear factors (with multiplicities) times the residual reconstructs the input. Rational-root enumeration uses primitive integer coefficients, bounded at 100000 for constant/leading coefficient. A residual with no rational root is irreducible only when its degree is two or three; higher-degree residuals are explicitly unresolved. This is not general multivariate factorization.

B2: exact rectangular RREF with row transformation certificate, pivots, contradiction row or particular solution and nullspace basis. Matrix size is limited to 32 x 32. No numerical rank tolerance. The certificate records E such that E[A|b]=R.

B3: univariate rational expressions via the existing parser. Each division records that the divisor numerator is nonzero before cancellation. Inherited obligations survive nesting, cancellation and exponent zero. Identically zero divisors yield EMPTY_DOMAIN. A normalized quotient does not extend its original domain. Only the declared variable is allowed.

B4: exact real sign charts against zero for <, <=, >, >=, =, !=. Complete when every critical polynomial splits over Q into linear factors or has an irreducible quadratic residual with negative discriminant. Other roots return UNSUPPORTED_ROOTS; no approximation is passed off as exact. Output is a union of open intervals (null endpoint is infinity) and isolated/included points. Adjacent intervals need not be merged. Domain holes are always excluded.

B5: regression tests, CLI and public exports. Native structured-API test count: 266. Parser-integrated tests and full regression suite require CI. All methods are resource bounded; errors are explicit. Coefficient/degree limits can cause conservative failure. Independent proof checking of the new algebra certificates is a remaining obligation for Campaign C or an additional B qualification pass.
