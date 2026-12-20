"use client";

import { useId } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { formatMoney, formatNumber } from "./decisionPresentation";
import type { StressScenarioInput } from "@/types/domain";

interface RangeControlProps {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  hint?: string;
  onChange: (value: number) => void;
}

export function RangeControl({ label, valueText, value, min, max, step, hint, onChange }: RangeControlProps) {
  const id = useId();
  const fill = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="range-control">
      <div><label htmlFor={id}>{label}</label><output htmlFor={id}>{valueText}</output></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={valueText} aria-describedby={hint ? `${id}-hint` : undefined}
        style={{ backgroundImage: `linear-gradient(to right, var(--accent) ${fill}%, var(--track) ${fill}%)` }}
        onChange={(event) => onChange(Number(event.target.value))} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

interface StressControlsProps {
  input: StressScenarioInput;
  minAdvancePercent: number;
  materialCostIncrease: number;
  deliveryPenalty: number;
  onChange: (next: StressScenarioInput) => void;
}

export function StressControls({ input, minAdvancePercent, materialCostIncrease, deliveryPenalty, onChange }: StressControlsProps) {
  function update(key: "fxOpenExposureEur" | "fxShockTryPerEur" | "advancePercent" | "annualInterestRatePercent" | "materialCostShockPercent" | "collectionDelayDays" | "deliveryDelayDays", value: number) {
    onChange({ ...input, [key]: value });
  }

  const hasShock = input.fxShockTryPerEur > 0 || input.materialCostShockPercent > 0 || input.collectionDelayDays > 0 || input.deliveryDelayDays > 0;

  return (
    <section className="panel stress-panel">
      <div className="panel-heading">
        <div>
          <h2><SlidersHorizontal size={18} /> Koşulları Test Et</h2>
          <p>Avans veya piyasa değişirse kârınız ne olur?</p>
        </div>
        {hasShock && (
          <button className="text-button" type="button" onClick={() => onChange({
            ...input, fxShockTryPerEur: 0, materialCostShockPercent: 0, collectionDelayDays: 0, deliveryDelayDays: 0,
          })}>
            <RotateCcw size={14} /> Sıfırla
          </button>
        )}
      </div>

      {/* 3 Ana Patron Kaydırıcısı */}
      <div className="stress-ranges">
        <RangeControl
          label="Müşteriden Alınan Avans"
          valueText={`%${formatNumber(input.advancePercent)}`}
          value={input.advancePercent}
          min={0}
          max={40}
          step={1}
          hint={`Nakit limitiniz için en az %${formatNumber(minAdvancePercent)} avans gerekir`}
          onChange={(value) => update("advancePercent", value)}
        />
        <RangeControl
          label="Hammadde Zammı Gelirse"
          valueText={`+%${formatNumber(input.materialCostShockPercent)}`}
          value={input.materialCostShockPercent}
          min={0}
          max={25}
          step={5}
          onChange={(value) => update("materialCostShockPercent", value)}
        />
        <RangeControl
          label="Ödeme Gecikirse"
          valueText={`+${input.collectionDelayDays} gün`}
          value={input.collectionDelayDays}
          min={0}
          max={60}
          step={10}
          onChange={(value) => update("collectionDelayDays", value)}
        />
      </div>

      {/* Gelişmiş teknik finans ayarları kapalı akordiyonda */}
      <details className="advanced-box">
        <summary>
          Diğer finans ayarları (Faiz %{formatNumber(input.annualInterestRatePercent)} · Ceza {input.deliveryDelayDays}g)
        </summary>
        <div className="stress-ranges mt-3">
          <RangeControl
            label="Yıllık Finansman / Faiz Oranı"
            valueText={`%${formatNumber(input.annualInterestRatePercent)}`}
            value={input.annualInterestRatePercent}
            min={24}
            max={60}
            step={6}
            onChange={(value) => update("annualInterestRatePercent", value)}
          />
          <RangeControl
            label="Teslimat Gecikmesi (Ceza)"
            valueText={`${input.deliveryDelayDays} gün`}
            value={input.deliveryDelayDays}
            min={0}
            max={20}
            step={5}
            onChange={(value) => update("deliveryDelayDays", value)}
          />
          <RangeControl
            label="Açık Döviz Borcu"
            valueText={`${formatNumber(input.fxOpenExposureEur)} €`}
            value={input.fxOpenExposureEur}
            min={0}
            max={100000}
            step={5000}
            onChange={(value) => update("fxOpenExposureEur", value)}
          />
          <RangeControl
            label="Kur Artışı"
            valueText={`+${input.fxShockTryPerEur} TL/€`}
            value={input.fxShockTryPerEur}
            min={0}
            max={20}
            step={1}
            onChange={(value) => update("fxShockTryPerEur", value)}
          />
        </div>
      </details>

      {hasShock && (
        <p className="panel-note tone-warning">
          {[
            materialCostIncrease > 0 && `Malzeme +${formatMoney(materialCostIncrease)}`,
            input.collectionDelayDays > 0 && `Tahsilat +${input.collectionDelayDays} gün`,
            deliveryPenalty > 0 && `Ceza ${formatMoney(deliveryPenalty)}`,
            input.fxShockTryPerEur > 0 && `Kur +${formatMoney(input.fxShockTryPerEur * input.fxOpenExposureEur)}`,
          ].filter(Boolean).join(" · ")}
        </p>
      )}
    </section>
  );
}
