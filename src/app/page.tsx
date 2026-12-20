"use client";

import { OrderEditor, type Scan } from "@/components/OrderEditor";
import { fields, type Field, type Draft } from "@/lib/rfq";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, Package, Trash2, Wallet } from "lucide-react";
import { ClauseVerifier } from "@/components/ClauseVerifier";
import { DecisionCockpit } from "@/components/DecisionCockpit";
import { formatMillions, formatNumber } from "@/components/decisionPresentation";
import { HandoverSummaryModal } from "@/components/HandoverSummaryModal";
import { PublicTenderNotice } from "@/components/PublicTenderNotice";
import { TenderDiscovery } from "@/components/TenderDiscovery";
import { WorkshopSelector } from "@/components/WorkshopSelector";
import { Actions } from "@/components/DecisionTools";
import { PartnerEditor } from "@/components/PartnerEditor";
import { views, WorkspaceShell, type WorkspaceView } from "@/components/WorkspaceShell";
import { SAMPLE_ORDERS, SAMPLE_WORKSHOPS } from "@/data/sampleScenarios";
import { evaluateOrderDecision } from "@/lib/decisionEngine";
import type { WorkshopPartner, ExtractedClause, OrderRequirement, StressScenarioInput } from "@/types/domain";

const [lead, ...samples] = SAMPLE_WORKSHOPS;

const standardInput: StressScenarioInput = {
  advancePercent: 25,
  subcontractorUnits: 400,
  annualInterestRatePercent: 48,
  materialCostShockPercent: 0,
  collectionDelayDays: 0,
  deliveryDelayDays: 0,
  fxOpenExposureEur: 0,
  fxShockTryPerEur: 0,
  selectedPartnerId: "firm-b",
};

const storageKey = "ortakhat.workspace.v2";
interface Scenario {
  input: StressScenarioInput;
}
interface RecordEntry { id?: string; orderId: string; title?: string; date: string; text: string }

