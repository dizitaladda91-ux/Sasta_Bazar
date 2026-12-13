const SIZE = 300;
const CENTER = SIZE / 2;
const OUTER_RADIUS = 140;
const INNER_RADIUS = 66;

const polar = (radius, degrees) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
};

export function wedgePath(start, end) {
  if (Math.abs(end - start) >= 360) {
    return `M${CENTER} ${CENTER - OUTER_RADIUS} A${OUTER_RADIUS} ${OUTER_RADIUS} 0 1 1 ${CENTER} ${CENTER + OUTER_RADIUS} A${OUTER_RADIUS} ${OUTER_RADIUS} 0 1 1 ${CENTER} ${CENTER - OUTER_RADIUS} L${CENTER} ${CENTER - INNER_RADIUS} A${INNER_RADIUS} ${INNER_RADIUS} 0 1 0 ${CENTER} ${CENTER + INNER_RADIUS} A${INNER_RADIUS} ${INNER_RADIUS} 0 1 0 ${CENTER} ${CENTER - INNER_RADIUS}Z`;
  }
  const [x1, y1] = polar(OUTER_RADIUS, start);
  const [x2, y2] = polar(OUTER_RADIUS, end);
  const [x3, y3] = polar(INNER_RADIUS, end);
  const [x4, y4] = polar(INNER_RADIUS, start);
  const largeArc = Math.abs(end - start) > 180 ? 1 : 0;
  return `M${x1} ${y1} A${OUTER_RADIUS} ${OUTER_RADIUS} 0 ${largeArc} 1 ${x2} ${y2} L${x3} ${y3} A${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArc} 0 ${x4} ${y4}Z`;
}
