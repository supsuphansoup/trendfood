import { ArrowRight, Search, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FoodImage } from "@/components/food-image";
import { restaurantRegions } from "@/data/restaurants";
import type { Food } from "@/lib/foods";
import { cn } from "@/lib/utils";

// 첫 방문자용 사용법. 그림은 실제 화면을 줄인 모형이라 화면 문구가 바뀌면 함께 고친다.

function Photo({ food, className }: { food: Food; className?: string }) {
  return <span className={cn("relative block overflow-hidden rounded-lg bg-secondary", className)}><FoodImage food={food} eager sizes="200px" /></span>;
}

function PickPicture({ foods }: { foods: Food[] }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <span className="flex h-10 items-center justify-between rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground">음식 검색<Search className="size-4 text-foreground" /></span>
      <div className="grid grid-cols-2 gap-3">
        {foods.map((food, i) => (
          <div key={food.slug} className={cn("rounded-lg bg-card p-1.5", i === 0 && "outline-3 outline-primary")}>
            <Photo food={food} className="h-24" />
            <b className="mt-1.5 block truncate px-1 text-sm">{food.name}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function WhyPicture({ food }: { food: Food }) {
  return (
    <div className="grid w-full grid-cols-[2fr_3fr] gap-3 rounded-lg bg-card p-3">
      <Photo food={food} className="min-h-40" />
      <div className="min-w-0 self-center">
        <b className="block truncate text-base">{food.name}</b>
        {food.history && <span className="mt-2 inline-block rounded-full bg-key-bg px-2.5 py-1 text-[13px] font-bold text-key">{food.history.years.at(-1)}년 화제</span>}
        <p className="mt-2 line-clamp-4 text-sm leading-snug text-body">{food.history?.note ?? food.why}</p>
      </div>
    </div>
  );
}

function EatPicture({ food }: { food: Food }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      <div className="rounded-lg bg-card p-1.5">
        <span className="grid h-32 grid-cols-2 gap-1">
          {restaurantRegions.slice(0, 6).map(({ id, name }, i) => (
            <span key={id} className={cn("grid place-items-center rounded-md text-sm font-bold", i === 0 ? "bg-primary text-primary-foreground" : "bg-key-bg text-key")}>{name}</span>
          ))}
        </span>
        <b className="mt-1.5 block px-1 text-sm">음식점</b>
      </div>
      <div className="rounded-lg bg-card p-1.5">
        <Photo food={food} className="h-32" />
        <b className="mt-1.5 block truncate px-1 text-sm">만드는 법</b>
      </div>
    </div>
  );
}

export function HomeGuide({ foods, onClose, onStart }: { foods: Food[]; onClose: () => void; onStart: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    nextButton.current?.focus(); // showModal 은 첫 버튼(닫기)에 초점을 준다.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = previous; };
  }, []);

  // 창이 열린 동안에는 뒤 화면이 초점을 받지 못하므로 먼저 닫고 이동한다.
  const finish = (after: () => void) => { dialog.current?.close(); after(); };

  const pictured = foods.filter((food) => food.imageAvailable);
  const trend = pictured.find((food) => food.history) ?? pictured[0];
  const recipe = pictured.find((food) => (food.kind ?? "recipe") === "recipe" && food !== trend) ?? trend;
  const steps: { title: string; text: string; picture: ReactNode }[] = [
    { title: "뜨는 음식을 구경해요", text: "사진을 누르면 자세히 볼 수 있어요. 찾는 음식이 있으면 위쪽 검색을 써 보세요.", picture: <PickPicture foods={pictured.slice(0, 2)} /> },
    { title: "왜 떴는지 알아봐요", text: "언제, 왜 주목받았는지 참고한 출처와 함께 알려 드려요.", picture: trend && <WhyPicture food={trend} /> },
    { title: "먹으러 가거나, 만들어 봐요", text: "위쪽 ‘음식점’에서 지역별 음식점을 찾아보세요. 레시피가 있는 음식은 집에서 만들 수도 있어요.", picture: recipe && <EatPicture food={recipe} /> },
  ];
  const step = steps[index];
  const last = index === steps.length - 1;

  return (
    <dialog
      ref={dialog}
      aria-label="사용법"
      onCancel={(event) => { event.preventDefault(); finish(onClose); }}
      onClick={(event) => { if (event.target === event.currentTarget) finish(onClose); }}
      className="motion-dialog fixed inset-0 m-auto max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-auto rounded-3xl bg-background p-0 text-foreground backdrop:bg-foreground/60"
    >
      <div className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-muted-foreground tabular-nums"><span className="sr-only">전체 {steps.length}단계 중 </span>{index + 1}<span aria-hidden>/{steps.length}</span></p>
          <button type="button" aria-label="사용법 닫기" onClick={() => finish(onClose)} className="motion-press -mr-2 grid size-11 place-items-center rounded-full hover:bg-muted"><X className="size-5" aria-hidden /></button>
        </div>
        <div aria-hidden inert className="mt-1 flex h-56 items-center rounded-2xl bg-feed-surface p-4">{step.picture}</div>
        <div aria-live="polite" className="mt-5 min-h-28">
          <h2 className="text-xl font-black tracking-[-0.02em]">{step.title}</h2>
          <p className="mt-2 text-base leading-relaxed text-body">{step.text}</p>
        </div>
        <div className="mt-2 flex gap-2">
          {index > 0 && <button type="button" onClick={() => { setIndex(index - 1); if (index === 1) nextButton.current?.focus(); }} className="motion-press min-h-12 rounded-lg border border-line-strong px-5 font-bold">이전</button>}
          <button ref={nextButton} type="button" onClick={() => last ? finish(onStart) : setIndex(index + 1)} className="motion-press flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 font-bold text-primary-foreground">
            {last ? "음식 고르러 가기" : "다음"}{last && <ArrowRight className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
    </dialog>
  );
}
