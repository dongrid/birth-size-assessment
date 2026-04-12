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
      <p className="text-sm text-white/65 mb-1.5">{label}</p>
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

function UnknownPill({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`px-3 py-0.5 rounded-full border text-xs transition-colors ${
        active
          ? "border-white/60 bg-white/15 text-white"
          : "border-white/20 bg-white/5 text-white/50 hover:border-white/35"
      }`}
    >
      未測定
    </button>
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
  badge,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  disabled?: boolean;
  onChange: (v: number) => void;
  badge?: React.ReactNode;
}) {
  const [raw, setRaw] = useState(String(value));

  useEffect(() => {
    setRaw(String(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const str = e.target.value;
    setRaw(str);
    const v = parseFloat(str);
    if (!isNaN(v) && v >= min && v <= max) {
      onChange(v);
    }
  };

  const handleBlur = () => {
    const v = parseFloat(raw);
    if (isNaN(v)) {
      setRaw(String(value));
    } else {
      const clamped = Math.min(max, Math.max(min, v));
      onChange(clamped);
      setRaw(String(clamped));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm text-white/65">{label}</label>
        {badge}
      </div>
      {!disabled && (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            inputMode="decimal"
            value={raw}
            onChange={handleChange}
            onBlur={handleBlur}
            className="w-full rounded-md border px-3 py-2 text-base focus:outline-none transition-colors bg-[#1a1d27] border-white/20 text-white focus:border-white/55"
            style={{ colorScheme: "dark" }}
          />
          <span className="text-sm text-white/55 shrink-0">{unit}</span>
        </div>
      )}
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

function MeasurementSection({
  label,
  value,
  lms,
}: {
  label: string;
  value: number | null;
  lms: [number | null, number | null, number | null];
}) {
  const { z, percentile } = calcMeasurement(lms, value);

  return (
    <div className="rounded-xl bg-white/[6%] border border-white/12 p-4 flex flex-col gap-4">
      <p className="text-xs font-semibold tracking-widest text-white/45 uppercase">{label}</p>

      {value !== null && z !== null ? (
        <div className="space-y-3">
          <div className="flex items-baseline gap-1.5">
            <div className="text-3xl font-bold text-white tabular-nums leading-none">
              {z >= 0 ? "+" : ""}{z.toFixed(2)}
            </div>
            <div className="text-xs text-white/40">SD</div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <div className="text-3xl font-bold text-white tabular-nums leading-none">
              {percentile?.toFixed(1) ?? "—"}
            </div>
            <div className="text-xs text-white/40">%ile</div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-white/35 italic">未測定</p>
      )}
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
    <div className="lg:grid lg:grid-cols-2 lg:gap-6 space-y-5 lg:space-y-0">
      {/* --- 入力フォーム --- */}
      <section className="rounded-xl bg-white/8 border border-white/15 p-4 space-y-4 lg:self-start">
        <h2 className="text-base font-semibold text-white/85">入力</h2>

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
        <NumInput
          label="出生体重" value={weight} min={500} max={6000} step={1} unit="g"
          disabled={weightUnknown} onChange={setWeight}
          badge={<UnknownPill active={weightUnknown} onToggle={() => setWeightUnknown(v => !v)} />}
        />

        {/* 身長 */}
        <NumInput
          label="出生身長" value={height} min={20} max={70} step={0.1} unit="cm"
          disabled={heightUnknown} onChange={setHeight}
          badge={<UnknownPill active={heightUnknown} onToggle={() => setHeightUnknown(v => !v)} />}
        />

        {/* 頭囲 */}
        <NumInput
          label="出生頭囲" value={hc} min={15} max={45} step={0.1} unit="cm"
          disabled={hcUnknown} onChange={setHc}
          badge={<UnknownPill active={hcUnknown} onToggle={() => setHcUnknown(v => !v)} />}
        />
      </section>

      {/* --- 判定結果 --- */}
      {thresholds && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-white/85">判定結果</h2>
            {classification && <CategoryBadge category={classification.category} />}
          </div>
          <p className="text-sm text-white/60">
            {gender} / {parity} / 在胎{weeks}週{days}日
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <MeasurementSection label="体重" value={w} lms={thresholds.weight_lms} />
            <MeasurementSection label="身長" value={h} lms={thresholds.height_lms} />
            <MeasurementSection label="頭囲" value={hcVal} lms={thresholds.hc_lms} />
          </div>

          {/* Birth Size Plane */}
          <div className="rounded-xl bg-white/8 border border-white/15 p-4">
            <h3 className="text-sm font-semibold text-white/75 mb-3">Birth Size Plane</h3>
            <BirthSizePlot thresholds={thresholds} weight={w} height={h} />
          </div>
        </section>
      )}
    </div>
  );
}
