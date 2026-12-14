import { FLAG_META, FLAG_ORDER } from "../lib/flags";
import type { AnyRecord, KpiData, MethodologyData } from "../types";
import { DataTable } from "./DataTable";

const SUBNAV = [
  ["data", "Sumber data"],
  ["graf", "Knowledge graph"],
  ["fitur", "Fitur & split"],
  ["model", "Model & ablasi"],
  ["multiseed", "Multiseed"],
  ["keputusan", "Kalibrasi & keputusan"],
  ["batas", "Keterbatasan"],
] as const;

function Section({ id, title, takeaway, children }: { id: string; title: string; takeaway: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-36 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-bold">{title}</h3>
      <p className="mb-3 text-sm text-slate-600"><strong>Intinya:</strong> {takeaway}</p>
      {children}
    </section>
  );
}

const STATIC = {
  sources: [
    { Sumber: "Open-Meteo Historical Archive (ERA5 seamless)", Isi: "temperature_2m, relative_humidity_2m, wind_speed_10m (m/s), shortwave_radiation; per jam, Asia/Jakarta" },
    { Sumber: "Open-Meteo Elevation API + elevasi_jawa_timur.csv", Isi: "Elevasi 38 kab/kota; koordinat fetch asli" },
    { Sumber: "geoBoundaries ADM2 (BIG/BPS)", Isi: "Poligon administratif untuk graf adjacency & peta" },
    { Sumber: "thermofeel Liljegren", Isi: "WBGT = 0,7·Tnw + 0,2·Tg + 0,1·Ta dari 4 variabel cuaca + geometri matahari" },
    { Sumber: "Cakupan", Isi: "38 wilayah × 96.432 jam (2015–2025) = 3.664.416 region-hours" },
  ],
  features: [
    { Kelompok: "Statik (4)", Fitur: "latitude, longitude, elevation, is_city", Skala: "lat/lon/elev: KG rescaled (cell-6); is_city: tidak diskala" },
    { Kelompok: "Cuaca (5)", Fitur: "temperature_2m, relative_humidity_2m, wind_speed_10m, shortwave_radiation, wbgt_estimation_c", Skala: "Mean/std train 2015–2022 saja" },
    { Kelompok: "Waktu (4)", Fitur: "hour_sin, hour_cos, day_sin, day_cos (leap-aware)", Skala: "Tidak diskala" },
  ],
  splits: [
    { Split: "Train 2015–2022", Window: 70033, Catatan: "Stride 13; early stopping di validasi" },
    { Split: "Validation 2023", Window: 8737, Catatan: "Hull: seleksi model, fit quantile mapping + margin" },
    { Split: "Test 2024–2025", Window: 17521, Catatan: "Evaluasi akhir saja; lookback 72 jam, horizon 24 jam" },
  ],
  decisions: [
    { Langkah: "Balanced", Aturan: "Quantile mapping per wilayah × jam, difit di 2023, dibekukan untuk test" },
    { Langkah: "Safety-first", Aturan: "Balanced + 1,05 °C (margin dipilih F2 terbaik di validasi 2023)" },
    { Langkah: "Cut-off", Aturan: "Slot sekolah Merah/Hitam pertama (Safety-first); 15 = tidak ada sepanjang hari" },
    { Langkah: "Kelas plan", Aturan: "≥15 sepanjang hari · 12–14 sampai siang+ · 10–11 sampai menjelang siang · 8–9 pagi saja · <8 indoor/ringan" },
    { Langkah: "Penerbitan", Aturan: "23:00 WIB malam sebelumnya; jam sekolah 07:00–14:00 (slot per jam), sesi PJOK 2 jam untuk evaluasi P4" },
  ],
  limits: [
    { Batasan: "Transductive", Detail: "38 wilayah yang sama di train & test — hasil tidak berlaku untuk wilayah di luar Jawa Timur" },
    { Batasan: "WBGT estimasi", Detail: "Model Liljegren dari data reanalysis, bukan pengukuran lapangan" },
    { Batasan: "Seed", Detail: "Sebagian besar model 1 seed (42); multiseed 42/123/2024 mencakup A/C/E/F (Dimas)" },
    { Batasan: "Kalender", Detail: "Hari libur tidak dihapus; evaluasi jadwal Senin–Jumat saja" },
    { Batasan: "Live", Detail: "ERA5 bisa lag beberapa hari; mode live memakai stitching archive→forecast dan dilabeli sumbernya" },
    { Batasan: "Hasil test jujur", Detail: "Adjacency-only (B) lebih buruk; C (elevation) seri dengan GRU di test, tapi terpilih dari validasi" },
  ],
};

