import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Run = { started_at: string; finished_at: string | null; ok: boolean | null; summary: Record<string, unknown> };

// 자동 수집을 끈 뒤(2026-12-09) 오래된 실패가 계속 빨간 경고로 남지 않게, 7일이 지난 실패는 숨긴다.
const STALE_FAILURE_MS = 7 * 24 * 60 * 60 * 1000;

const when = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** '사이트에 반영' 버튼 + 마지막 자동 수집 결과 */
export function PublishBar({ db, preparePublish, disabled, hasUnpublishedChanges, publishedByDate }: {
  db: SupabaseClient;
  preparePublish?: () => Promise<void>;
  disabled?: boolean;
  hasUnpublishedChanges?: boolean;
  publishedByDate: Record<string, number>;
}) {
  const [run, setRun] = useState<Run | null>(null);
  const [staleFailure, setStaleFailure] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    db.from("pipeline_runs")
      .select("started_at, finished_at, ok, summary")
      .order("started_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        const latest = (data?.[0] as Run | undefined) ?? null;
        setRun(latest);
        setStaleFailure(latest?.ok === false && Date.now() - new Date(latest.started_at).getTime() > STALE_FAILURE_MS);
      });
  }, [db]);

  async function publish() {
    setPending(true);
    setMessage("");
    try {
      await preparePublish?.();
      const { data, error } = await db.functions.invoke<{ message?: string }>("request-publish", { method: "POST" });
      if (error) {
        const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
        const detail = body?.message ?? "잠시 뒤 다시 눌러 주세요.";
        return setMessage(preparePublish ? `변경은 저장됐지만 배포를 요청하지 못했어요. ${detail}` : body?.message ?? "반영 요청에 실패했어요. 잠시 뒤 다시 눌러 주세요.");
      }
      setMessage(data?.message ?? "반영을 요청했어요. 3~5분 뒤 사이트에 보여요.");
    } catch (error) {
      setMessage(`반영 요청에 실패했어요: ${(error as Error).message}`);
    } finally {
      setPending(false);
    }
  }

  const runText = !run
    ? "자동 수집 기록이 아직 없어요."
    : staleFailure
      ? ""
      : run.ok === false
      ? `자동 수집 실패 (${when(run.started_at)}): ${String(run.summary?.error ?? "원인 미상")}`
      : run.finished_at
        ? `마지막 자동 수집 ${when(run.started_at)} · 새 후보 ${Number(run.summary?.inserted ?? 0)}개`
        : `자동 수집 진행 중 (${when(run.started_at)} 시작)`;
  const publication = run?.summary?.publication as { date?: string; verified?: number; photoWaiting?: number } | undefined;

  return (
    <section aria-label="사이트 반영" className="flex flex-wrap items-center gap-3 rounded-2xl border bg-background p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-base font-bold">고친 내용은 &lsquo;사이트에 반영&rsquo;을 눌러야 방문자에게 보여요.</p>
        {hasUnpublishedChanges && <p className="text-sm font-bold text-accent">사이트에 반영할 변경이 있어요.</p>}
        {runText && (
          <p className={run?.ok === false ? "text-sm font-bold text-destructive" : "text-sm text-muted-foreground"}>
            {runText}
          </p>
        )}
        {run?.ok && publication?.date && typeof publication.verified === "number" && typeof publication.photoWaiting === "number" && (
          <p className="text-sm text-muted-foreground">
            {publication.date} · 원고 검증 {publication.verified}개 · 사진 대기 {publication.photoWaiting}개 · 공개 완료 {publishedByDate[publication.date] ?? 0}개
          </p>
        )}
      </div>
      <Button variant="cta" onClick={publish} disabled={pending || disabled}>
        {pending ? "요청 중…" : "사이트에 반영"}
      </Button>
      <p role="status" className="w-full text-sm font-bold empty:hidden">
        {message}
      </p>
    </section>
  );
}
