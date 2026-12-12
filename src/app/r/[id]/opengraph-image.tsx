import { ImageResponse } from "next/og";
import { evaluateWorkload } from "@/lib/cost-engine";
import { money } from "@/lib/format";
import { REPORT_ID } from "@/lib/report-share";
import { getReport } from "@/lib/report-store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A BillMeter LLM cost audit";

export default async function OpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = REPORT_ID.test(id) ? await getReport(id) : null;
  const totals = payload ? evaluateWorkload(payload.lines).totals : null;

  const today = totals ? money(totals.currentMonthlyCost) : "$2,880";
  const after = totals ? money(totals.optimizedMonthlyCost) : "$66.14";
  const year = totals ? money(totals.annualSavings) : "$33,766";
  const workloads = payload ? payload.lines.length : 2;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#08090B",
          color: "#F5F3EF",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 18, height: 18, borderRadius: 999, background: "#FFC900" }} />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>BillMeter</div>
          <div style={{ fontSize: 26, color: "#8C8F96" }}>by Meterline</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: -1.5 }}>Here is the gap.</div>
          <div style={{ display: "flex", gap: 72 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 22, color: "#8C8F96", letterSpacing: 2 }}>TODAY</div>
              <div style={{ fontSize: 62, fontWeight: 700 }}>{today}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 22, color: "#8C8F96", letterSpacing: 2 }}>WITH THE LEVERS</div>
              <div style={{ fontSize: 62, fontWeight: 700 }}>{after}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 22, color: "#8C8F96", letterSpacing: 2 }}>A YEAR</div>
              <div style={{ fontSize: 62, fontWeight: 700, color: "#FFC900" }}>{year}</div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#8C8F96" }}>
          <div style={{ display: "flex", gap: 6 }}>
            <span>{workloads}</span>
            <span>workload{workloads > 1 ? "s" : ""} · 17 models · 6 providers</span>
          </div>
          <div>List prices, no markup</div>
        </div>
      </div>
    ),
    size,
  );
}
