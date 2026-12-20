"use client";

import { useState } from "react";
import {
  ArrowRight, Building2, CalendarClock, Globe, MapPin, RefreshCw, Sparkles, Trash2, Upload,
} from "lucide-react";
import { demoTime, evaluateOrderDecision, validHours } from "@/lib/decisionEngine";
import { TENDER_FEED_META } from "@/data/sampleScenarios";
import { formatMillions, formatMoney, formatNumber } from "./decisionPresentation";
import type { OrderRequirement, StressScenarioInput, WorkshopPartner } from "@/types/domain";

interface TenderDiscoveryProps {
  orders: OrderRequirement[];
  activeOrderId: string;
  lead: WorkshopPartner;
  candidates: WorkshopPartner[];
  baseInput: StressScenarioInput;
  onSelectOrder: (order: OrderRequirement, recommendedPartnerId?: string, recommendedUnits?: number) => void;
  onDeleteOrder?: (orderId: string) => void;
  onGoUpload: () => void;
}

type FilterKey = "all" | "oem" | "public" | "export" | "custom";

export function TenderDiscovery({
  orders,
  activeOrderId,
  lead,
  candidates,
  baseInput,
  onSelectOrder,
  onDeleteOrder,
  onGoUpload,
}: TenderDiscoveryProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [scanning, setScanning] = useState(false);
  const autoOrders = orders.filter((item) => !item.custom);
  const customOrders = orders.filter((item) => item.custom);

  const [scanMessage, setScanMessage] = useState(
    `OEM, EKAP ve TED için ${autoOrders.length} sentetik ihale örneği. Bu liste canlı veri içermez.`
  );

  function handleScan() {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setScanMessage(
        `Son tarama: ${new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })} · Kapasitenize uygun ${autoOrders.length} demo ihale listelendi.`
      );
    }, 550);
  }

  const filtered = orders.filter((item) => {
    if (filter === "custom") return Boolean(item.custom);
    if (filter === "all") return !item.custom;
    if (item.custom) return false;
    const meta = TENDER_FEED_META[item.id];
    if (meta) return meta.category === filter;
    return filter === (item.channel === "public_tender" ? "public" : "oem");
  });

  return (
    <div className="discovery-stack">
      {/* Üst Tarama ve Filtre Şeridi */}
      <section className="panel discovery-banner">
        <div className="panel-heading" style={{ marginBottom: "10px" }}>
          <div>
            <div className="section-kicker"><Sparkles size={14} /> Üretim ağı</div>
            <h1>İhale fırsatları</h1>
            <p role="status">{scanMessage}</p>
          </div>
          <div className="discovery-top-actions">
            <button type="button" className="secondary-button" disabled={scanning} onClick={handleScan}>
              <RefreshCw size={15} className={scanning ? "spin-icon" : ""} />
              {scanning ? "Taranıyor…" : "Demo listesini tara"}
            </button>
            <button type="button" className="primary-button" onClick={onGoUpload}>
              <Upload size={15} /> Kendi PDF&apos;ini Yükle
            </button>
          </div>
        </div>

        <div className="doc-mode-bar" style={{ marginBottom: 0 }}>
          {(
            [
              { id: "all", label: `Demo ihaleler (${autoOrders.length})` },
              { id: "oem", label: "Yurtiçi Özel (OEM)" },
              { id: "public", label: "Kamu (EKAP · 4734)" },
              { id: "export", label: "Yurtdışı (AB · TED)" },
              ...(customOrders.length > 0
                ? [{ id: "custom" as const, label: `Yüklediğim Dosyalar (${customOrders.length})` }]
                : []),
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* İhale Kartları */}
      <div className="discovery-grid">
        {filtered.map((item) => {
          const meta = TENDER_FEED_META[item.id] ?? {
            sourceTag: item.custom ? "Yüklenen PDF / Belge" : item.channel === "public_tender" ? "Kamu EKAP" : "Özel Sipariş",
            category: item.channel === "public_tender" ? "public" : "oem",
            location: item.buyerMaskedName,
            deadlineLabel: `${item.deliveryDays} gün teslim`,
            matchNote: "Kendi yüklediğiniz ihale dosyası — ortakları karşılaştırmak için açın.",
          };

          const leadCapacityUnits = Math.floor(
            validHours(lead, item.custom ? Date.now() : demoTime) / item.hoursPerUnit
          );
          const gapUnits = Math.max(0, item.quantity - leadCapacityUnits);

          const bestMatch = candidates
            .map((w) => {
              const evalInput: StressScenarioInput = {
                ...baseInput,
                subcontractorUnits: gapUnits > 0 ? gapUnits : 0,
                selectedPartnerId: w.id,
              };
              const res = evaluateOrderDecision(item, lead, w, evalInput);
              return { workshop: w, plan: res.sharedPlan };
            })
            .filter((x) => x.plan.feasibleCapacity && x.plan.netContributionAfterFinanceAndShockTry > 0)
            .sort((a, b) => b.plan.netContributionAfterFinanceAndShockTry - a.plan.netContributionAfterFinanceAndShockTry)[0];

          const isActive = item.id === activeOrderId;
          const SourceIcon = meta.category === "export" ? Globe : Building2;

          return (
            <article key={item.id} className={`panel opportunity-card${isActive ? " opportunity-active" : ""}`}>
              <div className="opportunity-top">
                <span className={`opportunity-tag tag-${meta.category}`}>
                  <SourceIcon size={13} /> {meta.sourceTag}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className="opportunity-deadline">
                    <CalendarClock size={13} /> {meta.deadlineLabel}
                  </span>
                  {item.custom && onDeleteOrder && (
                    <button
                      type="button"
                      className="icon-button"
                      title="Bu yüklenen dosyayı sil"
                      aria-label={`${item.title} kaydını sil`}
                      onClick={() => onDeleteOrder(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              <h3 className="opportunity-title">{item.title}</h3>
              <p className="opportunity-sub">
                <MapPin size={13} /> {meta.location} · {item.code.split(" ")[0]}
              </p>

              <dl className="opportunity-metrics">
                <div>
                  <dt>İhale Tutarı</dt>
                  <dd>{formatMillions(item.totalRevenueTry)}</dd>
                </div>
                <div>
                  <dt>Kapasite Açığınız</dt>
                  <dd>{gapUnits > 0 ? `${formatNumber(gapUnits)} adet` : "Tek başına yeter"}</dd>
                </div>
                <div>
                  <dt>Önerilen Ortakla Net</dt>
                  <dd className={bestMatch ? "text-success" : ""}>
                    {bestMatch ? `+${formatMoney(bestMatch.plan.netContributionAfterFinanceAndShockTry)}` : "Onay bekliyor"}
                  </dd>
                </div>
              </dl>

              <div className="opportunity-match">
                {bestMatch ? (
                  <>
                    <strong>Önerilen Ortak:</strong> {bestMatch.workshop.alias.split(" — ")[0]}{" "}
                    <span>({bestMatch.workshop.region})</span>
                  </>
                ) : (
                  <span>{meta.matchNote}</span>
                )}
              </div>

              <button
                type="button"
                className={isActive ? "primary-button" : "secondary-button"}
                onClick={() =>
                  onSelectOrder(
                    item,
                    bestMatch?.workshop.id,
                    gapUnits > 0 ? gapUnits : undefined
                  )
                }
              >
                {isActive ? "Aktif İhale · Ortakları İncele" : "İhaleyi Seç ve Ortakları Gör"}
                <ArrowRight size={15} />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
