"use client";

import { useState, useEffect } from "react";
import {
  getBirthSizeThresholds,
  classifyBirthSize,
  classifyAbsoluteBirthWeight,
  calcMeasurement,
  type LmsData,
  type Thresholds,
  type BirthSizeCategory,
  type AbsoluteBirthWeightResult,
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
      <p className="label">{label}</p>
      <div className="seg">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            aria-pressed={value === opt}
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
  required,
  onChange,
}: {
  label: string;
  value: number | null;
  min: number;
  max: number;
  required?: boolean;
  onChange: (v: number | null) => void;
}) {
  const [raw, setRaw] = useState(value === null ? "" : String(value));

  useEffect(() => {
    setRaw(value === null ? "" : String(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const str = e.target.value;
    setRaw(str);

    if (str.trim() === "") {
      if (!required) {
        onChange(null);
      }
      return;
    }

    const v = parseFloat(str);
    if (!isNaN(v) && v >= min && v <= max) {
      onChange(v);
    }
  };

  const handleBlur = () => {
    const normalized = raw.trim();

    if (normalized === "") {
      if (required) {
        setRaw(value === null ? "" : String(value));
      } else {
        onChange(null);
        setRaw("");
      }
      return;
    }

    const v = parseFloat(normalized);
    if (isNaN(v)) {
      setRaw(value === null ? "" : String(value));
      return;
    }

    const clamped = Math.min(max, Math.max(min, v));
    onChange(clamped);
    setRaw(String(clamped));
  };

  return (
    <div>
      <label className="label">{label}</label>
      <input
        type="text"
        inputMode="decimal"
        value={raw}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={required ? undefined : "未測定"}
        className="field"
      />
    </div>
  );
}

function CategoryBadge({ category }: { category: BirthSizeCategory | null }) {
  if (!category) return null;
  const cls = category === "AGA" || category === "判定不可" ? "badge" : "badge-warn";
  return (
    <span className={`${cls} !px-3 !py-1 !text-sm`}>
      {category}
    </span>
  );
}

function AbsoluteWeightBadge({ result }: { result: AbsoluteBirthWeightResult | null }) {
  if (!result) return null;

  return (
    <span className="badge-warn !px-3 !py-1 !text-sm">
      {result.label}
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
    <div className="min-w-0 rounded-md border border-slate-200 dark:border-slate-800 p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3">
      <p className="card-title">{label}</p>

      {value !== null && z !== null ? (
        <div className="space-y-2">
          <div className="flex items-baseline gap-1.5">
            <div className="num-md sm:text-2xl leading-none">
              {z >= 0 ? "+" : ""}{z.toFixed(2)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">SD</div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <div className="num-md sm:text-2xl leading-none">
              {percentile?.toFixed(1) ?? "—"}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">%ile</div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-400 dark:text-slate-500">未測定</p>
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

  const [weight, setWeight] = useState<number | null>(3000);
  const [height, setHeight] = useState<number | null>(50.0);
  const [hc, setHc] = useState<number | null>(33.5);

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

  const classification = thresholds ? classifyBirthSize(thresholds, weight, height) : null;
  const absoluteWeightClassification = classifyAbsoluteBirthWeight(weight);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-5 xl:gap-6">
      {/* --- 入力フォーム --- */}
      <section className="card space-y-4 lg:self-start">

        {/* 週数・日数 */}
        <div className="grid grid-cols-2 gap-3">
          <NumInput
            label="在胎週数 (週)"
            value={weeks}
            min={20}
            max={42}
            required
            onChange={(v) => {
              if (v !== null) setWeeks(v);
            }}
          />
          <NumInput
            label="在胎日数 (日)"
            value={days}
            min={0}
            max={6}
            required
            onChange={(v) => {
              if (v !== null) setDays(v);
            }}
          />
        </div>

        {/* 性別・分娩歴 */}
        <div className="grid grid-cols-2 gap-3 lg:gap-4">
          <PillGroup label="性別" options={["男児", "女児"] as const} value={gender} onChange={setGender} />
          <PillGroup label="分娩歴" options={["初産", "経産"] as const} value={parity} onChange={setParity} />
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <NumInput
            label="出生体重 (g)"
            value={weight}
            min={500}
            max={6000}
            onChange={setWeight}
          />
          <NumInput
            label="出生身長 (cm)"
            value={height}
            min={20}
            max={70}
            onChange={setHeight}
          />
          <NumInput
            label="出生頭囲 (cm)"
            value={hc}
            min={15}
            max={45}
            onChange={setHc}
          />
        </div>
      </section>

      {/* --- 判定結果 --- */}
      {thresholds && (
        <section className="card space-y-4">

          <div className="flex flex-wrap items-center gap-2.5">
            {classification && <CategoryBadge category={classification.category} />}
            <AbsoluteWeightBadge result={absoluteWeightClassification} />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            在胎{weeks}週{days}日 / {gender} / {parity}
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <MeasurementSection label="体重" value={weight} lms={thresholds.weight_lms} />
            <MeasurementSection label="身長" value={height} lms={thresholds.height_lms} />
            <MeasurementSection label="頭囲" value={hc} lms={thresholds.hc_lms} />
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 p-3">
            <BirthSizePlot thresholds={thresholds} weight={weight} height={height} />
          </div>
        </section>
      )}
    </div>
  );
}
