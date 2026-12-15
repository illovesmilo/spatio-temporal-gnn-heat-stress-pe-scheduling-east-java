import { LANGS, useI18n } from "../i18n";

export function LangToggle() {
  const { lang, setLang } = useI18n();

  return (
    <div
      className="inline-flex items-center rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      role="group"
      aria-label={lang === "en" ? "Language" : "Bahasa"}
    >
      {LANGS.map((id) => {
        const active = lang === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setLang(id)}
            aria-pressed={active}
            className={`rounded-lg px-2 py-1 text-xs font-bold uppercase transition-colors ${
              active
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            {id}
          </button>
        );
      })}
    </div>
  );
}
