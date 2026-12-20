import {
  Activity, ArrowRight, CircleCheck, CircleX, Factory, Landmark, TriangleAlert, Wallet,
} from "lucide-react";
import { CashflowChart } from "./CashflowChart";
import { formatMillions, formatMoney, formatNumber } from "./decisionPresentation";
import { StressControls } from "./StressControls";
import type { WorkspaceView } from "./WorkspaceShell";
import type { DecisionReport, OrderRequirement, PlanComparisonResult, StressScenarioInput, WorkshopPartner } from "@/types/domain";

interface DecisionCockpitProps {
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  input: StressScenarioInput;
  report: DecisionReport;
  onChange: (input: StressScenarioInput) => void;
  onNavigate: (view: WorkspaceView) => void;
}

const simpleTitles = {
  ACCEPT: "Bu Sipariş Alınabilir",
  NEGOTIATE_ADVANCE: "Avans İstemeden Almayın",
  REJECT: "Bu Koşullarda Reddedin",
} as const;

export function DecisionCockpit({
  order, lead, partner, input, report, onChange, onNavigate,
}: DecisionCockpitProps) {
  const plan = report.plan;
  const isShared = plan === report.sharedPlan;
  const mode = isShared
    ? `Ortak Üretim (${lead.alias.split(" — ")[0]} + ${partner?.alias.split(" — ")[0] ?? "Ortak"})`
    : "Tek Başına Üretim";
  const net = plan.netContributionAfterFinanceAndShockTry;
  const soloNet = report.soloPlan.netContributionAfterFinanceAndShockTry;
  const limitUse = Math.round((plan.peakCashNeedWithAdvanceTry / lead.cashLimitTry) * 100);
  const metrics = report.sustainabilityMetrics;

  const DecisionIcon = { ACCEPT: report.operationallyReady ? CircleCheck : TriangleAlert, NEGOTIATE_ADVANCE: TriangleAlert, REJECT: CircleX }[report.status];
  const tone = { ACCEPT: report.operationallyReady ? "success" : "warning", NEGOTIATE_ADVANCE: "warning", REJECT: "risk" }[report.status];
  const decisionHeadline =
    report.status === "ACCEPT" && !report.operationallyReady
      ? "Kârlı · Önce Şartname Onayı Gerekli"
      : simpleTitles[report.status];
  const decisionDetail =
    report.status === "ACCEPT" && !report.operationallyReady
      ? `${report.pending.join(" · ")} tamamlandığında sipariş alınabilir.`
      : report.headline;

  const summaryRows: { label: string; value: (p: PlanComparisonResult) => number; highlight?: boolean }[] = [
    { label: "Sipariş Tutarı (Gelir)", value: (p) => p.revenueTry },
    { label: "Malzeme ve Üretim Gideri", value: (p) => p.totalDirectCostTry },
    { label: "Faiz, Ceza ve Kur Gideri", value: (p) => p.financingCostTry + p.penaltyCostTry + p.fxShockCostTry },
    { label: "Nakit ihtiyacı", value: (p) => p.peakCashNeedWithAdvanceTry },
  ];

  const extraRows: { label: string; value: (p: PlanComparisonResult) => number }[] = [
    { label: "Hammadde maliyeti", value: (p) => p.materialCostTry },
    { label: "Ana üretici normal işleme", value: (p) => p.baseProcessingCostTry },
    { label: "Ek vardiya / fason işleme", value: (p) => p.incrementalProcessingCostTry },
    { label: "Kalite, nakliye ve koordinasyon", value: (p) => p.coordinationCostTry },
    { label: "Finansman öncesi katkı", value: (p) => p.contributionBeforeFinanceTry },
  ];

  return (
    <>
      <dl className="dashboard-stats finance-stats">
        <div>
          <dt><Activity size={16} /> Net katkı</dt>
          <dd key={net} className={net > 0 ? "text-success" : "text-risk"}>
            {net > 0 ? "+" : ""}{formatMoney(net)}
          </dd>
          <dd className="metric-caption">
            Tek başına üretim: {soloNet > 0 ? "+" : ""}{formatMoney(soloNet)}
          </dd>
        </div>

        <div>
          <dt><Wallet size={16} /> Nakit ihtiyacı</dt>
          <dd key={plan.peakCashNeedWithAdvanceTry} className={plan.exceedsCashLimit ? "text-risk" : ""}>
            {formatMillions(plan.peakCashNeedWithAdvanceTry)}
          </dd>
          <dd className="metric-caption">
            <span className="limit-caption">
              <span>Limit: {formatMillions(lead.cashLimitTry)}</span>
              <span>%{formatNumber(limitUse)}</span>
            </span>
            <span className="limit-track" aria-hidden="true">
              <span
                className={plan.exceedsCashLimit ? "limit-risk" : limitUse > 85 ? "limit-warning" : ""}
                style={{ width: `${Math.min(100, limitUse)}%` }}
              />
            </span>
          </dd>
        </div>

        <div>
          <dt><Landmark size={16} /> Asgari avans eşiği</dt>
          <dd key={plan.minimumRequiredAdvancePercent} className={plan.exceedsCashLimit ? "text-warning" : "text-success"}>%{formatNumber(plan.minimumRequiredAdvancePercent)}</dd>
          <dd className="metric-caption">
            {formatMoney(plan.minimumRequiredAdvanceTry)} · Mevcut avans: %{formatNumber(input.advancePercent)}
          </dd>
        </div>
        <div className={`verdict-card tone-${tone}`} aria-live="polite">
          <dt><DecisionIcon size={16} /> Karar ve risk</dt>
          <dd>{report.status === "REJECT" ? "Reddet" : report.status === "NEGOTIATE_ADVANCE" ? "Avans iste" : report.operationallyReady ? "Kabul" : "Koşullu kabul"}</dd>
          <dd className="metric-caption">{decisionHeadline}</dd>
        </div>
      </dl>

      {/* 3. Nakit Grafiği + 3 Basit Kaydırıcı */}
      <div className="finance-body">
        <section className="panel chart-panel" aria-labelledby="cash-heading">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Finansal görünüm</span>
              <h2 id="cash-heading">Nakit akışı projeksiyonu</h2>
              <p>{mode} · {plan.timeline.at(-1)?.day} gün · Milyon ₺</p>
            </div>
            <div className="chart-legend">
              <strong className={plan.exceedsCashLimit ? "text-risk" : "text-success"}>
                {formatMillions(Math.abs(lead.cashLimitTry - plan.peakCashNeedWithAdvanceTry))} {plan.exceedsCashLimit ? "limit aşımı" : "kullanılabilir limit"}
              </strong>
              <span><i className="balance-key" /> Kasa bakiyesi</span>
              <span><i className="legend-limit" style={{ borderColor: plan.exceedsCashLimit ? "var(--danger-chart)" : "var(--green)" }} /> {formatMillions(lead.cashLimitTry)} limit</span>
            </div>
          </div>
          <CashflowChart timeline={plan.timeline} limitTry={lead.cashLimitTry} exceedsLimit={plan.exceedsCashLimit} />
          <div className="chart-foot" aria-live="polite">
            <span>Alınan avans <strong>{formatMoney(plan.advanceAmountTry)}</strong></span>
            <span>Faiz yükü <strong>{formatMoney(plan.financingCostTry)}</strong></span>
            <span>Para girişi <strong>{plan.timeline.at(-1)?.day}. gün</strong></span>
          </div>
        </section>

        <StressControls
          input={input}
          minAdvancePercent={plan.minimumRequiredAdvancePercent}
          materialCostIncrease={plan.materialCostTry - order.materialCostTotalTry}
          deliveryPenalty={plan.penaltyCostTry}
          onChange={onChange}
        />
      </div>

      {/* 4. Sade 5 Satırlık Kıyaslama + Özet Yorum */}
      <div className="finance-bottom">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2><Landmark size={18} /> Üretim ve maliyet karşılaştırması</h2>
              <p>Temel gider ve kazanç karşılaştırması (vergi ve genel gider hariç)</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="finance-table">
              <thead>
                <tr>
                  <th scope="col">Kalem</th>
                  <th scope="col">Tek Başına</th>
                  <th scope="col">Ortak Üretim</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Kapasite &amp; Numune</th>
                  {[report.soloPlan, report.sharedPlan].map((p) => (
                    <td key={p.mode} className={p.feasibleCapacity ? "text-success" : "text-risk"}>
                      {p.feasibleCapacity ? "Uygun" : "Uygun değil"}
                    </td>
                  ))}
                </tr>
                {summaryRows.map(({ label, value }) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {[report.soloPlan, report.sharedPlan].map((p) => (
                      <td key={p.mode}>{formatMoney(value(p))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Net Kazanç</th>
                  {[report.soloPlan, report.sharedPlan].map((p) => (
                    <td key={p.mode} className={p.netContributionAfterFinanceAndShockTry > 0 ? "text-success" : "text-risk"}>
                      {formatMoney(p.netContributionAfterFinanceAndShockTry)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <details className="advanced-box">
            <summary>Detaylı maliyet kalemleri ve lojistik / çevre verisi</summary>
            <div className="table-scroll mt-2">
              <table className="finance-table">
                <tbody>
                  {extraRows.map(({ label, value }) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {[report.soloPlan, report.sharedPlan].map((p) => (
                        <td key={p.mode}>{formatMoney(value(p))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="panel-footnote">
              Kapasite kullanımı: %{formatNumber(metrics.capacityUtilizationPercent)} ·
              Malzeme verimi: %{formatNumber(metrics.materialYieldPercent)} ·
              Ara taşıma farkı: +{formatNumber(metrics.tonKmDeltaPercent)}% ({formatNumber(metrics.baseTonKm)} → {formatNumber(metrics.sharedTonKm)} ton-km).{" "}
              {metrics.honestNote}
            </p>
          </details>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2><Factory size={18} /> Özet Değerlendirme</h2>
              <p>Seçilen ortak ve sonraki adım</p>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate("workshops")}>
              Ortağı değiştir <ArrowRight size={14} />
            </button>
          </div>

          <div className={`panel-note tone-${tone}`}><DecisionIcon size={18} />{decisionDetail}</div>
          <ul className="reason-list">
            {report.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
          </ul>

          {report.negotiationSuggestions.map((suggestion) => (
            <p key={suggestion} className="decision-suggestion">{suggestion}</p>
          ))}

          <div className="next-step-bar">
            <button type="button" className="primary-button" onClick={() => onNavigate("clauses")}>
              Onay ve tutanak {report.unverifiedCriticalCount > 0 && `· ${report.unverifiedCriticalCount} açık`} <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
