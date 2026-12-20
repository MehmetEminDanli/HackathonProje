"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, FileText, Printer, Save, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { impactNote } from "./DecisionTools";
import { decisionLabels, formatMoney, formatNumber } from "./decisionPresentation";
import type {
  DecisionReport,
  OrderRequirement,
  StressScenarioInput,
  WorkshopPartner,
} from "@/types/domain";

interface HandoverSummaryModalProps {
  onSave: (title: string, text: string) => void;
  open: boolean;
  onClose: () => void;
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  input: StressScenarioInput;
  report: DecisionReport;
}

export function HandoverSummaryModal({
  onSave,
  open,
  onClose,
  order,
  lead,
  partner,
  input,
  report,
}: HandoverSummaryModalProps) {
  const [copyStatus, setCopyStatus] = useState("");
  const partnerName = partner ? partner.alias.split(" — ")[0] : "Tekil Üretim";
  const leadName = lead.alias.split(" — ")[0];
  const defaultTitle = `${partnerName} · ${order.title.slice(0, 38)} Onayı`;
  const [approvalName, setApprovalName] = useState(defaultTitle);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyRevision = useRef(0);

  useEffect(() => {
    setApprovalName(`${partner ? partner.alias.split(" — ")[0] : "Tekil Üretim"} · ${order.title.slice(0, 38)} Onayı`);
  }, [order.id, order.title, partner]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const partnerUnits =
    report.plan === report.sharedPlan && partner
      ? Math.min(order.quantity, input.subcontractorUnits)
      : 0;
  const leadUnits = order.quantity - partnerUnits;
  const openClauses = order.extractedClauses.filter((c) => !c.verifiedByHuman);
  const cleanTitle = approvalName.trim() || defaultTitle;
  const todayStr = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const verdictLabel =
    report.status === "ACCEPT" && !report.operationallyReady
      ? "Ekonomik olarak uygun (Teyit bekliyor)"
      : decisionLabels[report.status];

  const plainTextExport = `${cleanTitle.toUpperCase()}
OrtakHat · Ortak Üretim ve Nakit Karar Tutanağı (Bağlayıcı olmayan özet taslak)
${order.custom ? "" : "DEMO · Sentetik sipariş\n"}Tarih: ${todayStr} · Dosya Kodu: ${order.code}

Karar Durumu: ${verdictLabel} — ${report.headline}
Sipariş: ${order.title} (${formatNumber(order.quantity)} adet, ${formatMoney(order.totalRevenueTry)}, teslim ${order.deliveryDays} gün, vade kabul +${order.paymentAfterAcceptanceDays} gün)

1. Üretim ve İş Bölümü
- Ana Üretici: ${leadName} (${formatNumber(leadUnits)} adet)
- Üretim Ortağı: ${partnerUnits && partner ? `${partnerName} (${formatNumber(partnerUnits)} adet)` : "Seçilmedi (Tekil üretim)"}

2. Teknik Şart ve Kalite Kapısı
- Teknik Standart: ${order.toleranceSpec} (Rev. ${order.revision ?? "belirtilmedi"})
- Numune Durumu: ${partnerUnits && partner ? (partner.sampleApproved ? `Onaylı (${partner.sampleNote})` : "Onaysız — seri üretime geçilemez") : "Ana üretici kapsamında"}

3. Finansal Özet ve Nakit Koşulları
- Doğrudan Üretim & Malzeme Gideri: ${formatMoney(report.plan.totalDirectCostTry)}
- Seçilen Başlangıç Avansı: %${formatNumber(input.advancePercent)} (${formatMoney(report.plan.advanceAmountTry)})
- Asgari Gereken Avans (Limit: ${formatMoney(lead.cashLimitTry)}): %${formatNumber(report.plan.minimumRequiredAdvancePercent)} (${formatMoney(report.plan.minimumRequiredAdvanceTry)})
- En Yüksek Nakit İhtiyacı: ${formatMoney(report.plan.peakCashNeedWithAdvanceTry)}
- Finansman / Faiz Maliyeti (%${input.annualInterestRatePercent}): ${formatMoney(report.plan.financingCostTry)}
- Finansman Sonrası Net Kazanç: ${formatMoney(report.plan.netContributionAfterFinanceAndShockTry)}

4. Kontrol Durumu
- ${openClauses.length === 0 ? "Tüm kritik şartname maddeleri kullanıcı tarafından onaylandı." : `Onay bekleyen ${openClauses.length} madde: ${openClauses.map((c) => c.label).join(", ")}`}
- Not: ${impactNote(order, partner, report)}
- Uyarı: Bu belge noter onaylı sözleşme veya banka finansman taahhüdü yerine geçmez.`;

  function closeDialog() {
    copyRevision.current++;
    setCopyStatus("");
    onClose();
  }

  async function handleCopy() {
    const revision = ++copyRevision.current;
    try {
      await navigator.clipboard.writeText(plainTextExport);
      if (revision === copyRevision.current) setCopyStatus("Tutanak panoya kopyalandı.");
    } catch {
      if (revision === copyRevision.current) setCopyStatus("Kopyalama başarısız oldu.");
    }
  }

  function handleSave() {
    onSave(cleanTitle, plainTextExport);
    setCopyStatus(`"${cleanTitle}" adıyla karar geçmişine kaydedildi.`);
  }

  return (
    <dialog
      ref={dialogRef}
      className="summary-dialog"
      aria-labelledby="summary-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
    >
      <div className="panel-heading">
        <div>
          <h2 id="summary-title"><FileText size={18} /> Ortak Üretim Karar Tutanağı</h2>
          <p>Onay kaydına isim verin, inceleyin ve kaydedip yazdırın.</p>
        </div>
        <button type="button" aria-label="Tutanağı kapat" className="icon-button" onClick={closeDialog}>
          <X size={18} />
        </button>
      </div>

      {/* Onay / Kayıt İsmi Alanı */}
      <div className="approval-name-box">
        <label htmlFor="approval-name-input">Onay / Tutanak Adı</label>
        <input
          id="approval-name-input"
          type="text"
          value={approvalName}
          onChange={(e) => setApprovalName(e.target.value)}
          placeholder="Örn: Bursa Nilüfer ile Rev. C İhale Onayı"
        />
      </div>

      {/* Temiz, Düz Metin Kurumsal Belge Görünümü (Pre / Kod Fontu Yok!) */}
      <article className="tutanak-sheet">
          {!order.custom && <p className="section-kicker">Demo · Sentetik sipariş</p>}
        <header className="tutanak-header">
          <div className="tutanak-brand">
            <BrandLogo size={32} />
            <div>
              <strong>OrtakHat · Karar Tutanağı</strong>
              <span>{todayStr} · Dosya No: {order.code.split(" ")[0]}</span>
            </div>
          </div>
          <span className={`tutanak-badge tone-${report.status === "ACCEPT" && report.operationallyReady ? "success" : report.status === "REJECT" ? "risk" : "warning"}`}>
            {verdictLabel}
          </span>
        </header>

        <h3 className="tutanak-doc-title">{cleanTitle}</h3>
        <p className="tutanak-lead">
          <strong>{order.title}</strong> ({formatNumber(order.quantity)} adet, toplam{" "}
          <strong>{formatMoney(order.totalRevenueTry)}</strong>, teslim süresi {order.deliveryDays} gün,
          ödeme kabul sonrası {order.paymentAfterAcceptanceDays} gün) için yapılan ortak üretim ve nakit
          analizi özeti aşağıdadır.
        </p>

        <div className="tutanak-section">
          <h4>1. Üretim ve İş Bölümü</h4>
          <p>
            Ana yüklenici <strong>{leadName}</strong> tarafından <strong>{formatNumber(leadUnits)} adet</strong>,
            {partnerUnits && partner ? (
              <>
                {" "}üretim ortağı <strong>{partnerName}</strong> ({partner.region}) tarafından{" "}
                <strong>{formatNumber(partnerUnits)} adet</strong> üretilmesi planlanmaktadır.
              </>
            ) : (
              " tüm siparişin tek başına üretilmesi planlanmaktadır."
            )}
          </p>
        </div>

        <div className="tutanak-section">
          <h4>2. Teknik Şart ve Kalite Kapısı</h4>
          <p>
            Teknik standart <strong>{order.toleranceSpec}</strong> (Rev. {order.revision ?? "belirtilmedi"}) olarak
            belirlenmiştir.{" "}
            {partnerUnits && partner
              ? partner.sampleApproved
                ? `Seçilen ortağın ilk parça numune onayı mevcuttur (${partner.sampleNote}).`
                : "Dikkat: Seçilen ortağın ilk parça numune onayı eksiktir; seri üretime geçilemez."
              : "Üretim ana üretici kalite kontrolü kapsamında yürütülür."}
          </p>
        </div>

        <div className="tutanak-section">
          <h4>3. Finansal Özet ve Nakit Koşulları</h4>
          <dl className="tutanak-kv">
            <div>
              <dt>Toplam Doğrudan Gider</dt>
              <dd>{formatMoney(report.plan.totalDirectCostTry)}</dd>
            </div>
            <div>
              <dt>Seçilen Başlangıç Avansı</dt>
              <dd>%{formatNumber(input.advancePercent)} ({formatMoney(report.plan.advanceAmountTry)})</dd>
            </div>
            <div>
              <dt>Asgari Gereken Avans</dt>
              <dd>%{formatNumber(report.plan.minimumRequiredAdvancePercent)} ({formatMoney(report.plan.minimumRequiredAdvanceTry)})</dd>
            </div>
            <div>
              <dt>En Yüksek Nakit İhtiyacı</dt>
              <dd>{formatMoney(report.plan.peakCashNeedWithAdvanceTry)}</dd>
            </div>
            <div>
              <dt>Faiz ve Risk Maliyeti</dt>
              <dd>{formatMoney(report.plan.financingCostTry + report.plan.penaltyCostTry + report.plan.fxShockCostTry)}</dd>
            </div>
            <div>
              <dt>Net Kazanç (Faiz Sonrası)</dt>
              <dd className={report.plan.netContributionAfterFinanceAndShockTry > 0 ? "text-success" : "text-risk"}>
                {report.plan.netContributionAfterFinanceAndShockTry > 0 ? "+" : ""}
                {formatMoney(report.plan.netContributionAfterFinanceAndShockTry)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="tutanak-section">
          <h4>4. Onay Durumu ve Şeffaflık Notu</h4>
          <p>
            {openClauses.length === 0
              ? "Şartnamedeki tüm kritik maddeler yetkili kullanıcı tarafından incelenip onaylanmıştır."
              : `Henüz onay bekleyen ${openClauses.length} madde bulunmaktadır: ${openClauses.map((c) => c.label).join(", ")}.`}{" "}
            {impactNote(order, partner, report)}
          </p>
          <p className="tutanak-disclaimer">
            Bu tutanak yönetim ve ön mutabakat amaçlıdır; noter onaylı ortaklık sözleşmesi veya banka finansman taahhüdü yerine geçmez.
          </p>
        </div>

        <footer className="tutanak-signatures">
          <div>
            <strong>{leadName}</strong>
            <span>Ana Üretici Yetkilisi / İmza</span>
          </div>
          <div>
            <strong>{partnerUnits && partner ? partnerName : "Üretim Ortağı"}</strong>
            <span>Ortak Atölye Yetkilisi / İmza</span>
          </div>
        </footer>
      </article>

      {copyStatus && <p className="panel-note tone-success" role="status">{copyStatus}</p>}

      <div className="summary-actions">
        <button type="button" className="primary-button" onClick={handleSave}>
          <Save size={15} /> Bu İsimle Kaydet
        </button>
        <button type="button" className="secondary-button" onClick={() => window.print()}>
          <Printer size={15} /> Yazdır / PDF
        </button>
        <button type="button" className="secondary-button" onClick={handleCopy}>
          {copyStatus === "Tutanak panoya kopyalandı." ? <Check size={15} /> : <Copy size={15} />} Metni Kopyala
        </button>
      </div>
    </dialog>
  );
}
