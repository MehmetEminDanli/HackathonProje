import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_ORDERS, SAMPLE_WORKSHOPS } from "../src/data/sampleScenarios.ts";
import { evaluateOrderDecision } from "../src/lib/decisionEngine.ts";

const order = SAMPLE_ORDERS[0]; // 60M TL CNC siparişi
const firmA = SAMPLE_WORKSHOPS[0]; // 600 saat, 40M TL limit
const firmB = SAMPLE_WORKSHOPS[1]; // 420 saat, numune onaylı
const firmC = SAMPLE_WORKSHOPS[2]; // 450 saat, numune onaysız

test("Avans %0 iken 40M TL limit aşılır ve en az 12.5M TL (%20.83) avans istenir", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 0,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "NEGOTIATE_ADVANCE");
  assert.equal(report.sharedPlan.contributionBeforeFinanceTry, 7_500_000);
  assert.equal(report.sharedPlan.peakCashNeedNoAdvanceTry, 52_500_000);
  assert.equal(report.sharedPlan.minimumRequiredAdvanceTry, 12_500_000);
  assert.equal(report.sharedPlan.minimumRequiredAdvancePercent, 20.83);
  assert.equal(report.sharedPlan.exceedsCashLimit, true);
});

test("Avans %25 iken tepe nakit ihtiyacı 37.5M TL olur, faiz 3.18M TL ve net katkı 4.32M TL kalır", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "ACCEPT");
  assert.equal(report.sharedPlan.peakCashNeedWithAdvanceTry, 37_500_000);
  assert.equal(report.sharedPlan.financingCostTry, 3_180_000);
  assert.equal(report.sharedPlan.netContributionAfterFinanceAndShockTry, 4_320_000);
  assert.equal(report.soloPlan.contributionBeforeFinanceTry, 3_500_000);
  assert.equal(report.sustainabilityMetrics.tonKmDeltaPercent, 8);
});

test("Malzeme %10 artar ve tahsilat 30 gün gecikirse -660 bin TL ile REDDET kararı verilir", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 10,
    collectionDelayDays: 30,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "REJECT");
  assert.equal(report.sharedPlan.netContributionAfterFinanceAndShockTry, -660_000);
  assert.equal(report.sharedPlan.exceedsCashLimit, true);
});

test("Numune onayı olmayan aday firma seçildiğinde kalite riski nedeniyle REDDET kararı verilir", () => {
  const report = evaluateOrderDecision(order, firmA, firmC, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmC.id,
  });

  assert.equal(report.status, "REJECT");
  assert.equal(report.sharedPlan.feasibleCapacity, false);
});

const scenario = {
  advancePercent: 25, subcontractorUnits: 400, annualInterestRatePercent: 48,
  materialCostShockPercent: 0, collectionDelayDays: 0, deliveryDelayDays: 0,
  fxOpenExposureEur: 0, fxShockTryPerEur: 0, selectedPartnerId: firmB.id,
};

test("Tek üretici yeterliyse ortağa ihtiyaç yok", () => {
  const small = { ...order, quantity: 500, totalRevenueTry: 30_000_000, materialCostTotalTry: 12_500_000 };
  const result = evaluateOrderDecision(small, firmA, null, { ...scenario, selectedPartnerId: null });
  assert.equal(result.plan, result.soloPlan);
  assert.equal(result.status, "ACCEPT");
  assert.equal(result.sharedPlan.incrementalProcessingCostTry, 0);
  assert.equal(result.sharedPlan.feasibleCapacity, false);
});

test("Ortak yokken ek vardiya teyitsiz", () => {
  assert.equal(evaluateOrderDecision(order, firmA, null, scenario).status, "REJECT");
});

test("Süresi biten vardiya ve farklı revizyon elenir", () => {
  for (const partner of [{ ...firmB, capacityExpiry: "2026-01-01" }, { ...firmB, sampleRevision: "B" }]) {
    assert.equal(evaluateOrderDecision(order, firmA, partner, scenario).status, "REJECT");
  }
});

test("Kritik koşul ekonomiden ayrı izlenir", () => {
  assert.equal(evaluateOrderDecision(order, firmA, firmB, scenario).operationallyReady, false);
  const verified = order.extractedClauses.map(c => ({ ...c, verifiedByHuman: true }));
  assert.equal(evaluateOrderDecision({ ...order, extractedClauses: verified }, firmA, firmB, scenario).operationallyReady, true);
});

test("İzin eksik veya yasak", () => {
  for (const subcontractingAllowed of [false, null]) {
    assert.equal(evaluateOrderDecision({ ...order, subcontractingAllowed }, firmA, firmB, scenario).status, "REJECT");
  }
});

test("Yeni tutar, kısa teslim, vade ve kur maliyeti", () => {
  const changed = { ...order, deliveryDays: 12, paymentAfterAcceptanceDays: 6, unitPriceTry: 65_000, totalRevenueTry: 65_000_000 };
  const result = evaluateOrderDecision(changed, firmA, firmB, { ...scenario, fxOpenExposureEur: 100_000, fxShockTryPerEur: 5 });
  assert.deepEqual(result.plan.timeline.map(p => p.day), [0, 6, 12, 18]);
  assert.equal(result.plan.advanceAmountTry, 16_250_000);
  assert.equal(result.plan.fxShockCostTry, 500_000);
  assert.equal(result.plan.netContributionAfterFinanceAndShockTry, 12_000_000 - result.plan.financingCostTry);
});

test("Tutarsız ve geçersiz değerler reddedilir", () => {
  for (const patch of [{ quantity: 0 }, { unitPriceTry: 1 }, { hoursPerUnit: NaN }, { deliveryDays: -1 }]) {
    assert.throws(() => evaluateOrderDecision({ ...order, ...patch }, firmA, firmB, scenario), RangeError);
  }
  assert.throws(() => evaluateOrderDecision(order, firmA, firmB, { ...scenario, advancePercent: NaN }), RangeError);
});

test("Yerel ortak için güncel kapasite ve siparişe özgü teknik onay aranır", () => {
  const local = { ...firmB, localProfile: true, capacityExpiry: "2099-01-01" };
  assert.equal(evaluateOrderDecision(order, firmA, local, scenario).sharedPlan.feasibleCapacity, false);
  const checked = { ...order, technicalApprovals: [local.id] };
  assert.equal(evaluateOrderDecision(checked, firmA, local, scenario).sharedPlan.feasibleCapacity, true);
  assert.equal(evaluateOrderDecision(checked, firmA, { ...local, capacityExpiry: "2000-01-01" }, scenario).sharedPlan.feasibleCapacity, false);
});
