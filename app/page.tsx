import { promises as fs } from "fs";
import path from "path";
import GrowthCalculator from "./components/GrowthCalculator";
import AppShell from "./components/AppShell";
import type { LmsData } from "@/lib/growthCalc";

export default async function Home() {
  const filePath = path.join(process.cwd(), "public", "lms_data.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const lmsData: LmsData = JSON.parse(raw);

  return (
    <AppShell title="出生時体格評価" maxWidth="6xl">
      <GrowthCalculator lmsData={lmsData} />
    </AppShell>
  );
}
