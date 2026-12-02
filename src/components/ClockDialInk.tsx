const tickMarks = Array.from({ length: 11 }, (_, i) => {
  const tick = i + 1;
  const angle = tick * Math.PI / 6;
  const inner = tick % 3 === 0 ? 16 : 19;
  const point = (r: number) => `${(24 + r * Math.sin(angle)).toFixed(2)} ${(24 - r * Math.cos(angle)).toFixed(2)}`;
  return `M${point(21)}L${point(inner)}`;
}).join('');

/** Draw the same face on both the 48-unit model dial and the card thumbnail. */
export function ClockDialInk({ hour }: { hour: number }) {
  return <>
    <path d={tickMarks} fill="none" stroke="var(--puzzle-core)" strokeWidth="1.5" />
    <path className="clock-noon" d="M24 3v5" fill="none" stroke="var(--accent)" strokeWidth="2.6" />
    <path className="clock-hand" d="M24 8l3.2 16.8a3.25 3.25 0 0 1-6.4 0z"
      transform={`rotate(${hour * 30} 24 24)`} fill="var(--puzzle-core)" />
  </>;
}
