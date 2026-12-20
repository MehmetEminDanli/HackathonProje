import { CircleCheck, CircleX, ShieldCheck, TriangleAlert } from "lucide-react";
import { DecisionExplanation } from "./DecisionExplanation";
import type { DecisionReport, OrderRequirement, WorkshopPartner } from "@/types/domain";
import type { WorkspaceView } from "./WorkspaceShell";
import { formatMoney, formatNumber } from "./decisionPresentation";

export function Actions({
  report,
  order,
  lead,
  partner,
  navigate,
  onApproveTechnical,
  onOpenSummary,
}: {
  report: DecisionReport;
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  navigate: (view: WorkspaceView) => void;
  onApproveTechnical?: () => void;
  onOpenSummary?: () => void;
}) {
  const plan = report.plan;
  const needsLeadTech = Boolean(order.custom) && !(order.technicalApprovals?.includes(lead.id));
  const needsPartnerTech =
    Boolean(partner) &&
    Boolean(order.custom || partner?.localProfile) &&
    !(order.technicalApprovals?.includes(partner!.id));
  const needsTechApproval = needsLeadTech || needsPartnerTech;

  const isFullyReady = report.status === "ACCEPT" && report.operationallyReady;
  const isWaitingChecks =
    (report.status === "ACCEPT" && !report.operationallyReady) ||
    (report.status === "REJECT" && needsTechApproval && plan.netContributionAfterFinanceAndShockTry > 0 && !plan.exceedsCashLimit);

  const bannerTone = isFullyReady ? "success" : isWaitingChecks || report.status === "NEGOTIATE_ADVANCE" ? "warning" : "risk";
  const BannerIcon = isFullyReady ? CircleCheck : bannerTone === "warning" ? TriangleAlert : CircleX;

  const bannerTitle = isFullyReady
    ? "İŞLEM TAMAM · ORTAKLIĞA VE TEKLİFE HAZIR"
    : needsTechApproval
      ? "SON 1 ONAY KALDI · TEKNİK VE NUMUNE TEYİDİ BEKLENİYOR"
      : report.status === "ACCEPT" && !report.operationallyReady
        ? `EKSİK ŞARTNAME ONAYI VAR (${report.unverifiedCriticalCount} MADDE)`
        : report.status === "NEGOTIATE_ADVANCE"
          ? "AVANS OLMADAN ONAYLANAMAZ · NAKİT LİMİTİ AŞILIYOR"
          : "İŞLEM UYGUN DEĞİL · ŞARTLAR VEYA ORTAK DEĞİŞMELİ";

  const bannerText = isFullyReady
    ? `Tüm şartname maddeleri, teknik/numune onayları ve nakit limitleri doğrulandı (${formatMoney(plan.netContributionAfterFinanceAndShockTry)} net kazanç). Artık Özet Tutanağı kaydedip yazdırabilirsiniz.`
    : needsTechApproval
      ? `Yeni yüklenen bu ihale için ${lead.alias.split(" — ")[0]}${partner ? ` ve ${partner.alias.split(" — ")[0]}` : ""} teknik/numune uygunluğunu tek tıkla onayladığınızda işlem yeşil (hazır) olur.`
      : report.status === "ACCEPT" && !report.operationallyReady
        ? "Aşağıdaki Kontrol Listesinden bekleyen maddeleri onayladığınızda işlem tamamlanacaktır."
        : report.status === "NEGOTIATE_ADVANCE"
          ? `3. Kâr & Nakit ekranında en az ${formatMoney(plan.minimumRequiredAdvanceTry)} (%${formatNumber(plan.minimumRequiredAdvancePercent)}) avans sağlayın.`
          : report.headline;

  const tasks: [WorkspaceView, string][] = [];
  if (!plan.feasibleCapacity && !needsTechApproval) {
    if (order.subcontractingAllowed !== true) tasks.push(["clauses", "Alıcıyla dış üretim iznini netleştirin"]);
    tasks.push(["workshops", plan.capacityReason + " Ortak seçimini gözden geçirin."]);
  }
  if (plan.exceedsCashLimit) {
    tasks.push(["cockpit", formatMoney(plan.minimumRequiredAdvanceTry - plan.advanceAmountTry) + " ek avans talep edin"]);
  }
  if (plan.netContributionAfterFinanceAndShockTry <= 0) {
    tasks.push(["cockpit", "Zararı önlemek için fiyat, vade veya malzeme koşullarını revize edin"]);
  }
  report.pending.forEach((label) => tasks.push(["clauses", label + " · Aşağıdaki listeden onaylayın"]));

  return (
    <>
      {/* Büyük ve Net SON DURUM BANNERI */}
      <section className={`decision-strip tone-${bannerTone}`} aria-label="İşlem onay durumu">
        <div className="decision-icon"><BannerIcon size={24} /></div>
        <div className="decision-copy" role="status">
          <div className="decision-tag">SON DURUM KONTROLÜ</div>
          <h2>{bannerTitle}</h2>
          <p>{bannerText}</p>
        </div>
        {isFullyReady && onOpenSummary && (
          <button type="button" className="primary-button" onClick={onOpenSummary}>
            <CircleCheck size={16} /> Tutanağı Kaydet &amp; Yazdır
          </button>
        )}
        {needsTechApproval && onApproveTechnical && (
          <button type="button" className="primary-button" onClick={onApproveTechnical}>
            <ShieldCheck size={16} /> Teknik &amp; Numune Onayını Ver
          </button>
        )}
      </section>

      <div className="analysis-grid items-start">
        <DecisionExplanation report={report} />
        <section className="panel actions">
          <h2>İmza Öncesi Kalan Adımlar</h2>
          {needsTechApproval && onApproveTechnical && (
            <button type="button" onClick={onApproveTechnical}>
              <span>
                <strong>Teknik &amp; numune teyidi:</strong> {lead.alias.split(" — ")[0]}
                {partner ? ` ve ${partner.alias.split(" — ")[0]}` : ""} için teknik şartı onaylamak üzere tıklayın
              </span>
              <span>✓</span>
            </button>
          )}
          {tasks.map(([view, text], index) => (
            <button key={index} onClick={() => navigate(view)}>
              {text}
              <span>→</span>
            </button>
          ))}
          {!tasks.length && !needsTechApproval && (
            <p className="text-success">
              <strong>Eksik adım kalmadı!</strong> Tüm kontroller yeşil — Özet Tutanağı açıp ortaklığa geçebilirsiniz.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

export function impactNote(order: OrderRequirement, partner: WorkshopPartner | null, report: DecisionReport) {
  if (order.custom || partner?.id !== "firm-b" || partner.localProfile) {
    return "Bu plan için malzeme ve rota ölçümü gerekiyor.";
  }
  const m = report.sustainabilityMetrics;
  return `Örnek rotalar · Tekli ${m.baseTonKm} ton-km, ortak ${m.sharedTonKm} ton-km. Taşıma farkı %${formatNumber(m.tonKmDeltaPercent)}. Planlanan malzeme verimi %${formatNumber(m.materialYieldPercent)}. Atıl kapasite kullanımı %${formatNumber(m.capacityUtilizationPercent)}.`;
}
