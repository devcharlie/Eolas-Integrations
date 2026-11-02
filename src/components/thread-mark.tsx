export function ThreadMark({ className = "" }: { className?: string }) {
  return (
    <svg className={`thread-mark ${className}`} viewBox="0 0 120 180" fill="none" aria-hidden="true">
      <path className="thread-stem" d="M60 8V172" />
      <path className="ogham-stroke" d="M60 28H39 M60 39H39 M60 50H39 M60 73H81 M60 84H81 M60 95H81 M60 118H39 M60 129H39 M60 140H39" />
      <circle className="thread-point" cx="60" cy="8" r="3" />
      <circle className="thread-point" cx="60" cy="172" r="3" />
    </svg>
  );
}
