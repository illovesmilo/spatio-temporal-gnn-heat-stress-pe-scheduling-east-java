import { useText } from "../i18n";
import { methodologyText } from "../i18n/methodology";
import { FLAG_ORDER, useFlags } from "../lib/flags";
import type { AnyRecord, KpiData, MethodologyData } from "../types";
import { CategoryBadge } from "./CategoryBadge";
import { DataTable } from "./DataTable";
import { Panel } from "./Panel";

function Section({ id, title, takeaway, children }: { id: string; title: string; takeaway: string; children: React.ReactNode }) {
  return (
    <Panel id={id} title={title} className="scroll-mt-40 p-4 sm:p-5">
      <p className="mb-4 border-l-2 border-sky-500 pl-3 text-sm text-slate-700 dark:text-slate-300">{takeaway}</p>
      {children}
    </Panel>
  );
}

export function Metodologi({ methodology, kpi }: { methodology: MethodologyData; kpi: KpiData }) {
  const s = useText(methodologyText);
  const flags = useFlags();
  const { sections, tables } = s;

  const graphRows = Object.entries(methodology.graph_summary).map(([item, value]) => ({ [s.graphItem]: item, [s.graphValue]: value })) as AnyRecord[];
  const selected = methodology.selected_config.selected as AnyRecord | undefined;
  const config = selected
    ? s.modelConfig(String(selected.layers ?? 2), String(selected.hidden ?? 64), String(selected.lr ?? "0.001"), String(selected.seed ?? 42))
    : s.modelFallback;

  return (
    <div className="space-y-4">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label={s.navLabel}>
        {Object.entries(sections).map(([id, { nav }]) => (
          <a
            key={id}
            href={`#m-${id}`}
            className="rounded-lg bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-600 ring-1 ring-slate-200 transition-colors hover:text-slate-900 hover:ring-slate-300 dark:bg-slate-900/80 dark:text-slate-300 dark:ring-slate-800 dark:hover:text-white"
          >
            {nav}
          </a>
        ))}
      </nav>

      <Section id="m-data" {...sections.data}>
        <DataTable records={tables.sources} />
      </Section>

      <Section id="m-graf" {...sections.graf}>
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={graphRows} caption={s.graphSummary} />
          <DataTable records={methodology.graph_characteristics} caption={s.graphAlpha} />
        </div>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {s.graphNodes} <code>Region</code> x38 + <code>HeatRiskCategory</code> x4. {s.graphEdges} <code>ADJACENT_TO</code> {s.graphAdjacent}{" "}
          <code>SIMILAR_ELEVATION_TO</code> {s.graphSimilar}
        </p>
      </Section>

      <Section id="m-fitur" {...sections.fitur}>
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={tables.features} caption={s.featuresCaption} />
          <DataTable records={tables.splits} caption={s.splitsCaption} />
        </div>
      </Section>

      <Section id="m-model" {...sections.model}>
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          STGNN alpha=0, {config}. {s.modelBody}
        </p>
        <DataTable records={kpi.ablation_main} caption={s.ablationMain} columns={["ID", "Model", "Edges", "Validation MAE", "Test MAE", "95% interval", "RMSE", "R²", "Macro-F1", "High-risk recall"]} />
        <div className="mt-3">
          <DataTable records={kpi.ablation_secondary} caption={s.ablationSecondary} columns={Object.keys(kpi.ablation_secondary[0] ?? {}).slice(0, 7)} />
        </div>
      </Section>

      <Section id="m-multiseed" {...sections.multiseed}>
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={methodology.multiseed.ablation?.multiseed_ablation_summary ?? []} caption={s.multiseedSummary} />
          <DataTable records={methodology.multiseed.followup?.multiseed_paired_bootstrap ?? []} caption={s.pairedBootstrap} />
          <DataTable records={methodology.multiseed.oversmoothing?.oversmoothing_multiseed_summary ?? []} caption={s.oversmoothing} />
          <DataTable records={methodology.multiseed.followup?.multiseed_all_summary ?? []} caption={s.allRuns} />
        </div>
      </Section>

      <Section id="m-keputusan" {...sections.keputusan}>
        <div className="grid gap-4 lg:grid-cols-2">
          <ul className="grid gap-2 sm:grid-cols-2">
            {FLAG_ORDER.map((label) => (
              <li key={label} className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge label={label} withAction={false} />
                  <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">{flags.meta(label).range}</span>
                </div>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{flags.meta(label).guideline}</p>
              </li>
            ))}
          </ul>
          <DataTable records={tables.decisions} caption={s.decisionsCaption} />
        </div>
      </Section>

      <Section id="m-batas" {...sections.batas}>
        <DataTable records={tables.limits} />
      </Section>
    </div>
  );
}
