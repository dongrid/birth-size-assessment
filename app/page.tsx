import { promises as fs } from "fs";
import path from "path";
import GrowthCalculator from "./components/GrowthCalculator";
import type { LmsData } from "@/lib/growthCalc";

export default async function Home() {
  const filePath = path.join(process.cwd(), "public", "lms_data.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const lmsData: LmsData = JSON.parse(raw);

  return (
    <main className="min-h-screen bg-[#0f1117] px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-white mb-1">体格指数判定</h1>
        <p className="text-xs text-white/40 mb-6">
          在胎週数・性別・出生順位・体重・身長・頭囲から SD 値・パーセンタイル・分類を判定します
        </p>
        <GrowthCalculator lmsData={lmsData} />
      </div>
    </main>
  );
}
