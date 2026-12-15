import { Check, Droplets, Home, TriangleAlert } from "lucide-react";
import { useFlags } from "../lib/flags";

const ICONS: Record<string, typeof Check> = {
  Green: Check,
  Yellow: Droplets,
  Red: TriangleAlert,
  Black: Home,
};

export function CategoryIcon({ label, className = "h-4 w-4" }: { label: string; className?: string }) {
  const Icon = ICONS[label] ?? Check;
  return <Icon className={className} aria-hidden="true" />;
}

export function CategoryBadge({ label, withAction = true }: { label: string; withAction?: boolean }) {
  const meta = useFlags().meta(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        label === "Black" ? "ring-1 ring-slate-500/60" : ""
      }`}
      style={{ backgroundColor: meta.color, color: label === "Yellow" ? "#1f2937" : "#ffffff" }}
    >
      <CategoryIcon label={label} className="h-3.5 w-3.5" />
      {meta.name}
      {withAction && <span className="font-semibold opacity-85">· {meta.short}</span>}
    </span>
  );
}
