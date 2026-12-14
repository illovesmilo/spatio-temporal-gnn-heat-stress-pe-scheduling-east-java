import { FLAG_META, FLAG_ORDER } from "../lib/flags";
import type { AnyRecord, KpiData, MethodologyData } from "../types";
import { CategoryBadge } from "./CategoryBadge";
import { DataTable } from "./DataTable";
import { Panel } from "./Panel";

const SUBNAV = [
  ["data", "Sumber data"],
  ["graf", "Graf"],
  ["fitur", "Fitur"],
  ["model", "Model"],
  ["multiseed", "3 seed"],
  ["keputusan", "Keputusan"],
  ["batas", "Keterbatasan"],
] as const;

function Section({ id, title, takeaway, children }: { id: string; title: string; takeaway: string; children: React.ReactNode }) {
  return (
    <Panel id={id} title={title} className="scroll-mt-40 p-4 sm:p-5">
      <p className="mb-4 border-l-2 border-sky-500 pl-3 text-sm text-slate-700 dark:text-slate-300">{takeaway}</p>
      {children}
    </Panel>
  );
}

const STATIC = {
  sources: [
    { Sumber: "Open-Meteo Historical Archive (ERA5 seamless)", Isi: "temperature_2m, relative_humidity_2m, wind_speed_10m (m/s), shortwave_radiation; per jam, Asia/Jakarta" },
    { Sumber: "Open-Meteo Elevation API + elevasi_jawa_timur.csv", Isi: "Elevasi 38 kab/kota; koordinat fetch asli" },
    { Sumber: "geoBoundaries ADM2 (BIG/BPS)", Isi: "Poligon administratif untuk graf adjacency & peta" },
    { Sumber: "thermofeel Liljegren", Isi: "WBGT = 0,7*Tnw + 0,2*Tg + 0,1*Ta dari 4 variabel cuaca + geometri matahari" },
    { Sumber: "Cakupan", Isi: "38 wilayah x 96.432 jam (2015-2025) = 3.664.416 region-hours" },
  ],
  features: [
    { Kelompok: "Statik (4)", Fitur: "latitude, longitude, elevation, is_city", Skala: "lat/lon/elev: KG rescaled (cell-6); is_city: tidak diskala" },
    { Kelompok: "Cuaca (5)", Fitur: "temperature_2m, relative_humidity_2m, wind_speed_10m, shortwave_radiation, wbgt_estimation_c", Skala: "Mean/std train 2015-2022 saja" },
    { Kelompok: "Waktu (4)", Fitur: "hour_sin, hour_cos, day_sin, day_cos (leap-aware)", Skala: "Tidak diskala" },
  ],
  splits: [
    { Split: "Train 2015-2022", Window: 70033, Catatan: "Stride 13; early stopping di validasi" },
    { Split: "Validation 2023", Window: 8737, Catatan: "Hull: seleksi model, fit quantile mapping + margin" },
    { Split: "Test 2024-2025", Window: 17521, Catatan: "Evaluasi akhir saja; lookback 72 jam, horizon 24 jam" },
  ],
  decisions: [
    { Langkah: "Balanced", Aturan: "Quantile mapping per wilayah x jam, difit di 2023, dibekukan untuk test" },
    { Langkah: "Safety-first", Aturan: "Balanced + 1,05 °C (margin dipilih F2 terbaik di validasi 2023)" },
    { Langkah: "Cut-off", Aturan: "Slot sekolah Merah/Hitam pertama (Safety-first); 15 = tidak ada sepanjang hari" },
    { Langkah: "Kelas plan", Aturan: ">=15 sepanjang hari, 12-14 sampai siang+, 10-11 menjelang siang, 8-9 pagi saja, <8 indoor/ringan" },
    { Langkah: "Penerbitan", Aturan: "23:00 WIB malam sebelumnya; jam sekolah 07:00-14:00 (slot per jam), sesi PJOK 2 jam untuk evaluasi P4" },
  ],
  limits: [
    { Batasan: "Transductive", Detail: "38 wilayah yang sama di train & test; hasil tidak berlaku untuk wilayah di luar Jawa Timur" },
    { Batasan: "WBGT estimasi", Detail: "Model Liljegren dari data reanalysis, bukan pengukuran lapangan" },
    { Batasan: "Seed", Detail: "Sebagian besar model 1 seed (42); multiseed 42/123/2024 mencakup A/C/E/F (Dimas)" },
    { Batasan: "Kalender", Detail: "Hari libur tidak dihapus; evaluasi jadwal Senin-Jumat saja" },
    { Batasan: "Live", Detail: "ERA5 bisa lag beberapa hari; mode live memakai stitching archive->forecast dan dilabeli sumbernya" },
    { Batasan: "Hasil uji apa adanya", Detail: "Adjacency-only (B) lebih buruk; C (elevation) seri dengan GRU di test, tapi terpilih dari validasi" },
  ],
};

