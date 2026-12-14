import { Check, Droplets, Home, TriangleAlert } from "lucide-react";
import { FLAG_META } from "../lib/flags";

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

export function CategoryBadge({ label }: { label: string }) {
  const meta = FLAG_META[label] ?? FLAG_META.Green;
  const darkText = label === "Yellow";
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold text-white"
      style={{ backgroundColor: meta.color, color: darkText ? "#1f2937" : "#ffffff" }}
    >
      <CategoryIcon label={label} />
      {label} · {meta.short}
    </span>
  );
}
