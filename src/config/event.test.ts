import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEventDate } from "./event.ts";

describe("formatEventDate", () => {
  it("formats the engagement date without shifting the weekday", () => {
    const date = formatEventDate("2027-01-31");
    assert.equal(date.weekday, "Sunday");
    assert.equal(date.short, "January 31, 2027");
    assert.equal(date.full, "Sunday, January 31, 2027");
  });
});