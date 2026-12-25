import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeWhatsapp, whatsappChatUrl } from "./whatsapp.ts";

describe("normalizeWhatsapp", () => {
  it("keeps digits with optional plus and separators", () => {
    assert.equal(normalizeWhatsapp("  +971 50 123 4567  "), "971501234567");
    assert.equal(normalizeWhatsapp("https://wa.me/971509998877"), "971509998877");
  });

  it("rejects invalid numbers", () => {
    assert.equal(normalizeWhatsapp(""), null);
    assert.equal(normalizeWhatsapp("123"), null);
    assert.equal(normalizeWhatsapp("not-a-phone"), null);
  });
});

describe("whatsappChatUrl", () => {
  it("builds a wa.me link", () => {
    assert.equal(whatsappChatUrl("971501234567"), "https://wa.me/971501234567");
  });
});