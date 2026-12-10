import test from "node:test";
import assert from "node:assert/strict";
import { formatCents, formatMoney } from "./money.js";

test("prices show the CAD code", () => {
  assert.equal(formatMoney(45), "$45.00 CAD");
  assert.equal(formatCents(11000), "$110.00 CAD");
  assert.equal(formatCents(123456), "$1,234.56 CAD");
});
