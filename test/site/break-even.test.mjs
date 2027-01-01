import { test } from "node:test";
import assert from "node:assert/strict";
import { breakEven, inr } from "../../src/assets/break-even.js";

const bags = { price: 500, variable: 300, fixed: 200000, sales: 1500 };
test("the worked example in the break-even note", () => {
  const r = breakEven(bags);
  assert.equal(r.units, 1000); assert.equal(r.revenue, 500000); assert.equal(r.profit, 100000);
});
test("the note's what-if lines: rent up to 2,40,000, price up to 550", () => {
  assert.equal(breakEven({ ...bags, fixed: 240000 }).units, 1200);
  assert.equal(breakEven({ ...bags, price: 550 }).units, 800);
});
test("a part of a bag is rounded up, and no contribution means no break-even", () => {
  assert.equal(breakEven({ ...bags, price: 590 }).units, 690); // 2,00,000 ÷ 290 = 689.7
  assert.equal(breakEven({ ...bags, price: 300 }).units, Infinity);
  assert.equal(breakEven({ ...bags, price: 250 }).profit, -275000);
});
test("rupees are grouped the Indian way", () => { assert.equal(inr(200000), "₹2,00,000"); assert.equal(inr(-1500), "−₹1,500"); });
