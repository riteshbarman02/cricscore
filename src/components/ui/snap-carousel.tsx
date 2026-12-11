"use client";

import { Children, useRef, useState, type ReactNode } from "react";

/**
 * A horizontally swipeable row where each card snaps into place and the next one peeks in from the
 * right, with pagination dots underneath (as in the reference design).
 */
export function SnapCarousel({ children, label, itemClass = "w-[86%] max-w-[26rem] sm:w-[24rem]" }: { children: ReactNode; label: string; /** Width classes for each card. */ itemClass?: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const items = Children.toArray(children);

  const onScroll = () => {
    const element = track.current;
    if (!element || element.children.length < 2) return;
    const first = element.children[0] as HTMLElement;
    const second = element.children[1] as HTMLElement;
    const step = second.offsetLeft - first.offsetLeft;
    setActive(Math.min(items.length - 1, Math.max(0, Math.round(element.scrollLeft / step))));
  };

  const goTo = (index: number) => {
    const element = track.current;
    const target = element?.children[index] as HTMLElement | undefined;
    if (element && target) element.scrollTo({ left: target.offsetLeft - (element.children[0] as HTMLElement).offsetLeft, behavior: "smooth" });
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <ul
        ref={track}
        onScroll={onScroll}
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <li key={index} className={`flex flex-none snap-center first:snap-start ${itemClass}`}>
            {item}
          </li>
        ))}
      </ul>
      {items.length > 1 ? (
        <div className="flex justify-center gap-1.5" role="tablist" aria-label={`${label} pages`}>
          {items.map((_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={`Card ${index + 1} of ${items.length}`}
              onClick={() => goTo(index)}
              className="grid size-6 place-items-center"
            >
              <span className={`block rounded-full transition-all ${index === active ? "h-2 w-5 bg-foreground" : "size-2 bg-white/30"}`} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
