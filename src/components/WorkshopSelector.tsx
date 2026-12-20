"use client";

import { demoTime, evaluateOrderDecision, validHours } from "@/lib/decisionEngine";
import type { StressScenarioInput } from "@/types/domain";
import { ArrowRight, CircleCheck, Clock3, Factory, MapPin, TriangleAlert } from "lucide-react";
import { formatMoney, formatNumber } from "./decisionPresentation";
import { ProductionAllocation } from "./ProductionAllocation";
import { RangeControl } from "./StressControls";
import type { DecisionReport, OrderRequirement, WorkshopPartner } from "@/types/domain";

interface WorkshopSelectorProps {
  onEdit: (partner: WorkshopPartner) => void;
  onInspectPlan: (partnerId: string) => void;
  input: StressScenarioInput;
  order: OrderRequirement;
  lead: WorkshopPartner;
  candidates: WorkshopPartner[];
  selectedPartner: WorkshopPartner | null;
  subcontractorUnits: number;
  report: DecisionReport;
  onSelectPartner: (id: string) => void;
  onChangeUnits: (units: number) => void;
}

export function WorkshopSelector({
  onEdit, onInspectPlan, input, order, lead, candidates, selectedPartner, subcontractorUnits, report, onSelectPartner, onChangeUnits,
}: WorkshopSelectorProps) {
  const maxUnits = order.quantity;

  return (
    <>
      <div className="analysis-grid secondary-grid">
        <ProductionAllocation
          order={order}
          lead={lead}
          partner={selectedPartner}
          subcontractorUnits={subcontractorUnits}
          plan={report.sharedPlan}
        />
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2><Clock3 size={18} /> İş Paylaşımı</h2>
              <p>Kendi tezgâhınız yetmeyen kısmı ortağa aktarın.</p>
            </div>
          </div>
          {selectedPartner && (
            <RangeControl
              label="Ortağa verilecek adet"
              valueText={`${formatNumber(subcontractorUnits)} adet`}
              value={subcontractorUnits}
              min={0}
              max={maxUnits}
              step={50}
              hint={`Toplam sipariş: ${formatNumber(maxUnits)} adet · Kendi payınız: ${formatNumber(Math.max(0, maxUnits - subcontractorUnits))} adet`}
              onChange={onChangeUnits}
            />
          )}
          <p className="panel-footnote">{report.soloPlan.capacityReason}</p>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2><Factory size={18} /> Atölyeleri Karşılaştır ve Ortak Seç ({candidates.length} Aday Üretici)</h2>
            <p>Numune onayı ve güncel boş saati olan atölyeler üstte listelenir.</p>
          </div>
        </div>
        <div className="workshop-grid">
          {[
            lead,
            ...[...candidates].sort((a, b) => {
              const planA = evaluateOrderDecision(order, lead, a, { ...input, selectedPartnerId: a.id }).sharedPlan;
              const planB = evaluateOrderDecision(order, lead, b, { ...input, selectedPartnerId: b.id }).sharedPlan;
              return Number(planB.feasibleCapacity) - Number(planA.feasibleCapacity) ||
                planB.netContributionAfterFinanceAndShockTry - planA.netContributionAfterFinanceAndShockTry;
            }),
          ].map((workshop) => {
            const isLead = workshop.id === lead.id;
            const hours = validHours(workshop, order.custom ? Date.now() : demoTime);
            const units = Math.floor(hours / order.hoursPerUnit);
            const plan = isLead ? report.soloPlan : evaluateOrderDecision(order, lead, workshop, {
              ...input, selectedPartnerId: workshop.id,
            }).sharedPlan;
            const selected = workshop.id === selectedPartner?.id;
            const firmName = workshop.alias.split(" — ")[0];
            const status = isLead ? "Ana üretici (Siz)" : workshop.sampleApproved ? "Uygun · Numune Onaylı" : "Uygun Değil · Numune Yok";
            const Icon = workshop.sampleApproved ? CircleCheck : TriangleAlert;
            const net = plan.netContributionAfterFinanceAndShockTry;

            return (
              <article key={workshop.id} className={`workshop-card ${selected ? "workshop-selected" : ""}`}>
                <div className="workshop-card-title">
                  <h3>{firmName}</h3>
                  <span className={workshop.sampleApproved ? "text-success" : "text-risk"}>
                    <Icon size={15} /> {status}
                  </span>
                </div>
                <p className="workshop-location"><MapPin size={14} /> {workshop.region} · {workshop.machineSpec}</p>

                <dl className="workshop-facts">
                  <div>
                    <dt>Boş kapasite</dt>
                    <dd>{formatNumber(hours)} saat ({units} adet)</dd>
                  </div>
                  <div>
                    <dt>{isLead ? "Nakit limitiniz" : "Parça başı ücret"}</dt>
                    <dd>{isLead ? formatMoney(workshop.cashLimitTry) : `${formatMoney(workshop.unitProcessingCostTry)} / adet`}</dd>
                  </div>
                  <div>
                    <dt>Net kazanç</dt>
                    <dd className={net > 0 ? "text-success" : "text-risk"}>
                      {net > 0 ? "+" : ""}{formatMoney(net)}
                    </dd>
                  </div>
                  <div>
                    <dt>Teslim geçmişi</dt>
                    <dd>{workshop.onTimeDeliveryRate.split("(")[0].trim()}</dd>
                  </div>
                </dl>

                <p className={plan.feasibleCapacity ? "text-success" : "text-risk"}>
                  <strong>{plan.feasibleCapacity ? "Kapasite ve kalite uygun." : plan.capacityReason}</strong>
                </p>

                {order.channel === "public_tender" && workshop.publicProfile && (
                  <p className="workshop-public">
                    TOBB Raporu: {workshop.publicProfile.capacityReportValid ? "Geçerli" : "Süresi dolmuş"} · Deneyim: {formatMoney(workshop.publicProfile.workExperienceTry)}
                  </p>
                )}

                {!isLead && (
                  <div className="workshop-actions">
                    <button
                      type="button"
                      className={selected ? "primary-button" : "secondary-button"}
                      onClick={() => onInspectPlan(workshop.id)}
                    >
                      {selected ? "Kâr ve Nakde Geç" : `${firmName} Seç & Kârı Gör`} <ArrowRight size={14} />
                    </button>
                    <div className="workshop-subactions">
                      <button type="button" className="text-button" aria-pressed={selected} onClick={() => onSelectPartner(workshop.id)}>
                        {selected ? "Seçili ortak" : "Sadece seç"}
                      </button>
                      <button type="button" className="text-button" onClick={() => onEdit(workshop)}>
                        Bilgileri düzenle
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
