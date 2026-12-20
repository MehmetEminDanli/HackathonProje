import { useState } from "react";
import { fields, type Field, type Draft } from "@/lib/rfq";
import type { OrderRequirement } from "@/types/domain";

export interface Scan {
  draft: Draft;
  order: OrderRequirement;
}

const fieldHints: Record<Field, string> = {
  product: "Siparişin veya üretilecek parçanın kısa adı.",
  advance: "Müşteriden iş başında alınabilecek peşinat / avans bilgisi.",
  confidentiality: "Fiyat ve teknik bilgilerin paylaşım sınırı.",
  quantity: "Toplam üretilecek parça adedi (Örn: 1000).",
  unitPriceTry: "Müşteriye kesilecek 1 parça satış fiyatı, noktasız (Örn: 60000).",
  totalRevenueTry: "Toplam sipariş bedeli. Boş bırakırsanız miktar × birim fiyattan hesaplanır.",
  deliveryDays: "İşi kaç gün içinde teslim etmeniz gerekiyor (Örn: 60).",
  paymentAfterAcceptanceDays: "Mal teslim edilip onaylandıktan kaç gün sonra ödeme yatacak (Örn: 30).",
  penalty: "Her gecikme günü için kesilecek ceza yüzdesi (Örn: binde 1 için 0.1).",
  permission: "Müşteri işin bir kısmını başka atölyede (fason) yaptırmanıza izin veriyor mu?",
  toleranceSpec: "İstenen hassasiyet, tezgâh tipi veya kalite şartı.",
  revision: "Geçerli teknik çizim sürüm kodu (Örn: C).",
  sampleRule: "Seri üretim öncesi ilk parça numune onayı gerekip gerekmediği.",
  drawingReleaseRule: "Teknik çizimlerin hangi onayla ortak atölyeye verilebileceği.",
  hoursPerUnit: "Şartnamede yazmaz — 1 parçanın tezgâhınızda kaç saatte çıktığını yazın (Örn: 1).",
  materialCostTotalTry: "Şartnamede yazmaz — tüm sipariş için alacağınız toplam hammadde tutarını noktasız yazın (Örn: 30000000).",
};

const fieldPlaceholders: Partial<Record<Field, string>> = {
  quantity: "Örn: 1000",
  unitPriceTry: "Örn: 60000",
  totalRevenueTry: "Örn: 60000000",
  deliveryDays: "Örn: 60",
  paymentAfterAcceptanceDays: "Örn: 30",
  penalty: "Örn: 0.1",
  revision: "Örn: C",
  hoursPerUnit: "Örn: 1",
  materialCostTotalTry: "Örn: 30000000",
};

const internalFields = new Set<Field>(["hoursPerUnit", "materialCostTotalTry"]);

