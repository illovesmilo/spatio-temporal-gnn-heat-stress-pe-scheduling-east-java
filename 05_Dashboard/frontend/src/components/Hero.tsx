import { CalendarOff } from "lucide-react";
import { FLAG_META, PLAN_LABEL_ID, fmtHour, isSchoolDay, planSentence } from "../lib/flags";
import type { DailyPlan } from "../types";
import { CategoryBadge } from "./CategoryBadge";

export function Hero({ plan }: { plan: DailyPlan | null }) {
  if (!plan) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-slate-500">
          <CalendarOff className="h-5 w-5" aria-hidden="true" />
          <p className="font-medium">Tidak ada rencana untuk pilihan ini.</p>
        </div>
      </section>
    );
  }

  if (!isSchoolDay(plan)) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold">Hari non-sekolah</h2>
        <p className="mt-1 text-slate-600">
          {plan.region_name} · {plan.target_date} bukan hari sekolah (Senin–Jumat), jadi tidak ada rekomendasi PJOK.
          Kondisi panasnya tetap bisa dilihat di peta dan grafik.
        </p>
      </section>
    );
  }

  const meta = FLAG_META[plan.forecast_worst_category] ?? FLAG_META.Green;
  const redText = plan.red_black_hours.length
    ? plan.red_black_hours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
    : "tidak ada";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="p-5" style={{ borderLeft: `10px solid ${meta.color}` }}>
        <div className="flex flex-wrap items-center gap-3">
          <CategoryBadge label={plan.forecast_worst_category} />
          <span className="text-sm font-semibold text-slate-500">
            {PLAN_LABEL_ID[plan.plan_label] ?? plan.plan_label} · aman s.d. {fmtHour(plan.outdoor_until_hour)}
          </span>
        </div>
        <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{planSentence(plan)}</h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Maks WBGT (Safety-first)</dt>
            <dd className="text-lg font-bold">{plan.forecast_max_wbgt_safety_c.toFixed(1)} °C</dd>
          </div>
          <div>
            <dt className="text-slate-500">WBGT Balanced maks</dt>
            <dd className="text-lg font-bold">{plan.forecast_max_wbgt_balanced_c?.toFixed(1) ?? "—"} °C</dd>
          </div>
          <div>
            <dt className="text-slate-500">Slot Merah/Hitam</dt>
            <dd className="text-lg font-bold">{redText}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Observasi (arsip)</dt>
            <dd className="text-lg font-bold">
              {plan.observed_max_wbgt_c != null
                ? `${plan.observed_max_wbgt_c.toFixed(1)} °C · ${plan.observed_worst_category ?? ""}`
                : "—"}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          Diterbitkan {plan.issued_at.replace("T", " ").replace("+07:00", " WIB")} · sumber input {plan.input_source} ·
          keputusan memakai Safety-first (Balanced + 1,05 °C)
        </p>
      </div>
    </section>
  );
}
