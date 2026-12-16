import { ArrowRight, ArrowUpRight, Check, Heart, Search, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FoodImage } from "@/components/food-image";
import { ingredientName } from "@/data/recipe-tools";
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

function CookPicture({ food }: { food: Food }) {
  return (
    <div className="grid w-full grid-cols-[2fr_3fr] gap-3 rounded-lg bg-card p-3">
      <Photo food={food} className="min-h-40" />
      <div className="min-w-0">
        <b className="block truncate text-base">{food.name}</b>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{food.history?.note ?? food.why}</p>
        <b className="mt-3 block border-t pt-2 text-sm">만드는 법</b>
        <ol className="mt-1.5 grid list-none grid-cols-1 gap-1.5 p-0">
          {food.steps.slice(0, 2).map((step, i) => (
            <li key={step.text} className="flex items-center gap-2 text-[13px]">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
              <span className="truncate">{step.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function ShopPicture({ food }: { food: Food }) {
  const home = food.ingredients.find((item) => item.pantry) ?? food.ingredients[0];
  const buy = food.ingredients.filter((item) => item !== home).slice(0, 2);
  return (
    <div className="grid w-full gap-1.5 rounded-lg bg-card p-3 text-sm">
      {[home, ...buy].map((item) => (
        <span key={item.name} className={cn("flex h-10 items-center gap-2.5 rounded-lg px-3", item === home ? "border border-dashed border-line-strong text-muted-foreground" : "bg-muted")}>
          <span className={cn("grid size-5 shrink-0 place-items-center rounded-sm", item === home ? "border border-input" : "bg-primary text-primary-foreground")}>{item !== home && <Check className="size-4" />}</span>
          <span className="truncate">{ingredientName(item.name)}</span>
          {item === home && <span className="ml-auto shrink-0 text-[13px] font-bold">집에 있어요</span>}
        </span>
      ))}
      <span className="mt-1 flex h-10 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 font-bold text-accent-foreground"><ArrowUpRight className="size-4 shrink-0" /><span className="truncate">쿠팡에서 {ingredientName(buy[0].name)} 보기</span></span>
    </div>
  );
}

function SavePicture({ food }: { food: Food }) {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      <div className="relative rounded-lg bg-card p-1.5">
        <Photo food={food} className="h-32" />
        <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-card"><Heart className="size-5 fill-accent text-accent" /></span>
        <b className="mt-1.5 block truncate px-1 text-sm">찜한 음식</b>
      </div>
      <div className="rounded-lg bg-card p-1.5">
        <span className="grid h-32 grid-cols-2 gap-1">
          {restaurantRegions.slice(0, 6).map(({ id, name }, i) => (
            <span key={id} className={cn("grid place-items-center rounded-md text-sm font-bold", i === 0 ? "bg-primary text-primary-foreground" : "bg-key-bg text-key")}>{name}</span>
          ))}
        </span>
        <b className="mt-1.5 block px-1 text-sm">음식점</b>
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
  const recipe = pictured.find((food) => (food.kind ?? "recipe") === "recipe" && food.ingredients.length >= 3 && food.steps.length >= 2);
  const steps: { title: string; text: string; picture: ReactNode }[] = [
    { title: "끌리는 음식을 골라요", text: "사진을 누르면 자세히 볼 수 있어요. 찾는 음식이 있으면 위쪽 검색을 써 보세요.", picture: <PickPicture foods={pictured.slice(0, 2)} /> },
    ...(recipe ? [
      { title: "왜 유행했는지 보고 따라 만들어요", text: "레시피가 있는 음식은 재료와 만드는 법을 순서대로 알려 드려요.", picture: <CookPicture food={recipe} /> },
      { title: "집에 있는 재료는 빼요", text: "체크를 풀면 ‘집에 있어요’로 기억해요. 남은 재료는 쿠팡에서 하나씩 볼 수 있어요.", picture: <ShopPicture food={recipe} /> },
    ] : []),
    ...(pictured.length ? [{ title: "찜해 두거나, 먹으러 가요", text: "하트를 누르면 ‘찜한 음식’에 모여요. 위쪽 ‘음식점’에서는 지역별 음식점을 볼 수 있어요.", picture: <SavePicture food={pictured[0]} /> }] : []),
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