export function Metodologi({ methodology, kpi }: { methodology: MethodologyData; kpi: KpiData }) {
  const graphRows = Object.entries(methodology.graph_summary).map(([item, value]) => ({ Item: item, Nilai: value })) as AnyRecord[];
  const selected = methodology.selected_config.selected as AnyRecord | undefined;

  return (
    <div className="space-y-4">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Sub-bagian metodologi">
        {SUBNAV.map(([id, label]) => (
          <a
            key={id}
            href={`#m-${id}`}
            className="rounded-lg bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-600 ring-1 ring-slate-200 transition-colors hover:text-slate-900 hover:ring-slate-300 dark:bg-slate-900/80 dark:text-slate-300 dark:ring-slate-800 dark:hover:text-white"
          >
            {label}
          </a>
        ))}
      </nav>

      <Section id="m-data" title="1. Sumber data" takeaway="Cuaca per jam dari reanalysis ERA5 untuk 38 kab/kota. WBGT-nya dihitung dengan rumus Liljegren, tidak diukur langsung di lapangan.">
        <DataTable records={STATIC.sources} />
      </Section>

      <Section id="m-graf" title="2. Knowledge graph" takeaway="Semua wilayah terhubung, tidak ada yang terisolasi. Edge HAS_RISK_LEVEL (3,66 juta) cuma label dan tidak pernah masuk ke model, jadi tidak ada kebocoran label.">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={graphRows} caption="Ringkasan graf (graph_summary.json)" columns={["Item", "Nilai"]} />
          <DataTable records={methodology.graph_characteristics} caption="Karakteristik per alpha (alpha=0 dipakai model terpilih)" />
        </div>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Node <code>Region</code> x38 + <code>HeatRiskCategory</code> x4. Edge <code>ADJACENT_TO</code> 72 (termasuk 2 lintas Selat Madura),{" "}
          <code>SIMILAR_ELEVATION_TO</code> 70, gabungan berbobot 129. Alpha dituning di validasi; alpha=0 (hanya elevasi) yang terpilih.
        </p>
      </Section>

      <Section id="m-fitur" title="3. Fitur dan pembagian data" takeaway="Mean dan std dihitung dari data train saja, jadi model tidak pernah mengintip data masa depan.">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={STATIC.features} caption="13 fitur model" />
          <DataTable records={STATIC.splits} caption="Split kronologis & window" />
        </div>
      </Section>

      <Section id="m-model" title="4. Model terpilih dan ablasi A-F" takeaway="Dengan 3 seed, graf elevasi (C: 0,6189 ± 0,0009 °C) seri dengan GRU tanpa graf (A) dan tanpa edge (E). Bedanya, C paling stabil antar-seed dan selalu mengalahkan graf acak (F).">
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
          STGNN alpha=0, {selected ? `${String(selected.layers ?? 2)} layer GConvGRU (Chebyshev K=2), hidden ${String(selected.hidden ?? 64)}, lr ${String(selected.lr ?? "0.001")}, seed ${String(selected.seed ?? 42)}` : "2 layer GConvGRU, hidden 64"}.
          Encoder 13-&gt;32 ReLU per wilayah-jam yang sama; residual antar-layer + LayerNorm; head MLP 64-&gt;32-&gt;24; loss MSE; dropout 0,1.
          Validasi MAE terpilih 0,586 °C.
        </p>
        <DataTable records={kpi.ablation_main} caption="Ablasi utama A-F" columns={["ID", "Model", "Edges", "Validation MAE", "Test MAE", "95% interval", "RMSE", "R²", "Macro-F1", "High-risk recall"]} />
        <div className="mt-3">
          <DataTable records={kpi.ablation_secondary} caption="Varian sekunder (LSTM, naive, H32, lr, L loss)" columns={Object.keys(kpi.ablation_secondary[0] ?? {}).slice(0, 7)} />
        </div>
      </Section>

      <Section id="m-multiseed" title="5. Uji 3 seed dan oversmoothing" takeaway="Graf elevasi paling stabil (std 0,0009 °C) dan selalu lebih baik dari graf acak (selisih 0,0130 °C). Dugaan oversmoothing di graf adjacency (B1/B2/B3) tidak terbukti. Satu catatan: model graf sekitar 10x lebih lambat dilatih (36 vs 3,5 detik per epoch).">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={methodology.multiseed.ablation?.multiseed_ablation_summary ?? []} caption="Ringkasan multiseed A/C/E/F" />
          <DataTable records={methodology.multiseed.followup?.multiseed_paired_bootstrap ?? []} caption="Paired bootstrap (follow-up)" />
          <DataTable records={methodology.multiseed.oversmoothing?.oversmoothing_multiseed_summary ?? []} caption="Oversmoothing B1/B2/B3" />
          <DataTable records={methodology.multiseed.followup?.multiseed_all_summary ?? []} caption="Semua 24 run (follow-up)" />
        </div>
      </Section>

      <Section id="m-keputusan" title="6. Dari angka ke keputusan" takeaway="Model mentah meremehkan jam terpanas. Quantile mapping membetulkan biasnya, lalu margin +1,05 °C sengaja menambah alarm palsu supaya jauh lebih sedikit jam merah yang terlewat.">
        <div className="grid gap-4 lg:grid-cols-2">
          <ul className="grid gap-2 sm:grid-cols-2">
            {FLAG_ORDER.map((label) => (
              <li key={label} className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge label={label} withAction={false} />
                  <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">{FLAG_META[label].range}</span>
                </div>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{FLAG_META[label].guideline}</p>
              </li>
            ))}
          </ul>
          <DataTable records={STATIC.decisions} caption="Langkah dari prakiraan ke jadwal" columns={["Langkah", "Aturan"]} />
        </div>
      </Section>

      <Section id="m-batas" title="7. Keterbatasan" takeaway="Baca angka di tab Hasil uji dengan catatan ini, terutama soal WBGT yang dihitung (bukan diukur) dan hari libur yang tidak dibuang.">
        <DataTable records={STATIC.limits} columns={["Batasan", "Detail"]} />
      </Section>
    </div>
  );
}
