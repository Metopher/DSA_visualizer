export default function Controls({
  current, total, playing, speed,
  onPrev, onNext, onSeek, onTogglePlay, onSpeedChange,
}) {
  return (
    <div className="controls">
      <button className="btn btn-icon" onClick={onPrev} disabled={current === 0} aria-label="Previous step">
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>

      <button className="btn btn-play" onClick={onTogglePlay}>
        {playing ? "Pause" : "Play"}
      </button>

      <button className="btn btn-icon" onClick={onNext} disabled={current === total - 1} aria-label="Next step">
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>

      <input
        className="slider"
        type="range"
        min="0"
        max={total - 1}
        value={current}
        onChange={(e) => onSeek(Number(e.target.value))}
      />

      <span className="step-count">
        {current + 1} / {total}
      </span>

      <select className="select" value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))}>
        <option value={1200}>0.5×</option>
        <option value={700}>1×</option>
        <option value={300}>2×</option>
      </select>
    </div>
  );
}
