import { cn } from "@/lib/utils";

// 애드센스 자리. 높이를 미리 확보해 CLS를 막는다 (docs/spec.md Design의 화면 구성). 승인 전에는 빈 자리 표시만.
// 애드센스 승인 전에는 방문자에게 빈 "광고 자리"를 보이지 않는다(2026-12-12 결정).
// 승인 후 빌드 환경에 NEXT_PUBLIC_ADS_ENABLED=1 을 넣으면 자리를 다시 표시한다.
export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "1";

export function AdSlot({ label, className }: { label: string; className?: string }) {
  if (!ADS_ENABLED) return null;
  return (
    <aside
      aria-label="광고"
      className={cn(
        "flex items-center justify-center rounded-2xl border border-dashed border-line-dashed bg-muted text-[13px] text-muted-foreground",
        className,
      )}
    >
      광고 자리 ({label})
    </aside>
  );
}
