import { describe, it, expect } from 'vitest'
import { parseStrToSvg, parseSvgToComponents } from '@/features/svg'
import { ComponentType } from '@/core/types'

function importComponents(svg: string) {
  const doc = parseStrToSvg(svg)
  return parseSvgToComponents(doc.documentElement as HTMLElement)
}

describe('parseSvgToComponents 的 transform 处理', () => {
  it('translate(0, 800) scale(1, -1) 应正确翻转并平移多边形', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 800) scale(1, -1)">
          <path d="M 0 0 L 100 0 L 100 100 L 0 100 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    expect(comps).toHaveLength(1)
    const comp = comps[0] as any
    expect(comp.type).toBe(ComponentType.Polygon)
    const pts = comp.value.points
    // y' = 800 - y
    expect(pts[0]).toMatchObject({ x: 0, y: 800 })
    expect(pts[2]).toMatchObject({ x: 100, y: 700 })
    expect(comp).toMatchObject({ x: 0, y: 700, w: 100, h: 100 })
  })

  it('curve path（钢笔）在 scale(1, -1) 下控制点同样正确变换', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 800) scale(1, -1)">
          <path d="M 0 0 C 0 100 100 100 100 0 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    expect(comps).toHaveLength(1)
    const comp = comps[0] as any
    expect(comp.type).toBe(ComponentType.Pen)
    const pts = comp.value.points
    expect(pts[0]).toMatchObject({ x: 0, y: 800 })
    expect(pts[1]).toMatchObject({ x: 0, y: 700 })
    expect(pts[3]).toMatchObject({ x: 100, y: 800 })
  })

  it('curve path 的钢笔点应带 type/origin，便于开启编辑模式编辑锚点与控制点', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 0)">
          <path d="M 0 0 C 0 100 100 100 100 0 C 100 200 200 200 200 0 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    expect(comps).toHaveLength(1)
    const pts = (comps[0] as any).value.points as any[]
    // 结构：[anchor, ctrl1, ctrl2, anchor, ctrl1, ctrl2, anchor]
    expect(pts).toHaveLength(7)
    expect(pts[0]).toMatchObject({ type: 'anchor', origin: null })
    expect(pts[1]).toMatchObject({ type: 'control', origin: pts[0].uuid })
    expect(pts[2]).toMatchObject({ type: 'control', origin: pts[3].uuid })
    expect(pts[3]).toMatchObject({ type: 'anchor', origin: null })
    expect(pts[4]).toMatchObject({ type: 'control', origin: pts[3].uuid })
    expect(pts[5]).toMatchObject({ type: 'control', origin: pts[6].uuid })
    expect(pts[6]).toMatchObject({ type: 'anchor', origin: null })
  })

  it('含直线段（L）的 path 也应转换为可编辑的 [anchor, ctrl, ctrl, anchor] 结构', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 0)">
          <path d="M 0 0 L 100 0 C 100 100 0 100 0 0 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    expect(comps).toHaveLength(1)
    const pts = (comps[0] as any).value.points as any[]
    expect(pts).toHaveLength(7)
    expect(pts[0]).toMatchObject({ type: 'anchor' })
    expect(pts[1]).toMatchObject({ type: 'control', x: 0, y: 0, origin: pts[0].uuid })
    expect(pts[2]).toMatchObject({ type: 'control', x: 100, y: 0, origin: pts[3].uuid })
    expect(pts[3]).toMatchObject({ type: 'anchor', x: 100, y: 0 })
    expect(pts[4]).toMatchObject({ type: 'control', origin: pts[3].uuid })
    expect(pts[6]).toMatchObject({ type: 'anchor', x: 0, y: 0 })
  })

  it('仅 translate 时只平移不翻转（回归 1 (5).svg 场景）', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 0)">
          <path d="M 225 462.5 L 245 462.5 L 245 537.5 L 225 537.5 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    const comp = comps[0] as any
    expect(comp.value.points[0]).toMatchObject({ x: 225, y: 462.5 })
    expect(comp).toMatchObject({ x: 225, y: 462.5, w: 20, h: 75 })
  })

  it('嵌套 g 的 transform 应叠加', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 800) scale(1, -1)">
          <g transform="translate(10, 20)">
            <path d="M 0 0 L 100 0 L 100 100 L 0 100 Z" fill="#000"/>
          </g>
        </g>
      </svg>`,
    )
    const comp = comps[0] as any
    const pts = comp.value.points
    // 内层 translate(10,20) 先作用，外层 translate(0,800) scale(1,-1) 后作用
    expect(pts[0]).toMatchObject({ x: 10, y: 780 })
    expect(pts[2]).toMatchObject({ x: 110, y: 680 })
  })

  it('matrix 变换应被解析（等价于 scale(1,-1) 后 translate）', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="matrix(1 0 0 -1 0 800)">
          <path d="M 0 0 L 100 0 L 100 100 L 0 100 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    const comp = comps[0] as any
    expect(comp.value.points[0]).toMatchObject({ x: 0, y: 800 })
    expect(comp).toMatchObject({ x: 0, y: 700, w: 100, h: 100 })
  })

  it('一个 path 含多个子路径（M…Z M…Z）时应逐段生成、无重复且各自独立变换', () => {
    const comps = importComponents(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
        <g transform="translate(0, 800) scale(1, -1)">
          <path d="M 0 0 C 0 50 50 50 50 0 Z M 100 0 C 100 50 150 50 150 0 Z" fill="#000"/>
        </g>
      </svg>`,
    )
    expect(comps).toHaveLength(2)
    // 两个子路径都各自被翻转 + 平移（y' = 800 - y），且无重复
    const first = comps[0] as any
    const second = comps[1] as any
    expect(first.type).toBe(ComponentType.Pen)
    expect(second.type).toBe(ComponentType.Pen)
    expect(first.value.points).not.toBe(second.value.points)
    expect(first.value.points[0]).toMatchObject({ x: 0, y: 800 })
    expect(second.value.points[0]).toMatchObject({ x: 100, y: 800 })
    // 第一个子路径不应被重复变换回原坐标（y 仍应为 800 - y）
    expect(first.value.points[0].y).toBe(800)
  })
})