function RecordHistory({ entries, onDelete, onClear }: {
  entries: RecordEntry[];
  onDelete: (entry: RecordEntry) => void;
  onClear: () => void;
}) {
  return (
    <section className="panel record-history">
      <span className="section-kicker">Kayıt geçmişi</span>
      <h2>Karar tutanakları</h2>
      {entries.length ? (
        <div className="record-list">
          <div className="panel-heading">
            <strong>{entries.length} kayıt</strong>
            <button type="button" className="text-button" onClick={onClear}>
              <Trash2 size={14} /> Tümünü sil
            </button>
          </div>
          {entries.map((entry, index) => (
            <div key={entry.id ?? index} className="saved-tutanak-row">
              <details className="saved-tutanak-details">
                <summary>
                  <strong>{entry.title || "Karar Tutanağı"}</strong>
                  <small>{entry.date}</small>
                </summary>
                <p className="saved-tutanak-body">{entry.text}</p>
              </details>
              <button type="button" className="saved-tutanak-delete"
                aria-label={`${entry.title || "Karar Tutanağı"} kaydını sil`} onClick={() => onDelete(entry)}>
                <Trash2 size={15} /> Sil
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-records">
          <Clock3 size={23} />
          <strong>Henüz kayıt yok</strong>
          <p>Kaydettiğiniz tutanaklar bu dosya için tarih sırasıyla burada görünür.</p>
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const [view, setView] = useState<WorkspaceView>("discover");
  const [orders, setOrders] = useState(SAMPLE_ORDERS);
  const [scan, setScan] = useState<Scan | null>(null);
  const [activeOrderId, setActiveOrderId] = useState(SAMPLE_ORDERS[0].id);
  const [showSummary, setShowSummary] = useState(false);
  const [candidates, setCandidates] = useState(samples);
  const [editing, setEditing] = useState<WorkshopPartner | "new" | null>(null);
  const [scenarios, setScenarios] = useState<Record<string, Scenario>>({});
  const [history, setHistory] = useState<RecordEntry[]>([]);
  const [, refreshTime] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => refreshTime(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (!saved.orders?.length || !saved.candidates?.length || !saved.scenarios || !Array.isArray(saved.history)) throw Error();

        const sampleOrderById = new Map(SAMPLE_ORDERS.map((o) => [o.id, o]));
        const savedOrders = saved.orders as OrderRequirement[];
        const savedOrderIds = new Set(savedOrders.map((o) => o.id));
        const refreshedOrders = [
          ...savedOrders.map((o) => {
            if (o.custom) return o;
            const fresh = sampleOrderById.get(o.id);
            return fresh ? { ...fresh, extractedClauses: o.extractedClauses } : o;
          }),
          ...SAMPLE_ORDERS.filter((o) => !savedOrderIds.has(o.id)),
        ];

        const sampleById = new Map(samples.map((w) => [w.id, w]));
        const savedCandidates = saved.candidates as WorkshopPartner[];
        const savedIds = new Set(savedCandidates.map((w) => w.id));
        const refreshedCandidates = [
          ...savedCandidates.map((w) => {
            if (w.localProfile) return w;
            const fresh = sampleById.get(w.id);
            return fresh ? { ...fresh } : w;
          }),
          ...samples.filter((w) => !savedIds.has(w.id)),
        ];

        setOrders(refreshedOrders);
        setCandidates(refreshedCandidates);
        setScenarios(saved.scenarios);
        setActiveOrderId(saved.activeOrderId);
        setHistory(saved.history);
      }
      setReady(true);
    } catch {
      setWarning("Yerel kayıt okunamadı. Değişiklikler yalnızca bu oturumda geçerli.");
    }
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ orders, candidates, scenarios, activeOrderId, history }));
      setWarning("");
    } catch {
      setWarning("Tarayıcı kaydı başarısız. Son değişiklikler yalnızca bu oturumda geçerli.");
    }
  }, [ready, orders, candidates, scenarios, activeOrderId, history]);

  const order = orders.find((item) => item.id === activeOrderId) ?? orders[0];
  const scenario = scenarios[order.id] ?? { input: standardInput };
  const { input } = scenario;
  const partner = candidates.find((item) => item.id === input.selectedPartnerId) ?? null;
  const report = evaluateOrderDecision(order, lead, partner, input);

  function navigate(next: WorkspaceView) {
    setEditing(null);
    setView(next);
    document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function toggleClause(clauseId: string) {
    setOrders((current) => current.map((item) => item.id === order.id ? {
      ...item,
      extractedClauses: item.extractedClauses.map((clause) => clause.id === clauseId
        ? { ...clause, verifiedByHuman: !clause.verifiedByHuman } : clause),
    } : item));
  }

  function verifyAllClauses() {
    setOrders((current) => current.map((item) => item.id === order.id ? {
      ...item,
      extractedClauses: item.extractedClauses.map((clause) => ({ ...clause, verifiedByHuman: true })),
    } : item));
  }

  function approveSelectedTechnical() {
    setOrders((current) => current.map((item) => {
      if (item.id !== order.id) return item;
      const approvals = new Set(item.technicalApprovals ?? []);
      approvals.add(lead.id);
      if (partner) approvals.add(partner.id);
      return { ...item, technicalApprovals: [...approvals] };
    }));
  }

  function replaceClauses(clauses: ExtractedClause[], source: string, draft: Draft, analysisMode = "Manuel giriş") {
    const id = crypto.randomUUID();
    setScan({
      draft,
      order: {
        ...order, analysisMode, evidence: draft, id, code: "S-" + id.slice(0, 6), title: draft.product.value || "Yeni üretim talebi",
        buyerMaskedName: "Belirtilmedi", channel: "private_rfq", publicRules: undefined, rawDocumentText: source, extractedClauses: clauses,
      },
    });
  }

  function newTender() {
    const draft = Object.fromEntries(Object.keys(fields).map((key) => [key, { value: "", quote: "" }])) as Draft;
    replaceClauses((["permission", "paymentAfterAcceptanceDays", "penalty", "toleranceSpec", "sampleRule", "drawingReleaseRule"] as Field[]).map((key) => ({
      id: key, label: fields[key], value: "", sourceQuote: "", sourceRef: "Manuel giriş", severity: "critical", verifiedByHuman: false,
    })), "", draft);
  }

  function editOrder() {
    const values = {
      ...order,
      penalty: order.penaltyRatePerDay * 100,
      permission: order.subcontractingAllowed === null ? "" : order.subcontractingAllowed ? "yes" : "no",
    };
    const draft = Object.fromEntries((Object.keys(fields) as Field[]).map((key) => [key, {
      value: String(values[key] ?? ""), model: order.evidence?.[key]?.model, quote: order.evidence?.[key]?.quote ?? order.extractedClauses.find((c) => c.id === key)?.sourceQuote ?? "",
    }])) as Draft;
    setScan({ order, draft });
  }

  if (scan) {
    return (
      <main className="work-content">
        <OrderEditor
          scan={scan}
          cancel={() => setScan(null)}
          save={(next) => {
            setOrders((current) => [...current.filter((item) => item.id !== next.id), next]);
            setActiveOrderId(next.id);
            const previous = scenarios[next.id]?.input;
            const units = Math.max(0, next.quantity - Math.floor(lead.confirmedAvailableHours / next.hoursPerUnit));
            const updated = {
              ...(previous ?? standardInput),
              subcontractorUnits: previous && next.quantity === order.quantity && next.hoursPerUnit === order.hoursPerUnit ? previous.subcontractorUnits : units,
            };
            setScenarios((current) => ({ ...current, [next.id]: { input: updated } }));
            setScan(null);
            navigate("workshops");
          }}
        />
      </main>
    );
  }

  function changeInput(next: StressScenarioInput) {
    setScenarios((current) => ({ ...current, [order.id]: { input: next } }));
  }

  function selectPartner(id: string) {
    changeInput({ ...input, selectedPartnerId: id });
  }

  function deleteCustomOrder(orderId: string) {
    setOrders((current) => {
      const next = current.filter((item) => item.id !== orderId || !item.custom);
      if (activeOrderId === orderId) {
        setActiveOrderId(next[0]?.id ?? SAMPLE_ORDERS[0].id);
      }
      return next;
    });
  }

  function handleSelectDiscoveredOrder(
    picked: OrderRequirement,
    recommendedPartnerId?: string,
    recommendedUnits?: number
  ) {
    setActiveOrderId(picked.id);
    const existing = scenarios[picked.id]?.input ?? standardInput;
    const nextInput: StressScenarioInput = {
      ...existing,
      ...(recommendedPartnerId ? { selectedPartnerId: recommendedPartnerId } : {}),
      ...(recommendedUnits !== undefined ? { subcontractorUnits: recommendedUnits } : {}),
    };
    setScenarios((current) => ({ ...current, [picked.id]: { input: nextInput } }));
    navigate("workshops");
  }

  const tenderNotice = order.channel === "public_tender"
    ? <PublicTenderNotice order={order} lead={lead} partner={partner} /> : null;

  return (
    <>
      <WorkspaceShell
        view={view}
        onView={navigate}
        order={order}
        orders={orders}
        onOrder={(id) => { setEditing(null); setActiveOrderId(id); }}
        openClauses={report.unverifiedCriticalCount}
        onSummary={() => setShowSummary(true)}
      >
        {/* 1. İHALE FIRSATLARI (Otomatik İhale Önerileri) */}
        {view === "discover" && (
          <TenderDiscovery
            report={report}
            onFinance={() => navigate("cockpit")}
            orders={orders}
            activeOrderId={order.id}
            lead={lead}
            candidates={candidates}
            baseInput={standardInput}
            onSelectOrder={handleSelectDiscoveredOrder}
            onDeleteOrder={deleteCustomOrder}
            onGoUpload={() => navigate("tender")}
          />
        )}

        {/* 2. BELGE YÜKLE */}
        {view === "tender" && (
          <div className="tender-start">
            <div><span className="section-kicker">Belge inceleme</span>
            <h1 id="page-title">Belge yükle</h1>
            <p>Şartname PDF&apos;ini yükleyin ya da metni yapıştırın; sistem şartları çıkarıp uygun üretim ortaklarını ve nakit ihtiyacını hesaplasın.</p></div>
            <section>
              <ClauseVerifier
                standalone
                key={order.id}
                rawDocumentText=""
                isCustomSource={false}
                order={order}
                clauses={[]}
                onToggleVerify={toggleClause}
                onReplaceClauses={replaceClauses}
              />
              <div className="tender-start-actions">
                <button type="button" className="secondary-button" onClick={newTender}>
                  Metin olmadan elle gir
                </button>
                <button type="button" className="secondary-button" onClick={() => navigate("discover")}>
                  İhale fırsatlarına dön <ArrowRight size={15} />
                </button>
              </div>
            </section>
          </div>
        )}

        {view !== "tender" && view !== "discover" && (
          <section className="page-heading" aria-labelledby="page-title">
            <div>
              <span className="section-kicker">{order.code.split(" ")[0]} · {order.custom ? "Yerel dosya" : "Demo dosyası"}</span>
              <h1 id="page-title">{views.find((item) => item.id === view)?.label}</h1>
              <p className="order-title">{order.title}</p>
            </div>
            <dl className="order-facts">
              <div><dt><Package size={14} /> Miktar</dt><dd>{formatNumber(order.quantity)} adet</dd></div>
              <div><dt><Wallet size={14} /> Tutar</dt><dd>{formatMillions(order.totalRevenueTry)}</dd></div>
              <div><dt><CalendarDays size={14} /> Teslim</dt><dd>{order.deliveryDays} gün</dd></div>
              <div><dt><Clock3 size={14} /> Ödeme</dt><dd>Kabul +{order.paymentAfterAcceptanceDays} gün</dd></div>
            </dl>
          </section>
        )}

        {warning && <p role="alert" className="text-risk">{warning}</p>}

        {/* 3. ÜRETİM ORTAKLARI */}
        {view === "workshops" && (
          <>
            {editing ? (
              <PartnerEditor
                profile={editing === "new" ? undefined : editing}
                cancel={() => setEditing(null)}
                save={(profile) => {
                  setCandidates((current) => [...current.filter((w) => w.id !== profile.id), profile]);
                  setOrders((current) => current.map((item) => ({
                    ...item,
                    technicalApprovals: item.technicalApprovals?.filter((id) => id !== profile.id),
                  })));
                  setEditing(null);
                }}
              />
            ) : (
              <div className="tool-row">
                <button type="button" className="primary-button" onClick={() => setEditing("new")}>
                  + Yeni Atölye Ekle
                </button>
                <button type="button" className="secondary-button" onClick={() => navigate("cockpit")}>
                  Kâr ve Nakde Geç <ArrowRight size={15} />
                </button>
              </div>
            )}

            {(order.custom || candidates.some((w) => w.localProfile)) && (
              <section className="panel">
                <div className="tool-row" style={{ justifyContent: "space-between", marginBottom: "8px" }}>
                  <p style={{ margin: 0 }}>
                    <strong>Teknik &amp; Numune Kontrolü:</strong> {order.toleranceSpec} · Rev. {order.revision}
                  </p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      const approvedIds = [lead, ...candidates]
                        .filter((w) => w.sampleApproved && (!order.revision || !w.sampleRevision || w.sampleRevision === order.revision))
                        .map((w) => w.id);
                      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, technicalApprovals: approvedIds } : item));
                    }}
                  >
                    Uygun Tüm Üreticileri Tek Tıkla Onayla
                  </button>
                </div>
                <div className="grid gap-1 sm:grid-cols-2">
                  {[lead, ...candidates].filter((w) => order.custom || w.localProfile).map((w) => (
                    <label key={w.id} className="block text-xs">
                      <input
                        type="checkbox"
                        checked={order.technicalApprovals?.includes(w.id) ?? false}
                        onChange={(event) => {
                          const approvals = new Set(order.technicalApprovals);
                          if (event.target.checked) approvals.add(w.id);
                          else approvals.delete(w.id);
                          setOrders((current) => current.map((item) => item.id === order.id ? { ...item, technicalApprovals: [...approvals] } : item));
                        }}
                      />{" "}
                      {w.alias.split(" — ")[0]} · teknik &amp; numune uygun
                    </label>
                  ))}
                </div>
              </section>
            )}

            <WorkshopSelector
              onEdit={(w) => { setEditing(w); window.scrollTo(0, 0); }}
              onInspectPlan={(partnerId) => { selectPartner(partnerId); navigate("cockpit"); }}
              input={input}
              order={order}
              lead={lead}
              candidates={candidates}
              selectedPartner={partner}
              subcontractorUnits={input.subcontractorUnits}
              report={report}
              onSelectPartner={selectPartner}
              onChangeUnits={(subcontractorUnits) => changeInput({ ...input, subcontractorUnits })}
            />
            {tenderNotice}
          </>
        )}

        {/* 4. KÂR VE NAKİT */}
        {view === "cockpit" && (
          <>
            <DecisionCockpit
              order={order}
              lead={lead}
              partner={partner}
              input={input}
              report={report}
              onChange={changeInput}
              onNavigate={navigate}
            />
            {tenderNotice}
          </>
        )}

        {/* 5. ONAY VE TUTANAK */}
        {view === "clauses" && (
          <>
            <Actions
              key={order.id}
              report={report}
              order={order}
              lead={lead}
              partner={partner}
              navigate={navigate}
              onApproveTechnical={approveSelectedTechnical}
              tools={(
                <div className="tool-row">
                  <button type="button" className="primary-button" onClick={() => setShowSummary(true)}>
                    Karar Tutanağını Aç ve Kaydet
                  </button>
                  <button type="button" className="secondary-button" onClick={newTender}>
                    + Yeni İhale / Sipariş
                  </button>
                  {order.custom && (
                    <button type="button" className="secondary-button" onClick={editOrder}>
                      Sipariş Bilgilerini Düzenle
                    </button>
                  )}
                </div>
              )}
              historyPanel={
                <RecordHistory
                  entries={history.filter(entry => entry.orderId === order.id)}
                  onClear={() => setHistory(current => current.filter(entry => entry.orderId !== order.id))}
                  onDelete={record => setHistory(current => current.filter(entry => entry !== record))}
                />
              }
            >
              <ClauseVerifier
                key={order.id}
                rawDocumentText={order.rawDocumentText}
                isCustomSource={Boolean(order.custom)}
                order={order}
                clauses={order.extractedClauses}
                onToggleVerify={toggleClause}
                onVerifyAll={verifyAllClauses}
                onReplaceClauses={replaceClauses}
              />
            </Actions>
          </>
        )}
      </WorkspaceShell>

      <HandoverSummaryModal
        onSave={(title, text) =>
          setHistory((current) => [
            { id: crypto.randomUUID(), orderId: order.id, title, date: new Date().toLocaleString("tr-TR"), text },
            ...current,
          ])
        }
        open={showSummary}
        onClose={() => setShowSummary(false)}
        order={order}
        lead={lead}
        partner={partner}
        input={input}
        report={report}
      />
    </>
  );
}
