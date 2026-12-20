import { demoTime, validHours } from "@/lib/decisionEngine";
import { ArrowRight, Boxes, CircleCheck, TriangleAlert } from "lucide-react";
import { formatNumber } from "./decisionPresentation";
import type { OrderRequirement, PlanComparisonResult, WorkshopPartner } from "@/types/domain";

interface ProductionAllocationProps {
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  subcontractorUnits: number;
  plan: PlanComparisonResult;
  onWorkshops?: () => void;
}

export function ProductionAllocation({ order, lead, partner, subcontractorUnits, plan, onWorkshops }: ProductionAllocationProps) {
  const partnerUnits = partner ? Math.min(order.quantity, subcontractorUnits) : 0;
  const leadUnits = order.quantity - partnerUnits;
  const capacity = Math.floor(validHours(lead, order.custom ? Date.now() : demoTime) / order.hoursPerUnit);
  const covered = Math.min(capacity, leadUnits);
  const allocated = plan.feasibleCapacity ? partnerUnits : 0;
  const gap = order.quantity - covered - allocated;
  const leadHours = leadUnits * order.hoursPerUnit;
  const partnerHours = partnerUnits * order.hoursPerUnit;
  const Icon = plan.feasibleCapacity ? CircleCheck : TriangleAlert;

  return (
    <section className="panel production-panel">
      <div className="panel-heading">
        <div>
          <span className="section-kicker"><Boxes size={15} /> Üretim dağılımı</span>
          <h2>{formatNumber(order.quantity)} adet</h2>
          <p>{formatNumber(order.quantity * order.hoursPerUnit)} saat toplam tezgâh ihtiyacı</p>
        </div>
        {onWorkshops && <button type="button" className="text-button" onClick={onWorkshops}>Atölyeleri incele <ArrowRight size={15} /></button>}
      </div>
      <div className="capacity-key"><span>Ana üretici</span><span>Ortak</span><span>Açık · {formatNumber(gap)} adet</span></div>
      <div className="allocation-bar" aria-hidden="true">
        <span style={{ width: `${100 * covered / order.quantity}%` }} />
        <span className={plan.feasibleCapacity ? "" : "allocation-risk"} style={{ width: `${100 * allocated / order.quantity}%` }} />
      </div>
      <p className="panel-footnote">Tek başına açık {Math.max(0, order.quantity - capacity)} adet · Planda karşılanan {covered + allocated} adet · Açık {gap} adet</p>
      <dl className="allocation-labels">
        <div>
          <dt>{lead.alias.split(" — ")[0]} · Ana üretici</dt>
          <dd>{formatNumber(leadUnits)} adet · %{formatNumber(100 * leadUnits / order.quantity)} <small>· {formatNumber(leadHours)} / {formatNumber(lead.confirmedAvailableHours)} saat</small></dd>
        </div>
        <div>
          <dt>{partner ? `${partner.alias.split(" — ")[0]} · Fason` : "Fason atölye seçilmedi"}</dt>
          <dd>{formatNumber(partnerUnits)} adet · %{formatNumber(100 * partnerUnits / order.quantity)} {partner && <small>· {formatNumber(partnerHours)} / {formatNumber(validHours(partner, order.custom ? Date.now() : demoTime))} saat</small>}</dd>
        </div>
      </dl>
      <p className={`panel-note ${plan.feasibleCapacity ? "tone-success" : "tone-risk"}`}>
        <Icon size={16} />{plan.feasibleCapacity ? "Plan, teyitli kapasite ve numune koşullarını karşılıyor." : plan.capacityReason}
      </p>
    </section>
  );
}
