import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { extractPdfText } from "../src/lib/pdf.server.ts";
import { extractFields } from "../src/lib/rfq.ts";

test("ornek-ihale-sartnamesi.pdf metni satır yapısını koruyarak okunur ve tüm alanlar çıkarılır", async () => {
  const bytes = new Uint8Array(await readFile("ornek-ihale-sartnamesi.pdf"));
  const { text, pageCount } = await extractPdfText(bytes);

  assert.equal(pageCount, 1);
  assert.ok(text.length > 300);

  const draft = extractFields(text);

  assert.equal(draft.quantity.value, "1000");
  assert.equal(draft.unitPriceTry.value, "60000");
  assert.equal(draft.totalRevenueTry.value, "60000000");
  assert.equal(draft.deliveryDays.value, "60");
  assert.equal(draft.paymentAfterAcceptanceDays.value, "30");
  assert.equal(draft.penalty.value, "0.1");
  assert.equal(draft.revision.value, "C");
  assert.equal(draft.permission.value, "yes");
  assert.ok(draft.product.value.includes("Hidrolik Manifold"));
  assert.ok(draft.toleranceSpec.value.includes("5-Eksen CNC"));
  assert.ok(draft.sampleRule.value.includes("numune"));
  assert.ok(draft.drawingReleaseRule.value.includes("çizim"));
  assert.ok(draft.advance.value.includes("%25 avans"));
  assert.ok(draft.confidentiality.value.includes("gizlilik"));
});
