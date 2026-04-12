"use client";

import { useState, useEffect } from "react";
import {
  getBirthSizeThresholds,
  classifyBirthSize,
  calcMeasurement,
  type LmsData,
  type Thresholds,
  type BirthSizeCategory,
} from "@/lib/growthCalc";
import BirthSizePlot from "./BirthSizePlot";

// -----------------------------------------------------------------------
// サブコンポーネント
// -----------------------------------------------------------------------

function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-xs text-white/50 mb-1.5">{label}</p>
      <div className="flex gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-4 py-1.5 rounded-full border text-sm transition-colors ${
              value === opt
                ? "border-white/60 bg-white/15 text-white"
                : "border-white/20 bg-white/5 text-white/55 hover:border-white/35"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumInput({
  label,
  value,
  min,
  max,
  step,
  unit,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="block text-xs text-white/50 mb-1">{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
          }}
          className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none transition-colors ${
            disabled
              ? "opacity-40 cursor-not-allowed bg-[#1a1d27] border-white/10 text-white/60"
              : "bg-[#1a1d27] border-white/15 text-white focus:border-white/40"
          }`}
          style={{ colorScheme: "dark" }}
        />
        <span className="text-xs text-white/40 shrink-0">{unit}</span>
      </div>
    </div>
  );
}

function CategoryBadge({ category }: { category: BirthSizeCategory | null }) {
  if (!category) return null;
  const colors: Record<BirthSizeCategory, string> = {
    "HFD/LGA": "bg-pink-500/25 border-pink-400/50 text-pink-200",
    AGA: "bg-white/10 border-white/25 text-white/80",
    LFD: "bg-yellow-400/20 border-yellow-400/45 text-yellow-200",
    SGA: "bg-emerald-400/20 border-emerald-400/45 text-emerald-200",
    "SGA(GH適応)": "bg-emerald-500/30 border-emerald-400/60 text-emerald-100",
    判定不可: "bg-white/8 border-white/20 text-white/50",
  };
  return (
    <span className={`inline-block px-4 py-1 rounded-full border text-sm font-medium ${colors[category]}`}>
      {category}
    </span>
  );
}

function ResultRow({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | null;
  unit?: string;
}) {
  return (
    <div className="flex justify-between items-baseline py-1.5 border-b border-white/8">
      <span className="text-xs text-white/55">{label}</span>
      <span className="text-sm text-white/90 font-mono">
        {value ?? "—"}
        {value && unit ? <span className="text-white/45 text-xs ml-0.5">{unit}</span> : null}
      </span>
    </div>
  );
}

function MeasurementSection({
  label,
  value,
  lms,
  thresholds,
  unit,
  p10Key,
  p90Key,
  m2Key,
}: {
  label: string;
  value: number | null;
  lms: [number | null, number | null, number | null];
  thresholds: Thresholds;
  unit: string;
  p10Key: keyof Thresholds;
  p90Key: keyof Thresholds;
  m2Key: keyof Thresholds;
}) {
  const { z, percentile } = calcMeasurement(lms, value);
  const p10 = thresholds[p10Key] as number | null;
  const p90 = thresholds[p90Key] as number | null;
  const m2 = thresholds[m2Key] as number | null;

  return (
    <div className="rounded-lg bg-white/5 border border-white/10 p-3">
      <p className="text-xs font-semibold text-white/70 mb-2">{label}</p>
      {value !== null ? (
        <>
          <ResultRow label="SD 値" value={z !== null ? `${z >= 0 ? "+" : ""}${z.toFixed(2)}` : null} unit="SD" />
          <ResultRow label="パーセンタイル" value={percentile !== null ? percentile.toFixed(1) : null} unit="%ile" />
        </>
      ) : (
        <p className="text-xs text-white/35 italic">未測定</p>
      )}
      <div className="mt-2 pt-2 border-t border-white/8">
        <p className="text-xs text-white/40 mb-1">基準値</p>
        <ResultRow label="-2SD" value={m2 !== null ? (unit === "g" ? Math.round(m2).toString() : m2.toFixed(1)) : null} unit={unit} />
        <ResultRow label="10%ile" value={p10 !== null ? (unit === "g" ? Math.round(p10).toString() : p10.toFixed(1)) : null} unit={unit} />
        <ResultRow label="90%ile" value={p90 !== null ? (unit === "g" ? Math.round(p90).toString() : p90.toFixed(1)) : null} unit={unit} />
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------
// メインコンポーネント
// -----------------------------------------------------------------------

export default function GrowthCalculator({ lmsData }: { lmsData: LmsData }) {
  const [weeks, setWeeks] = useState(39);
  const [days, setDays] = useState(0);
  const [gender, setGender] = useState<"男児" | "女児">("男児");
  const [parity, setParity] = useState<"初産" | "経産">("初産");

  const [weight, setWeight] = useState(3000);
  const [weightUnknown, setWeightUnknown] = useState(false);
  const [height, setHeight] = useState(50.0);
  const [heightUnknown, setHeightUnknown] = useState(false);
  const [hc, setHc] = useState(33.5);
  const [hcUnknown, setHcUnknown] = useState(false);

  const [thresholds, setThresholds] = useState<Thresholds | null>(null);

  useEffect(() => {
    const t = getBirthSizeThresholds(
      lmsData,
      gender,
      parity === "初産",
      weeks,
      days
    );
    setThresholds(t);
  }, [lmsData, gender, parity, weeks, days]);

  const w = weightUnknown ? null : weight;
  const h = heightUnknown ? null : height;
  const hcVal = hcUnknown ? null : hc;

  const classification = thresholds ? classifyBirthSize(thresholds, w, h) : null;

  return (
    <div className="space-y-6">
      {/* --- 入力フォーム --- */}
      <section className="rounded-xl bg-white/5 border border-white/10 p-5 space-y-5">
        <h2 className="text-sm font-semibold text-white/70">入力</h2>

        {/* 週数・日数 */}
        <div className="grid grid-cols-2 gap-3">
          <NumInput label="在胎週数" value={weeks} min={20} max={42} step={1} unit="週" onChange={setWeeks} />
          <NumInput label="在胎日数" value={days} min={0} max={6} step={1} unit="日" onChange={setDays} />
        </div>

        {/* 性別・出生順位 */}
        <div className="grid grid-cols-2 gap-4">
          <PillGroup label="性別" options={["男児", "女児"] as const} value={gender} onChange={setGender} />
          <PillGroup label="出生順位" options={["初産", "経産"] as const} value={parity} onChange={setParity} />
        </div>

        {/* 体重 */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <NumInput label="出生体重" value={weight} min={500} max={6000} step={1} unit="g" disabled={weightUnknown} onChange={setWeight} />
            <label className="flex items-center gap-1.5 mt-5 cursor-pointer shrink-0">
              <input type="checkbox" checked={weightUnknown} onChange={(e) => setWeightUnknown(e.target.checked)} className="rounded" />
              <span className="text-xs text-white/45">未測定</span>
            </label>
          </div>
        </div>

        {/* 身長 */}
        <div className="flex items-center gap-2">
          <NumInput label="出生身長" value={height} min={20} max={70} step={0.1} unit="cm" disabled={heightUnknown} onChange={setHeight} />
          <label className="flex items-center gap-1.5 mt-5 cursor-pointer shrink-0">
            <input type="checkbox" checked={heightUnknown} onChange={(e) => setHeightUnknown(e.target.checked)} className="rounded" />
            <span className="text-xs text-white/45">未測定</span>
          </label>
        </div>

        {/* 頭囲 */}
        <div className="flex items-center gap-2">
          <NumInput label="出生頭囲" value={hc} min={15} max={45} step={0.1} unit="cm" disabled={hcUnknown} onChange={setHc} />
          <label className="flex items-center gap-1.5 mt-5 cursor-pointer shrink-0">
            <input type="checkbox" checked={hcUnknown} onChange={(e) => setHcUnknown(e.target.checked)} className="rounded" />
            <span className="text-xs text-white/45">未測定</span>
          </label>
        </div>
      </section>

      {/* --- 判定結果 --- */}
      {thresholds && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-white/70">判定結果</h2>
            {classification && <CategoryBadge category={classification.category} />}
          </div>
          <p className="text-xs text-white/40">
            {gender} / {parity} / 在胎{weeks}週{days}日
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <MeasurementSection
              label="体重"
              value={w}
              lms={thresholds.weight_lms}
              thresholds={thresholds}
              unit="g"
              p10Key="weight_p10_g"
              p90Key="weight_p90_g"
              m2Key="weight_minus2sd_g"
            />
            <MeasurementSection
              label="身長"
              value={h}
              lms={thresholds.height_lms}
              thresholds={thresholds}
              unit="cm"
              p10Key="height_p10_cm"
              p90Key="height_p90_cm"
              m2Key="height_minus2sd_cm"
            />
            <MeasurementSection
              label="頭囲"
              value={hcVal}
              lms={thresholds.hc_lms}
              thresholds={thresholds}
              unit="cm"
              p10Key="hc_p10_cm"
              p90Key="hc_p90_cm"
              m2Key="hc_minus2sd_cm"
            />
          </div>

          {/* Birth Size Plane */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <h3 className="text-xs font-semibold text-white/60 mb-3">Birth Size Plane</h3>
            <BirthSizePlot thresholds={thresholds} weight={w} height={h} />
          </div>
        </section>
      )}
    </div>
  );
}
