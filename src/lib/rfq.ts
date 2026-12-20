export const fields = {
  product: "Ürün gereksinimleri", advance: "Avans koşulu", confidentiality: "Gizlilik",
  quantity: "Miktar (adet)", unitPriceTry: "Birim fiyat (TL)", totalRevenueTry: "Toplam (TL)",
  deliveryDays: "Teslim (gün)", paymentAfterAcceptanceDays: "Kabul sonrası vade (gün)",
  penalty: "Günlük ceza (%)", permission: "Dış üretim izni", toleranceSpec: "Teknik şart",
  revision: "Çizim revizyonu", sampleRule: "Numune koşulu", drawingReleaseRule: "Çizim paylaşımı",
  hoursPerUnit: "Parça başı makine süresi (saat/adet)", materialCostTotalTry: "Toplam hammadde maliyetiniz (TL)",
};
export type Field = keyof typeof fields;
export type Draft = Record<Field, { value: string; quote: string; model?: boolean }>;

export function extractFields(text: string) {
  const lines = text.split(/\n|(?<=[.!?])\s+/).map(line => line.trim()).filter(Boolean);
  const draft = Object.fromEntries(Object.keys(fields).map(key => [key, { value: "", quote: "" }])) as Draft;
  function capture(key: Field, pattern: RegExp, numeric = false) {
    const matches = lines.filter(line => pattern.test(line));
    if (matches.length !== 1) return;
    const quote = matches[0];
    const value = quote.match(pattern)![1].trim();
    draft[key] = { quote, value: numeric ? value.replaceAll(".", "").replace(",", ".") : value };
  }
  capture("quantity", /(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d+)\s*adet/iu, true);
  capture("unitPriceTry", /^birim fiyat\s*:\s*([\d.]+(?:,\d+)?)\s*(?:TL|₺)\.?$/iu, true);
  capture("totalRevenueTry", /^toplam(?: tutar)?\s*:\s*([\d.]+(?:,\d+)?)\s*(?:TL|₺)\.?$/iu, true);
  capture("deliveryDays", /^tesl[iİ]m[^\d]*(\d+)\s*(?:takvim )?g[üÜ]n/iu);
  capture("paymentAfterAcceptanceDays", /kabul[^\d]*(\d+)\s*g[üÜ]n/iu);
  capture("penalty", /(?:günlük ceza|gecikme cezası)\s*:\s*%([\d,]+)/iu, true);
  capture("revision", /rev(?:izyon)?\.?\s*:?\s*([A-Z0-9]+)\b/iu);
  capture("toleranceSpec", /^teknik şart\s*:\s*(.+)/iu);
  capture("sampleRule", /^(.*numune.*)$/iu);
  capture("drawingReleaseRule", /^(.*çizim.*)$/iu);
  const permissions = lines.filter(line => /fason|alt yüklenici|dış üretim|DIŞ ÜRETİM/iu.test(line));
  const quote = permissions.join("\n");
  const value = permissions.length !== 1 ? "" :
    /(?:yasak|kullanılamaz|[iİ]zin verilmez)\.?$/iu.test(quote) ? "no" :
    /^(?:fason|dış üretim)(?: [iİ]zn[iİ])?\s*:\s*(?:[iİ]zinli|serbest)\.?$/iu.test(quote) ? "yes" : "";
  draft.permission = { value, quote };
  capture("product", /^(?:ürün|konu)\s*:\s*(.+)/iu);
  capture("advance", /^(.*avans.*)$/iu);
  capture("confidentiality", /^(.*gizlilik.*)$/iu);
  return draft;
}

export const documentKeys = Object.keys(fields).filter(key =>
  !["hoursPerUnit", "materialCostTotalTry"].includes(key)) as Field[];

export function applyEvidence(text: string, draft: Draft, output: unknown) {
  if (!output || typeof output !== "object" || !("items" in output) || !Array.isArray(output.items)) return 0;
  let count = 0;
  const seen = new Set<Field>();
  for (const item of output.items) {
    const key: Field = item?.field;
    if (!documentKeys.includes(key) || typeof item.quote !== "string" ||
        !item.quote.trim() || !text.includes(item.quote) || typeof item.value !== "string") continue;
    const quote = item.quote;
    let value = item.value.trim();
    if (seen.has(key) || item.uncertain !== false) value = "";
    else if (["quantity","unitPriceTry","totalRevenueTry","deliveryDays","paymentAfterAcceptanceDays","penalty"].includes(key)) {
      const tokens = quote.match(/[0-9]+(?:[.,][0-9]+)*/g) ?? [];
      if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) ||
          !tokens.some((n: string) => Number(n.replaceAll(".", "").replace(",", ".")) === Number(value))) value = "";
    } else if (key === "permission") {
      // An explicit permission must also be supported by the local rules.
      if (value !== draft.permission.value) value = "";
    } else if (!quote.includes(value)) value = "";
    draft[key] = { value, quote, model: true };
    seen.add(key);
    count++;
  }
  return count;
}
