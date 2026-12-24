import { useEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from '../kit';

interface DragHandlers {
  onLeft: () => void;
  onRight: () => void;
}

/**
 * The card follows the finger sideways; far enough (or quick enough) it flies away and answers.
 * Vertical movement stays with the page. The current pull (0–1) and side are written to the element
 * as `--pull` and `data-side`, so styles can show what letting go would mean.
 */
export function useDrag(ref: RefObject<HTMLElement | null>, enabled: boolean, handlers: DragHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let id: number | null = null;
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let axis: 'x' | 'y' | null = null;

    const reset = () => {
      el.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1)';
      el.style.transform = '';
      el.style.removeProperty('--pull');
      delete el.dataset.side;
      id = null;
      axis = null;
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !e.isPrimary || id !== null) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = e.timeStamp;
      axis = null;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!axis) {
        if (Math.hypot(dx, dy) < 9) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
        if (axis === 'y') {
          id = null;
          return;
        }
        el.setPointerCapture(e.pointerId);
        el.style.transition = 'none';
      }
      el.style.transform = `translateX(${dx}px) rotate(${dx / 45}deg)`;
      el.style.setProperty('--pull', String(Math.min(1, Math.abs(dx) / 100)));
      el.dataset.side = dx > 0 ? 'right' : 'left';
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const speed = dx / Math.max(1, e.timeStamp - t0);
      const far = Math.abs(dx) > Math.min(110, el.clientWidth * 0.3) || (Math.abs(dx) > 45 && Math.abs(speed) > 0.55);
      if (axis !== 'x' || !far) {
        reset();
        return;
      }
      const go = dx > 0 ? latest.current.onRight : latest.current.onLeft;
      id = null;
      if (prefersReducedMotion()) {
        reset();
        go();
        return;
      }
      el.style.transition = 'transform 0.15s ease-in';
      el.style.transform = `translateX(${Math.sign(dx) * (window.innerWidth + 60)}px) rotate(${Math.sign(dx) * 12}deg)`;
      window.setTimeout(go, 130);
    };
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === id) reset();
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
    };
  }, [ref, enabled]);
}
