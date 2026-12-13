import { Stats } from "../fatigueStore";

// Reminder only — never changes recorded events. The driver decides whether to tap Start Rest / Off Duty.
export default function StillOnDutyBanner({ stats, tr, onClick }: { stats: Stats; tr: (k: string) => string; onClick?: () => void }) {
  if (!stats.stillOnDuty) return null;
  const hours = Math.floor(stats.onDutyRunMs / 3600000);
  const cls = "w-full text-start border-2 rounded-2xl px-4 py-3 mb-4 font-bold flex items-center gap-3 bg-amber-500/15 border-amber-500/60 text-amber-200";
  const body = (
    <>
      <span className="text-2xl">⏰</span> {tr("stillOnDuty").replace("{h}", String(hours))}
    </>
  );
  return (
    <div role="alert">
      {onClick
        ? <button type="button" onClick={onClick} className={`tap-big ${cls}`}>{body}</button>
        : <div className={cls}>{body}</div>}
    </div>
  );
}
