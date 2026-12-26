export const DONUT_PADDING_ANGLE = 2;

export function getDonutLabelPositions(entries, cx, cy, radius) {
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  const padding = entries.length > 1 ? DONUT_PADDING_ANGLE : 0;
  const usableAngle = 360 - entries.length * padding;
  const positions = new Map();
  const sides = { left: [], right: [] };
  let startAngle = 0;

  for (const { name, total: count } of entries) {
    const sweep = (count / total) * usableAngle;
    const angle = -(startAngle + sweep / 2) * Math.PI / 180;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    sides[dx < 0 ? "left" : "right"].push({ name, dx, dy, naturalY: cy + dy * (radius + 8) });
    startAngle += sweep + padding;
  }

  const minY = cy - radius - 10;
  const maxY = cy + radius + 10;
  for (const [side, labels] of Object.entries(sides)) {
    const direction = side === "left" ? -1 : 1;
    const gap = Math.min(15, (maxY - minY) / Math.max(1, labels.length - 1));
    labels.sort((a, b) => a.naturalY - b.naturalY);
    let previousY = minY - gap;
    labels.forEach(({ name, dx, dy, naturalY }, index) => {
      const ceiling = maxY - (labels.length - 1 - index) * gap;
      const y = Math.min(ceiling, Math.max(naturalY, previousY + gap));
      positions.set(name, {
        startX: cx + dx * radius,
        startY: cy + dy * radius,
        elbowX: cx + direction * (radius + 6),
        x: cx + direction * (radius + 12),
        y,
        textAnchor: direction === 1 ? "start" : "end",
      });
      previousY = y;
    });
  }
  return positions;
}
