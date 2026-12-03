import { wan } from '../engine/format'
import type { DiagnosisResult } from '../engine/types'
import { PROCESS_MAP } from '../data/processes'
import { Card, LABEL_META, useUi } from './ui'

const W = 640
const H = 380
const PAD = { l: 56, r: 16, t: 16, b: 40 }

/** 价值-难度矩阵：横轴实施难度，纵轴年化总价值 */
export function ValueMatrix({ result }: { result: DiagnosisResult }) {
  const { openProcess } = useUi()
  const pts = result.processes
  const maxY = Math.max(...pts.map((p) => p.totalValue.value), 1) * 1.15
  const maxX = Math.max(1, ...pts.map((p) => p.difficulty.value)) * 1.05
  const x = (v: number) => PAD.l + (v / maxX) * (W - PAD.l - PAD.r)
  const y = (v: number) => H - PAD.b - (v / maxY) * (H - PAD.t - PAD.b)
  const tx = x(result.thresholds.difficulty)
  const ty = y(result.thresholds.value)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY)

  const quad = (label: string, qx: number, qy: number, anchor: 'start' | 'end') => (
    <text x={qx} y={qy} textAnchor={anchor} className="fill-slate-400 text-[13px] font-semibold">
      {label}
    </text>
  )

  return (
    <Card title="价值-难度矩阵" subtitle="横轴：实施难度 =（1 − 可行性）+ 风险折扣；纵轴：年化总价值（业务损失减少 + 人力节省）。分界线取 10 个环节的中位数">
      <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[520px] sm:min-w-0" role="img" aria-label="价值难度散点图">
        <rect x={PAD.l} y={PAD.t} width={tx - PAD.l} height={ty - PAD.t} className="fill-indigo-50/70" />
        <rect x={tx} y={PAD.t} width={W - PAD.r - tx} height={ty - PAD.t} className="fill-slate-50" />
        <rect x={PAD.l} y={ty} width={tx - PAD.l} height={H - PAD.b - ty} className="fill-slate-50" />
        <rect x={tx} y={ty} width={W - PAD.r - tx} height={H - PAD.b - ty} className="fill-white" />
        {quad('速赢', PAD.l + 8, PAD.t + 18, 'start')}
        {quad('重点投入', W - PAD.r - 8, PAD.t + 18, 'end')}
        {quad('顺手做', PAD.l + 8, H - PAD.b - 8, 'start')}
        {quad('不做', W - PAD.r - 8, H - PAD.b - 8, 'end')}
        <line x1={tx} x2={tx} y1={PAD.t} y2={H - PAD.b} className="stroke-slate-300" strokeDasharray="4 4" />
        <line x1={PAD.l} x2={W - PAD.r} y1={ty} y2={ty} className="stroke-slate-300" strokeDasharray="4 4" />
        <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} className="stroke-slate-400" />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className="stroke-slate-400" />
        {ticks.map((t) => (
          <text key={t} x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="fill-slate-500 text-[11px]">
            {wan(t)}
          </text>
        ))}
        <text x={(W + PAD.l) / 2} y={H - 8} textAnchor="middle" className="fill-slate-500 text-[12px]">
          实施难度 →
        </text>
        <text x={14} y={(H - PAD.b + PAD.t) / 2} textAnchor="middle" transform={`rotate(-90 14 ${(H - PAD.b + PAD.t) / 2})`} className="fill-slate-500 text-[12px]">
          年化总价值 →
        </text>
        {pts.map((p) => {
          const cx = x(p.difficulty.value)
          const cy = y(p.totalValue.value)
          const right = cx > W - 120
          return (
            <g key={p.id} className="cursor-pointer" onClick={() => openProcess(p.id)}>
              <circle cx={cx} cy={cy} r={p.label === 'agent' ? 8 : 6} fill={LABEL_META[p.label].dot} stroke="white" strokeWidth={2} />
              <text x={right ? cx - 11 : cx + 11} y={cy + 4} textAnchor={right ? 'end' : 'start'} className="fill-slate-800 text-[12px] font-medium">
                {PROCESS_MAP[p.id].short}
              </text>
            </g>
          )
        })}
      </svg>
      </div>
    </Card>
  )
}
