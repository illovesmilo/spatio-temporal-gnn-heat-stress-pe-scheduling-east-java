export type TabId = "hari-ini" | "peta" | "mingguan" | "hasil" | "metodologi";

const GROUPS: { label: string; tabs: { id: TabId; label: string }[]; muted?: boolean }[] = [
  {
    label: "Penggunaan PJOK",
    tabs: [
      { id: "hari-ini", label: "Hari Ini" },
      { id: "peta", label: "Peta Jatim" },
      { id: "mingguan", label: "Mingguan" },
    ],
  },
  {
    label: "Bukti & Metodologi",
    muted: true,
    tabs: [
      { id: "hasil", label: "Hasil Uji" },
      { id: "metodologi", label: "Metodologi" },
    ],
  },
];

export function Tabs({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  return (
    <nav className="flex items-end gap-4 overflow-x-auto" aria-label="Bagian dashboard">
      {GROUPS.map((group) => (
        <div key={group.label} className="pb-1">
          <div className="mb-1 px-1 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">{group.label}</div>
          <div className="flex gap-1">
            {group.tabs.map((tab) => {
              const selected = active === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onChange(tab.id)}
                  className={[
                    "rounded-t-lg border-b-4 px-3 py-2 whitespace-nowrap",
                    group.muted ? "text-[13px]" : "text-sm font-semibold",
                    selected
                      ? "border-[#2F5DA8] bg-white font-bold text-slate-900 shadow-sm"
                      : "border-transparent text-slate-500 hover:bg-white/60 hover:text-slate-800",
                  ].join(" ")}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
