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
  historyPanel,
  tools,
  children,
}: {
  children: React.ReactNode;
  report: DecisionReport;
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  navigate: (view: WorkspaceView) => void;
  onApproveTechnical?: () => void;
  historyPanel: React.ReactNode;
  tools: React.ReactNode;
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
    ? "Teklife hazır"
    : needsTechApproval
      ? "Teknik ve numune teyidi bekleniyor"
      : report.status === "ACCEPT" && !report.operationallyReady
        ? `Şartname onayı bekleniyor · ${report.unverifiedCriticalCount} madde`
        : report.status === "NEGOTIATE_ADVANCE"
          ? "Nakit limiti aşılıyor"
          : "Koşulları veya ortağı değiştirin";

  const bannerText = isFullyReady
    ? `Tüm şartname maddeleri, teknik/numune onayları ve nakit limitleri doğrulandı (${formatMoney(plan.netContributionAfterFinanceAndShockTry)} net kazanç). Artık Özet Tutanağı kaydedip yazdırabilirsiniz.`
    : needsTechApproval
      ? `Yeni yüklenen bu ihale için ${lead.alias.split(" — ")[0]}${partner ? ` ve ${partner.alias.split(" — ")[0]}` : ""} için teknik yeterliliği ve numuneleri kontrol edin.`
      : report.status === "ACCEPT" && !report.operationallyReady
        ? "Kaynak alıntılarıyla karşılaştırıp bekleyen maddeleri doğrulayın."
        : report.status === "NEGOTIATE_ADVANCE"
          ? `Kâr ve Nakit ekranında en az ${formatMoney(plan.minimumRequiredAdvanceTry)} (%${formatNumber(plan.minimumRequiredAdvancePercent)}) avans sağlayın.`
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
  report.pending.forEach((label) => tasks.push(["clauses", label + " · Kanıtı inceleyin"]));

  return (
    <>
      <div className="approval-head">
        <section className="panel">
          <div className={`decision-strip tone-${bannerTone}`} aria-label="İşlem onay durumu">
            <div className="decision-icon"><BannerIcon size={24} /></div>
            <div className="decision-copy" role="status">
              <div className="decision-tag">SON DURUM KONTROLÜ</div>
              <h2>{bannerTitle}</h2>
              <p>{bannerText}</p>
            </div>
          </div>
          <div className="approval-facts">
            <div>Net katkı<strong>{formatMoney(plan.netContributionAfterFinanceAndShockTry)}</strong></div>
            <div>Asgari avans<strong>%{formatNumber(plan.minimumRequiredAdvancePercent)}</strong></div>
            <div>Üretim kapasitesi<strong>{plan.feasibleCapacity ? "Uygun" : "Kontrol gerekli"}</strong></div>
          </div>
          {tools}
          {needsTechApproval && onApproveTechnical && (
            <button type="button" className="primary-button" onClick={onApproveTechnical}>
              <ShieldCheck size={16} /> Teknik &amp; Numune Onayını Ver
            </button>
          )}
        </section>
        {historyPanel}
      </div>

      {children}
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
            <button key={index} onClick={() => {
              if (view === "clauses") document.getElementById("clause-review")?.focus();
              else navigate(view);
            }}>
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
