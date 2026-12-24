import type { CSSProperties } from 'react';

export function Slider({ id, label, value, text, min = 0, max, step = 1, onChange, className }: { id: string; label: string; value: number; text: string; min?: number; max: number; step?: number; onChange: (v: number) => void; className?: string }) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-semibold text-deep-900">{label}</label>
        <output htmlFor={id} className="num font-bold text-azure-deep">{text}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} className="slider" style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} />
    </div>
  );
}
