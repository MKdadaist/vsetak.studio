"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  layoutRatio,
  screenLayout,
  type Screen,
  type Slot,
} from "../screens";
import type { CoverVariant } from "../cases";
import { CaseCover } from "./CaseCover";

// Видео в кейсе: беззвучная петля без панели управления.
// Играет, только пока кадр виден, — остальные слайды листалки стоят на паузе.
export function CaseVideo({
  src,
  alt,
  position,
}: {
  src: string;
  alt?: string;
  position?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // Атрибут muted React проставляет свойством, поэтому автозапуск иногда не стартует.
    node.muted = true;

    let inView = false;
    const sync = () => {
      if (inView && !document.hidden) void node.play().catch(() => {});
      else node.pause();
    };

    const watcher = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      { threshold: 0.2 },
    );
    watcher.observe(node);
    // Во вкладке на фоне браузер ставит видео на паузу — возвращаем воспроизведение.
    document.addEventListener("visibilitychange", sync);

    return () => {
      watcher.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <video
      ref={ref}
      className="case-media"
      src={src}
      style={{ objectPosition: position }}
      aria-label={alt || undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
    />
  );
}

export function SlotMedia({ slot }: { slot: Slot }) {
  const position = slot.focus
    ? `${slot.focus[0]}% ${slot.focus[1]}%`
    : undefined;

  if (slot.kind === "cover") {
    return (
      <CaseCover variant={slot.src as CoverVariant} className="case-media" />
    );
  }
  if (slot.kind === "video") {
    return <CaseVideo src={slot.src} alt={slot.alt} position={position} />;
  }
  if (slot.kind === "embed") {
    return (
      <iframe
        className="case-media"
        src={slot.src}
        title={slot.title ?? "Встроенная страница"}
        loading="lazy"
        allowFullScreen
      />
    );
  }
  return (
    <img
      className="case-media"
      src={slot.src}
      alt={slot.alt ?? ""}
      style={{ objectPosition: position }}
    />
  );
}

// Экран по схеме: сетка слотов с фиксированным отношением сторон,
// которое на сайте ещё и ограничено высотой окна (см. .case-screen).
export function CaseScreen({
  screen,
  className = "case-screen",
  renderSlot,
}: {
  screen: Screen;
  className?: string;
  renderSlot?: (slot: Slot | null, index: number) => ReactNode;
}) {
  const layout = screenLayout(screen);
  const style = {
    "--screen-ratio": layoutRatio(layout),
    gridTemplateColumns: layout.columns,
    gridTemplateRows: layout.rows,
    gridTemplateAreas: layout.areas.map((row) => `"${row}"`).join(" "),
  } as CSSProperties;

  // На телефоне экран с главной широкой ячейкой (16:9 и шире) раскладывается
  // в столбик, остальные (пары, триптихи) остаются рядом.
  const [w, h] = layout.slots[0].ratio;
  const stack = layout.slots.length > 1 && w / h >= 1.7;

  return (
    <div className={className} style={style} data-stack={stack || undefined}>
      {layout.slots.map((def, i) => {
        const slot = screen.slots[i] ?? null;
        return (
          <div
            className={`case-slot${slot ? "" : " is-empty"}`}
            key={`${def.area}-${i}`}
            style={
              {
                gridArea: def.area,
                "--slot-ratio": `${def.ratio[0]} / ${def.ratio[1]}`,
              } as CSSProperties
            }
          >
            {renderSlot
              ? renderSlot(slot, i)
              : slot && <SlotMedia slot={slot} />}
          </div>
        );
      })}
    </div>
  );
}
