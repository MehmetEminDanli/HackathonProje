import { useState } from "react";
import type { DecisionReport } from "@/types/domain";
import { formatMoney } from "./decisionPresentation";

export function DecisionExplanation({ report }: { report: DecisionReport }) {
  const plan = report.plan;
  const facts = [
    report.soloPlan.capacityReason,
    report.sharedPlan.feasibleCapacity
      ? report.sharedPlan.capacityReason + " İzin, numune ve kapasite kontrolleri sağlandı."
      : report.sharedPlan.capacityReason,
    `Net katkı ${formatMoney(plan.netContributionAfterFinanceAndShockTry)}. ${plan.exceedsCashLimit
      ? formatMoney(plan.minimumRequiredAdvanceTry - plan.advanceAmountTry) + " ek avans gerekiyor."
      : "Nakit limiti yeterli."}`,
    plan.feasibleCapacity ? report.headline : "Önce teknik engelleri giderin veya üretim dağılımını değiştirin.",
    report.pending.length ? report.pending.join(" · ") : "Açık kritik madde yok.",
  ];
  return <Explanation key={JSON.stringify(facts)} facts={facts} />;
}

function Explanation({ facts }: { facts: string[] }) {
  const [phase, setPhase] = useState<"idle" | "loading" | "rules" | "meta">("idle");
  const [priority, setPriority] = useState([0,1,2,3,4]);
  const labels = ["Tekli üretim", "Seçilen ortak", "Finansman", "Sonraki adım", "İnsan doğrulaması"];
  async function explain() {
    setPhase("loading");
    try {
      const response = await fetch("/api/explain", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true, facts }),
      });
      const data = await response.json();
      if (data.mode === "meta") {
        setPriority(data.priority);
        setPhase("meta");
        return;
      }
    } catch { /* The local explanation stays available. */ }
    setPhase("rules");
  }
  return <section className="panel explanation">
    <div className="panel-heading"><h2>Karar açıklaması</h2>
      <span role="status">{{ idle: "Karar motoru", loading: "Muse Spark 1.3 analiz ediyor…",
        rules: "Meta kullanılamıyor · Kural tabanlı açıklama", meta: "Analiz tamamlandı · Meta Muse Spark 1.3 öncelik sırası" }[phase]}</span>
    </div>
    <dl>{priority.map(i => <div key={i}><dt>{labels[i]}</dt><dd>{facts[i]}</dd></div>)}</dl>
    {phase === "idle" && <div className="tool-row">
      <button className="secondary-button" onClick={explain}>Meta AI (Muse Spark 1.3) ile önceliklendir</button>
      <span>Yalnızca yukarıdaki beş gerekçe paylaşılır.</span>
    </div>}
  </section>;
}
