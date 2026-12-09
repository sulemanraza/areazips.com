// PASS / FAIL printer shared by the e2e suites (via helpers.mjs) and
// scripts/smoke.mjs. No side effects (no browser launch). Not a suite.

let fails = 0;
/** Print one PASS / FAIL line (run-all.mjs counts them). */
export const check = (name, ok, info = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
export const failCount = () => fails;
