import { useRef, useState } from "react";
import TamCamMascot from "../../components/brand/TamCamMascot";

export default function SlideToStart({ onComplete }) {
  const track = useRef(null);
  const gesture = useRef(null);
  const completed = useRef(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const travel = () => Math.max(1, (track.current?.clientWidth ?? 240) - 56);
  function finish() {
    if (completed.current) return;
    completed.current = true;
    onComplete();
  }
  function release(event, cancelled = false) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!cancelled && current.progress >= 0.9) finish();
    else setProgress(0);
  }
  function handleKey(event) {
    let next;
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); finish(); return; }
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(1, progress + 0.1);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(0, progress - 0.1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 1;
    else return;
    event.preventDefault();
    setProgress(next);
    if (next >= 0.99) finish();
  }
  return <div ref={track} className={`welcome-start ${dragging ? "welcome-start--dragging" : ""}`}>
    <span className="welcome-start-label" aria-hidden="true" style={{ opacity: 1 - progress }}>Kéo để bắt đầu <span>››</span></span>
    <button type="button" role="slider" className="welcome-start-thumb"
      aria-label="Kéo sang phải để bắt đầu" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)} aria-valuetext={`${Math.round(progress * 100)}%. Kéo sang phải hoặc nhấn Enter để vào ứng dụng.`}
      style={{ transform: `translateX(${progress * 184}px)` }} onKeyDown={handleKey}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || completed.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { id: event.pointerId, start: event.clientX, initial: progress, progress };
        setDragging(true);
      }}
      onPointerMove={event => {
        const current = gesture.current;
        if (!current || current.id !== event.pointerId) return;
        current.progress = Math.max(0, Math.min(1, current.initial + (event.clientX - current.start) / travel()));
        setProgress(current.progress);
      }}
      onPointerUp={event => release(event)} onPointerCancel={event => release(event, true)}
      onLostPointerCapture={event => release(event, true)}>
      <TamCamMascot className="welcome-start-mascot" />
    </button>
  </div>;
}