export function OrderEditor({ scan, save, cancel }: {
  scan: Scan; save: (order: OrderRequirement) => void; cancel: () => void;
}) {
  const [error, setError] = useState("");
  return (
    <form
      className="panel order-editor"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const value = (key: Field) => String(data.get(key) ?? "").trim();
        const number = (key: Field) => value(key) ? Number(value(key).replace(",", ".")) : NaN;
        const quantity = number("quantity");
        const unitPriceTry = number("unitPriceTry");
        const clauses = [...scan.order.extractedClauses];
        for (const key of ["advance", "product", "confidentiality"] as const) {
          if (value(key) && !clauses.some((c) => c.id === key)) {
            clauses.push({
              id: key, label: fields[key], value: value(key), sourceQuote: "",
              sourceRef: "Manuel giriş", severity: "critical", verifiedByHuman: false,
            });
          }
        }
        const order = {
          ...scan.order,
          channel: data.get("channel") === "public_tender" ? "public_tender" as const : "private_rfq" as const,
          product: value("product"), advance: value("advance"), confidentiality: value("confidentiality"),
          title: String(data.get("title")).trim(), custom: true, quantity, unitPriceTry,
          totalRevenueTry: value("totalRevenueTry") ? number("totalRevenueTry") : Math.round(quantity * unitPriceTry * 100) / 100,
          paymentAfterAcceptanceDays: number("paymentAfterAcceptanceDays"), deliveryDays: number("deliveryDays"),
          penaltyRatePerDay: number("penalty") / 100, materialCostTotalTry: number("materialCostTotalTry"),
          hoursPerUnit: number("hoursPerUnit"), toleranceSpec: value("toleranceSpec"), revision: value("revision").toUpperCase(),
          sampleRule: value("sampleRule"), drawingReleaseRule: value("drawingReleaseRule"),
          subcontractingAllowed: value("permission") === "yes" ? true : value("permission") === "no" ? false : null,
          technicalApprovals: [],
          extractedClauses: clauses.map((c) => ({
            ...c, verifiedByHuman: false, value: c.id === "permission"
              ? ({ yes: "İzinli", no: "Yasak" }[value("permission")] ?? "Belirsiz") : value(c.id as Field),
          })),
        };
        const amounts = [quantity, unitPriceTry, order.totalRevenueTry, order.hoursPerUnit, order.materialCostTotalTry, order.deliveryDays];
        if (amounts.some((n) => !Number.isFinite(n) || n <= 0 || n > 1e10) ||
          ![quantity, order.deliveryDays, order.paymentAfterAcceptanceDays].every(Number.isSafeInteger) ||
          !(order.paymentAfterAcceptanceDays >= 0 && order.paymentAfterAcceptanceDays <= 36500) ||
          !(order.penaltyRatePerDay >= 0 && order.penaltyRatePerDay <= 1) ||
          Math.abs(quantity * unitPriceTry - order.totalRevenueTry) > .005 ||
          order.hoursPerUnit > 10000 || order.hoursPerUnit < 0.0001 || order.quantity > 10000000 || order.deliveryDays > 36500 || !order.revision || !order.toleranceSpec || !order.sampleRule || !order.drawingReleaseRule) {
          setError("Pozitif miktar, fiyat ve maliyet girin. Toplam = miktar × fiyat olmalı. Gün ve adet tam sayı, ceza %0–100 aralığında olmalı.");
          return;
        }
        if (clauses.some((c) => !value(c.id as Field) && c.id !== "permission")) {
          setError("Kaynakta tespit edilen boş maddeleri doğrulayın veya belirsizliği yazın.");
          return;
        }
        save(order);
      }}
    >
      <div className="section-kicker">Belge inceleme</div>
      <h1>Sipariş bilgilerini kontrol edin</h1>
      <div className="grid gap-3 sm:grid-cols-2 my-3">
        <label className="grid gap-1 text-xs">
          Dosya türü
          <select name="channel" className="source-text" defaultValue={scan.order.channel}>
            <option value="private_rfq">Özel sektör ihalesi / sipariş</option>
            <option value="public_tender">Kamu ihalesi (4734)</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          İhale veya sipariş adı
          <input name="title" className="source-text" required pattern=".*\S.*" defaultValue={scan.order.title} />
        </label>
      </div>
      <p className="panel-footnote">
        {scan.order.analysisMode} · PDF&apos;ten okunan alanlar dolduruldu. En alttaki <strong>makine süresi</strong> ve <strong>hammadde maliyeti</strong> şartnamede yazmadığı için kendi işletme bilginizi girin (TL tutarlarını noktasız yazın).
      </p>
      <div className="review-layout">
        {scan.order.rawDocumentText && <aside><span className="section-kicker">Kaynak metin</span>
          <pre className="source-text" tabIndex={0}>{scan.order.rawDocumentText}</pre></aside>}
      <div className="grid gap-4 sm:grid-cols-2 my-4">
        {(Object.keys(fields) as Field[]).map((key) => {
          const isInternal = internalFields.has(key);
          const quote = scan.draft[key].quote;
          return (
            <label key={key} className="grid gap-1 content-start text-xs">
              <span>{fields[key]}</span>
              {key === "permission" ? (
                <select className="source-text" name={key} defaultValue={scan.draft[key].value}>
                  <option value="">Belirsiz</option>
                  <option value="yes">İzinli</option>
                  <option value="no">Yasak</option>
                </select>
              ) : (
                <input
                  className="source-text min-w-0 w-full"
                  name={key}
                  placeholder={fieldPlaceholders[key]}
                  required={!["totalRevenueTry", "product", "advance", "confidentiality"].includes(key)}
                  defaultValue={scan.draft[key].value}
                />
              )}
              <small className="break-words">{fieldHints[key]}</small>
              {!isInternal && quote && (
                <small className="break-words opacity-80">
                  {scan.draft[key].model ? "Meta AI · " : "Belgeden: "}“{quote}”
                </small>
              )}
            </label>
          );
        })}
      </div>
      </div>
      {error && <p role="alert" className="text-risk">{error}</p>}
      <div className="tool-row">
        <button className="primary-button">Kaydet ve firmaları karşılaştır</button>
        <button type="button" className="secondary-button" onClick={cancel}>Önceki dosyaya dön</button>
      </div>
    </form>
  );
}