export function Metodologi({ methodology, kpi }: { methodology: MethodologyData; kpi: KpiData }) {
  const graphRows = Object.entries(methodology.graph_summary).map(([item, value]) => ({ Item: item, Nilai: value })) as AnyRecord[];
  const selected = methodology.selected_config.selected as AnyRecord | undefined;

  return (
    <div className="space-y-4">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Sub-bagian metodologi">
        {SUBNAV.map(([id, label]) => (
          <a key={id} href={`#m-${id}`} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-600 shadow-sm hover:border-slate-400">
            {label}
          </a>
        ))}
      </nav>

      <Section id="m-data" title="1 · Sumber data" takeaway="data cuaca reanalysis per jam untuk 38 wilayah, WBGT dihitung dengan model fisika Liljegren — bukan dari termometer terukur.">
        <DataTable records={STATIC.sources} />
      </Section>

      <Section id="m-graf" title="2 · Ontologi knowledge graph & karakteristik graf" takeaway="graf terhubung tanpa wilayah terisolasi; edge HAS_RISK_LEVEL hanya label (3,66 juta edge), tidak pernah jadi input model — itu yang mencegah kebocoran label.">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={graphRows} caption="Ringkasan graf (graph_summary.json)" columns={["Item", "Nilai"]} />
          <DataTable records={methodology.graph_characteristics} caption="Karakteristik per α (α=0 dipakai model terpilih)" />
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Node <code>Region</code> ×38 + <code>HeatRiskCategory</code> ×4. Edge <code>ADJACENT_TO</code> 72 (termasuk 2 lintas Selat Madura) ·
          <code> SIMILAR_ELEVATION_TO</code> 70 · gabungan berbobot 129. α dituning di validasi; α=0 (hanya elevasi) yang terpilih.
        </p>
      </Section>

      <Section id="m-fitur" title="3 · Fitur, split & standardisasi" takeaway="semua standardisasi dari train saja — tidak ada informasi masa depan yang bocor ke model.">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={STATIC.features} caption="13 fitur model" />
          <DataTable records={STATIC.splits} caption="Split kronologis & window" />
        </div>
      </Section>

      <Section id="m-model" title="4 · Model terpilih & ablasi A–F" takeaway="kontrol E (tanpa edge) dan F (graf random) adalah tesnya: graf elevasi mengalahkan keduanya di validasi, adjacency saja justru lebih buruk.">
        <p className="mb-3 text-sm text-slate-600">
          STGNN α=0 · {selected ? `${String(selected.layers ?? 2)} layer GConvGRU (Chebyshev K=2), hidden ${String(selected.hidden ?? 64)}, lr ${String(selected.lr ?? "0.001")}, seed ${String(selected.seed ?? 42)}` : "2 layer GConvGRU, hidden 64"}.
          Encoder 13→32 ReLU per wilayah-jam yang sama; residual antar-layer + LayerNorm; head MLP 64→32→24; loss MSE; dropout 0,1.
          Validasi MAE terpilih 0,586 °C.
        </p>
        <DataTable records={kpi.ablation_main} caption="Ablasi utama A–F" columns={["ID", "Model", "Edges", "Validation MAE", "Test MAE", "95% interval", "RMSE", "R²", "Macro-F1", "High-risk recall"]} />
        <div className="mt-3">
          <DataTable records={kpi.ablation_secondary} caption="Varian sekunder (LSTM, naive, H32, lr, L loss)" columns={Object.keys(kpi.ablation_secondary[0] ?? {}).slice(0, 7)} />
        </div>
      </Section>

      <Section id="m-multiseed" title="5 · Multiseed & oversmoothing (update Dimas)" takeaway="dengan 3 seed, keunggulan graf elevasi (C) atas kontrol random (F) dan tanpa-edge (E) terkonfirmasi lebih kokoh daripada kesimpulan 1 seed.">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable records={methodology.multiseed.ablation?.multiseed_ablation_summary ?? []} caption="Ringkasan multiseed A/C/E/F" />
          <DataTable records={methodology.multiseed.followup?.multiseed_paired_bootstrap ?? []} caption="Paired bootstrap (follow-up)" />
          <DataTable records={methodology.multiseed.oversmoothing?.oversmoothing_multiseed_summary ?? []} caption="Oversmoothing B1/B2/B3" />
          <DataTable records={methodology.multiseed.followup?.multiseed_all_summary ?? []} caption="Semua 24 run (follow-up)" />
        </div>
      </Section>

      <Section id="m-keputusan" title="6 · Kalibrasi & aturan keputusan PJOK" takeaway="model mentah meremehkan jam terpanas; quantile mapping membetulkannya dan margin keamanan +1,05 °C menukar false alarm dengan jauh lebih sedikit jam Merah yang terlewat.">
        <div className="grid gap-4 lg:grid-cols-2">
          <table className="min-w-full overflow-hidden rounded-xl border border-slate-200 text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="px-3 py-2 text-left">Kategori</th><th className="px-3 py-2 text-left">Rentang WBGT</th><th className="px-3 py-2 text-left">Panduan PJOK</th></tr>
            </thead>
            <tbody>
              {FLAG_ORDER.map((label) => (
                <tr key={label} style={{ backgroundColor: `${FLAG_META[label].color}22` }}>
                  <td className="border-t border-slate-100 px-3 py-2 font-bold">{label}</td>
                  <td className="border-t border-slate-100 px-3 py-2">{FLAG_META[label].range}</td>
                  <td className="border-t border-slate-100 px-3 py-2">{FLAG_META[label].guideline}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <DataTable records={STATIC.decisions} caption="Dari forecast ke keputusan (Safety-first)" columns={["Langkah", "Aturan"]} />
        </div>
      </Section>

      <Section id="m-batas" title="7 · Keterbatasan" takeaway="baca angka-angka di Hasil Uji dengan batasan ini — terutama WBGT estimasi dan kalender libur.">
        <DataTable records={STATIC.limits} columns={["Batasan", "Detail"]} />
      </Section>
    </div>
  );
}
