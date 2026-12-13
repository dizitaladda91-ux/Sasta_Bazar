'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readableTextOn } from '../../utils/readableTextOn.js';

export const WHEEL_COLORS = [
  { name: 'Red', hex: '#C62828' },
  { name: 'Maroon', hex: '#7B1E1E' },
  { name: 'Pink', hex: '#E8749A' },
  { name: 'Plum', hex: '#5E1F55' },
  { name: 'Purple', hex: '#6B4A9E' },
  { name: 'Blue', hex: '#2F5DA8' },
  { name: 'Dark green', hex: '#1B5E3B' },
  { name: 'Green', hex: '#2E7D32' },
  { name: 'Yellow', hex: '#D4A82A' },
  { name: 'Orange', hex: '#E07B39' },
  { name: 'Brown', hex: '#5A3A2E' },
  { name: 'Multigrain', hex: '#CDB79E' },
  { name: 'White', hex: '#F4F2EC' },
  { name: 'Black', hex: '#1A2030' }
];

const SIZE = 300;
const C = SIZE / 2;
const R_OUT = 140;
const R_IN = 66;

const polar = (radius, degrees) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(angle), C + radius * Math.sin(angle)];
};

const wedgePath = (start, end) => {
  const [x1, y1] = polar(R_OUT, start);
  const [x2, y2] = polar(R_OUT, end);
  const [x3, y3] = polar(R_IN, end);
  const [x4, y4] = polar(R_IN, start);
  return `M${x1} ${y1} A${R_OUT} ${R_OUT} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${R_IN} ${R_IN} 0 0 0 ${x4} ${y4}Z`;
};

export default function ColorWheelFilter({ colors = WHEEL_COLORS, value = null, onChange }) {
  const n = colors.length;
  const step = n ? 360 / n : 0;
  const wheelRef = useRef(null);
  const drag = useRef(null);
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState(value || null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mediaQuery.matches);
    const handler = (event) => setReduced(event.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const indexAt = useCallback((degrees) => (
    n ? ((Math.round(-degrees / step) % n) + n) % n : -1
  ), [n, step]);

  const select = useCallback((name) => {
    setSelected(name);
    onChange?.(name);
  }, [onChange]);

  const spinTo = (index) => {
    if (index < 0 || !n) return;
    setRotation((current) => {
      const base = -index * step;
      const turns = Math.round((current - base) / 360);
      return base + turns * 360;
    });
  };

  useEffect(() => {
    if ((value || null) === (selected || null)) return;
    setSelected(value || null);
    if (value) spinTo(colors.findIndex((color) => color.name === value));
  // Parent value is the controlled source of truth; spinTo is intentionally omitted.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const angleOf = (event) => {
    const rect = wheelRef.current.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };

  const onPointerDown = (event) => {
    if (!n) return;
    const hit = event.target.closest?.('[data-i]');
    drag.current = {
      last: angleOf(event),
      moved: 0,
      rotation,
      index: hit ? Number(hit.dataset.i) : null
    };
    wheelRef.current.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const onPointerMove = (event) => {
    const currentDrag = drag.current;
    if (!currentDrag || !n) return;
    const now = angleOf(event);
    let delta = now - currentDrag.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    currentDrag.last = now;
    currentDrag.moved += Math.abs(delta);
    currentDrag.rotation += delta;
    setRotation(currentDrag.rotation);
    select(colors[indexAt(currentDrag.rotation)].name);
  };

  const onPointerUp = () => {
    const currentDrag = drag.current;
    drag.current = null;
    setDragging(false);
    if (!currentDrag || !n) return;
    if (currentDrag.moved < 4 && currentDrag.index !== null) {
      spinTo(currentDrag.index);
      select(colors[currentDrag.index].name);
    } else {
      const index = indexAt(currentDrag.rotation);
      spinTo(index);
      if (index >= 0) select(colors[index].name);
    }
  };

  const onKeyDown = (event) => {
    if (!n || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    event.preventDefault();
    const current = selected ? colors.findIndex((color) => color.name === selected) : indexAt(rotation);
    const next = (Math.max(current, 0) + (event.key === 'ArrowRight' ? 1 : -1) + n) % n;
    setRotation((degrees) => degrees - (event.key === 'ArrowRight' ? step : -step));
    select(colors[next].name);
  };

  const active = selected ? colors.find((color) => color.name === selected) : null;
  const still = dragging || reduced;

  return (
    <div className="select-none">
      <p className="mb-2 text-sm font-semibold text-sasta-heading">Colour</p>

      <div className="relative mx-auto" style={{ width: SIZE, maxWidth: '100%' }}>
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1"
          style={{
            width: 0,
            height: 0,
            borderLeft: '9px solid transparent',
            borderRight: '9px solid transparent',
            borderTop: '16px solid #0F1E36'
          }}
        />

        <svg
          ref={wheelRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="group"
          tabIndex={0}
          aria-label="Colour wheel. Drag, click or use arrow keys to choose a colour."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="block w-full touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sasta-gold"
          style={{ cursor: dragging ? 'grabbing' : 'grab' }}
        >
          <g
            style={{
              transformOrigin: `${C}px ${C}px`,
              transform: `rotate(${rotation}deg)`,
              transition: still ? 'none' : 'transform 650ms cubic-bezier(.2,.9,.25,1.15)'
            }}
          >
            {colors.map((color, index) => {
              const isSelected = active?.name === color.name;
              return (
                <path
                  key={color.name}
                  data-i={index}
                  d={wedgePath(index * step - step / 2, index * step + step / 2)}
                  fill={color.hex}
                  stroke="#FFFDF5"
                  strokeWidth={isSelected ? 0 : 2}
                  style={{
                    transformOrigin: `${C}px ${C}px`,
                    transform: isSelected ? 'scale(1.045)' : 'scale(1)',
                    transition: reduced ? 'none' : 'transform 250ms ease'
                  }}
                />
              );
            })}
          </g>

          <circle
            cx={C}
            cy={C}
            r={R_IN - 6}
            fill={active ? active.hex : '#FFFDF5'}
            stroke="#EDE3B8"
            strokeWidth="2"
            style={{ transition: reduced ? 'none' : 'fill 350ms ease' }}
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="max-w-[90px] text-sm font-semibold leading-tight"
            style={{
              color: active ? readableTextOn(active.hex) : '#1F1F1F',
              transition: reduced ? 'none' : 'color 350ms ease'
            }}
          >
            {active ? active.name : 'All colours'}
          </span>
          {!active && <span className="mt-1 text-[11px] text-sasta-muted">Spin to pick</span>}
        </div>
      </div>

      {active && (
        <button
          type="button"
          onClick={() => select(null)}
          className="mx-auto mt-3 block rounded-full border border-sasta-border px-4 py-1.5 text-xs font-semibold text-sasta-heading hover:bg-sasta-yellow-light"
        >
          Show all colours
        </button>
      )}
    </div>
  );
}
