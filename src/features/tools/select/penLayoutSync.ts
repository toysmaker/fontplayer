import type { IComponent } from '@/core/types'
import { getBound, getAnchorBound, bakeComponentTransformIntoPoints } from '@/core/utils/math'
import { roundToPrecision } from '@/utils/number'
import { editModeFixedBounds } from './PenSelectTool'

/**
 * 与 plan 前 PenEditPanel 关闭「编辑模式」时相同的 x,y,w,h 计算。
 * 仅在关闭编辑模式时调用；编辑过程中不要改包围盒，否则公式依赖的 w/h 语义会错。
 * 钢笔盒只跟随锚点（忽略控制点），避免控制点外凸把盒宽钉死。
 */
export function computePenLayoutUpdatesFromFixedBounds(
  comp: IComponent,
  fixedBounds: { x: number; y: number; w: number; h: number },
  points: Array<{ x: number; y: number; type?: string }>
): Pick<IComponent, 'x' | 'y' | 'w' | 'h'> | null {
  if (!points || points.length === 0) return null

  const { x: ox, y: oy, w: ow, h: oh } = fixedBounds
  const newRaw = getAnchorBound(points)
  const { x: nx, y: ny, w: nw, h: nh } = newRaw
  const { x, y, w, h } = comp

  if (!(ow > 0 && oh > 0)) return null

  const { rotation, flipX, flipY } = comp
  const r = ((rotation || 0) * Math.PI) / 180
  const cos_r = Math.cos(r)
  const sin_r = Math.sin(r)

  const Mx = (nx + nw / 2 - ox - ow / 2) * w / ow
  const My = (ny + nh / 2 - oy - oh / 2) * h / oh

  const sx = flipX ? (2 * (nx - ox) + (nw - ow)) * w / ow : 0
  const sy = flipY ? (2 * (ny - oy) + (nh - oh)) * h / oh : 0

  const dx = (cos_r - 1) * Mx - sin_r * My - (cos_r * sx - sin_r * sy)
  const dy = sin_r * Mx + (cos_r - 1) * My - (sin_r * sx + cos_r * sy)

  return {
    x: roundToPrecision(x + ((nx - ox) * w) / ow + dx),
    y: roundToPrecision(y + ((ny - oy) * h) / oh + dy),
    w: roundToPrecision((nw * w) / ow),
    h: roundToPrecision((nh * h) / oh),
  }
}

/**
 * 收尾一支钢笔的编辑模式 (与 PenEditPanel 关闭编辑模式的逻辑一致):
 * 按固定参考框归一化 x/y/w/h, 清除固定框缓存, 关闭 editMode。
 *
 * 用于绑定骨架等会"烘焙组件变换"的流程前调用 —— 若钢笔仍处于编辑模式,
 * 其 x/y/w/h 是编辑期的固定参考框而非真实组件盒, 烘焙会把固定框误当
 * 组件变换重映射进 points → 轮廓被拉宽/变形 (绑定前编辑过钢笔则触发)。
 */
export function finalizePenEditMode(comp: any): boolean {
  const penValue = comp?.value as any
  if (!penValue?.editMode) return false
  const uuid = comp.uuid
  const fixedBounds = editModeFixedBounds.get(uuid)
  if (fixedBounds && Array.isArray(penValue.points) && penValue.points.length > 0) {
    const layout = computePenLayoutUpdatesFromFixedBounds(comp as IComponent, fixedBounds, penValue.points)
    if (layout) {
      comp.x = layout.x
      comp.y = layout.y
      comp.w = layout.w
      comp.h = layout.h
    }
  }
  editModeFixedBounds.delete(uuid)
  penValue.editMode = false
  return true
}

/** 收尾字形中所有处于编辑模式的钢笔组件 */
export function finalizePenEditModeForGlyph(g: any): void {
  if (!g?.components) return
  for (const c of g.components) {
    if (c?.type === 'pen') finalizePenEditMode(c)
  }
}

/**
 * 烘焙钢笔组件的组件级变换（x/y/w/h/rotation/flip）进 points，并把组件盒归一化为
 * 新 points 的包围盒、rotation/flip 归零。
 *
 * 目标：让钢笔组件的 points 始终是「字形绝对坐标」，组件盒始终 = getBound(points)，
 * 彻底消除「原始点空间 + 组件变换」双坐标系在编辑锚点后退出/重进时包围盒跳变的坑。
 *
 * 渲染器语义（与 bakeComponentTransformIntoPoints 对齐）：
 *   transformPoints(points, {x,y,w,h,rotation:0,flip}) → 绕放置中心旋转 rotation
 * 烘焙后组件旋转/翻转归零、盒=新 points 包围盒，视觉位置与烘焙前完全一致。
 */
export function bakePenTransform(comp: IComponent): boolean {
  const penValue = comp.value as any
  if (!penValue || !Array.isArray(penValue.points) || penValue.points.length === 0) {
    return false
  }
  const baked = bakeComponentTransformIntoPoints(penValue.points, {
    x: comp.x,
    y: comp.y,
    w: comp.w,
    h: comp.h,
    rotation: comp.rotation,
    flipX: comp.flipX,
    flipY: comp.flipY,
  })
  if (!baked) return false // 无有效变换，无需烘焙

  comp.x = baked.x
  comp.y = baked.y
  comp.w = baked.w
  comp.h = baked.h
  comp.rotation = 0
  comp.flipX = false
  comp.flipY = false
  penValue.points = baked.points
  // 形状/变换已变，轮廓与预览缓存失效
  penValue.contour = undefined
  penValue.preview = undefined
  return true
}
