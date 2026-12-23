"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

const TAP_ZOOM = 2.5;
const MAX_ZOOM = 6;
type View = { scale: number; x: number; y: number };
type Point = { x: number; y: number };

/** Imagen a pantalla completa: tocar acerca o aleja, arrastrar mueve, dos dedos hacen zoom. */
export function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ moved: false, multi: false, start: { x: 0, y: 0 } });

  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      d.close();
    };
  }, []);

  /** No deja que la imagen se salga de la pantalla. */
  function clamp(v: View): View {
    const box = stage.current!.getBoundingClientRect();
    const i = img.current!;
    const fit = Math.min(box.width / (i.naturalWidth || 1), box.height / (i.naturalHeight || 1));
    const maxX = Math.max(0, (i.naturalWidth * fit * v.scale - box.width) / 2);
    const maxY = Math.max(0, (i.naturalHeight * fit * v.scale - box.height) / 2);
    return {
      scale: v.scale,
      x: Math.max(-maxX, Math.min(maxX, v.x)),
      y: Math.max(-maxY, Math.min(maxY, v.y)),
    };
  }

  /** Cambia el zoom dejando fijo el punto indicado. */
  function zoomAt(client: Point, next: (scale: number) => number) {
    const box = stage.current!.getBoundingClientRect();
    const px = client.x - box.left - box.width / 2;
    const py = client.y - box.top - box.height / 2;
    setView((v) => {
      const scale = Math.max(1, Math.min(MAX_ZOOM, next(v.scale)));
      const k = scale / v.scale;
      return clamp({ scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
    });
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 0) gesture.current = { moved: false, multi: false, start: point };
    else gesture.current.multi = true;
    pointers.current.set(e.pointerId, point);
    setDragging(true);
  }

  function onPointerMove(e: PointerEvent) {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    if (other) {
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      const is = Math.hypot(now.x - other.x, now.y - other.y);
      if (was > 0) zoomAt({ x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 }, (s) => (s * is) / was);
      return;
    }
    const g = gesture.current;
    if (!g.moved && Math.hypot(now.x - g.start.x, now.y - g.start.y) < 8) {
      pointers.current.set(e.pointerId, before);
      return;
    }
    g.moved = true;
    setView((v) => clamp({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
  }

  function onPointerEnd(e: PointerEvent) {
    if (!pointers.current.delete(e.pointerId) || pointers.current.size) return;
    setDragging(false);
    if (e.type === "pointerup" && !gesture.current.moved && !gesture.current.multi) {
      zoomAt({ x: e.clientX, y: e.clientY }, (s) => (s > 1 ? 1 : TAP_ZOOM));
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Imagen de ${alt}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black"
    >
      <div
        ref={stage}
        data-testid="visor"
        data-scale={view.scale}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onWheel={(e) => zoomAt({ x: e.clientX, y: e.clientY }, (s) => s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))}
        className={`absolute inset-0 touch-none select-none ${
          view.scale === 1 ? "cursor-zoom-in" : dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={img}
          src={src}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          className={`size-full object-contain ${dragging ? "" : "transition-transform duration-150"}`}
        />
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar imagen"
        className="absolute top-3 right-3 flex size-14 items-center justify-center rounded-full bg-black/70 text-white ring-2 ring-white/60 hover:bg-black"
      >
        <svg viewBox="0 0 24 24" className="size-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
      {view.scale === 1 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center">
          <span className="rounded-full bg-black/70 px-4 py-2 text-base text-white">Toca para acercar y arrastra para mover</span>
        </p>
      )}
    </dialog>
  );
}
