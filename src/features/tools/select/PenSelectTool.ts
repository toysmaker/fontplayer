/**
 * 钢笔编辑工具
 * 单例模式，负责钢笔组件的路径编辑（锚点和控制点）
 */

import { BaseTool } from '../base/BaseTool'
import type { IToolConfig } from '../base/types'
import { useCharacterStore } from '@/stores/character'
import { useGlyphStore } from '@/stores/glyph'
import { useProjectStore } from '@/stores/project'
import { distance, rotatePoint, transformPoints, getBound, getAnchorBound } from '@/core/utils/math'
import { mapCanvasX, mapCanvasY, mapCanvasWidth, mapCanvasHeight, mapCanvasCoords } from '@/utils/canvas'
import { getCoord } from '../utils/coord'
import type { IComponent, IPenComponent, IGlyphComponent } from '@/core/types'
import type { IPoint } from '@/core/script/types'
import * as R from 'ramda'
import { listToMap } from '@/core/utils/data'
import { formatPoints, genPenContour } from '@/core/utils/contour'
import { getStrokeWidth } from '@/utils/canvas-utils'
import { roundToPrecision } from '@/utils/number'
import {
  collectAnchorIndices,
  getPenSegments,
  findClosestOnPath,
  splitCubicAt,
  lineSplitPoints,
  insertBezierSplit,
  insertClosingLineSplit,
  removeAnchorAt,
  movePointSynced,
  anchorControlIndices,
  nextAnchorIndex,
  smoothAnchorAt,
  alignPoints,
  reversePenPoints,
} from './penPathEdit'
import type { PointXY, PathHit, SplitPoints } from './penPathEdit'
import { setPenPathEditingActive, showPenContextMenu, hidePenContextMenu } from '../penEditStatus'

/**
 * 编辑模式下的固定边界框（按组件UUID索引）
 * 用于在编辑过程中保持坐标映射的一致性
 */
export const editModeFixedBounds: Map<string, { x: number; y: number; w: number; h: number }> = new Map()

/**
 * 选中锚点时允许命中/渲染的控制点索引集合：
 * 原有 ±4 索引窗口内的控制点 + anchorControlIndices 的环绕结果。
 * 环绕结果覆盖闭合路径首锚点的入控制点（位于数组尾部, 窗口算术无法到达）——
 * 修复"选中第一个锚点无法编辑前控制点"的 bug。
 */
function getAllowedControlIndices(
  points: IPoint[],
  anchorIdx: number,
  closePath: boolean,
): Set<number> {
  const allowed = new Set<number>()
  if (anchorIdx < 0) return allowed
  for (let i = Math.max(0, anchorIdx - 4); i <= Math.min(points.length - 1, anchorIdx + 4); i++) {
    if (points[i]?.type === 'control') allowed.add(i)
  }
  const { left, right } = anchorControlIndices(points, anchorIdx, closePath)
  if (left >= 0 && left < points.length) allowed.add(left)
  if (right >= 0 && right < points.length) allowed.add(right)
  return allowed
}

/**
 * 钢笔编辑工具单例
 */
export class PenSelectTool extends BaseTool {
  private static instance: PenSelectTool | null = null
  private selectAnchor: string = ''
  private selectPenPoint: string = ''
  private hoverPenPoint: string = ''
  /** 键盘控制点选择标志：无 / 左控制点 / 右控制点 */
  private controlFlag: 'none' | 'left' | 'right' = 'none'
  private lastX: number = -1
  private lastY: number = -1
  private mousedown: boolean = false
  private initialOriginBounds: { x: number; y: number; w: number; h: number } | null = null
  /** 多选点集合（Shift 点击/框选加入；锚点 + 控制点） */
  private selectedPointUUIDs: Set<string> = new Set()
  /** 框选矩形（mousedown 空白处开始，mouseup 结束） */
  private marquee: { startX: number; startY: number; currentX: number; currentY: number } | null = null
  /** 框选是否加选（Shift 修饰） */
  private marqueeShift: boolean = false
  /** 多选拖拽时每个选中点的起始位置（用于整体平移保持相对位置） */
  private dragStartPositions: Map<string, { x: number; y: number }> = new Map()
  /** mousedown 按下位置（用于区分「点击」与「拖拽」） */
  private mouseDownX: number = 0
  private mouseDownY: number = 0
  /** 是否已经发生拖拽位移（mouseup 据此判断点击 vs 拖拽） */
  private dragMoved: boolean = false
  /** mousedown 时的 Shift 状态（点击结束才用于 toggle，避免拖拽时误 toggle） */
  private pendingClickShift: boolean = false

  /**
   * 检查是否正在拖拽（用于防止在拖拽过程中被停用）。
   * 包含框选拖拽：框选时 selectPenPoint 为空，但 marquee 非空，同样处于拖拽中。
   */
  isDragging(): boolean {
    return this.mousedown && (!!this.selectPenPoint || !!this.marquee)
  }

  // 事件处理器引用
  private mouseDownHandler: ((e: MouseEvent) => void) | null = null
  private mouseMoveHandler: ((e: MouseEvent) => void) | null = null
  private mouseUpHandler: ((e: MouseEvent) => void) | null = null
  private keyDownHandler: ((e: KeyboardEvent) => void) | null = null
  private contextMenuHandler: ((e: MouseEvent) => void) | null = null

  private constructor(canvas: HTMLCanvasElement, config: IToolConfig) {
    super(canvas, config)
  }

  /**
   * 获取单例实例
   */
  static getInstance(canvas?: HTMLCanvasElement, config?: IToolConfig): PenSelectTool {
    if (!PenSelectTool.instance) {
      if (!canvas || !config) {
        throw new Error('PenSelectTool: canvas and config are required for first initialization')
      }
      PenSelectTool.instance = new PenSelectTool(canvas, config)
    }
    return PenSelectTool.instance
  }

  /**
   * 重置单例（用于测试）
   */
  static reset(): void {
    if (PenSelectTool.instance) {
      PenSelectTool.instance.cleanup()
      PenSelectTool.instance = null
    }
    editModeFixedBounds.clear()
  }

  get name(): string {
    return 'pen-select'
  }

  async init(): Promise<void> {
    // 初始化状态
    this.selectAnchor = ''
    this.selectPenPoint = ''
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.lastX = -1
    this.lastY = -1
    this.mousedown = false
    this.initialOriginBounds = null
  }

  /**
   * 当组件切换时，重置初始边界框
   * 这样每次进入编辑模式时都会重新计算初始边界框
   */
  resetInitialBounds(): void {
    this.initialOriginBounds = null
  }

  /**
   * 骨架绑定自由编辑上下文（作用于该字形的所有普通钢笔组件）
   * 当设置为非 null 时，PenSelectTool 操作内嵌在字形组件中的钢笔轮廓，
   * 而非 store 中直接选中的钢笔组件。
   */
  static skeletonFreeEditContext: {
    glyphComponent: IComponent | IGlyphComponent
    pens: Array<{ penComponent: IPenComponent; penUUID: string }>
    /** 当前命中的钢笔：mousedown 命中锚点/路径时切换并锁定至 mouseup */
    activePenUUID: string
  } | null = null

  /**
   * 解析骨架自由编辑上下文，返回当前钢笔的替换数据源
   * 若未设置则返回 null，方法应回退到 store 读取
   */
  private resolveSkeletonContext(): {
    penComponent: IPenComponent
    penUUID: string
    bounds: { x: number; y: number; w: number; h: number; rotation: number }
  } | null {
    if (PenSelectTool.skeletonFreeEditContext) {
      const ctx = PenSelectTool.skeletonFreeEditContext
      const active = ctx.pens.find((p) => p.penUUID === ctx.activePenUUID) ?? ctx.pens[0]
      if (!active) return null
      // 自愈过期指针：active 不在列表中时回退到第一支钢笔
      if (active.penUUID !== ctx.activePenUUID) {
        ctx.activePenUUID = active.penUUID
      }
      const gc = ctx.glyphComponent
      return {
        penComponent: active.penComponent,
        penUUID: active.penUUID,
        bounds: {
          x: (gc as any).ox ?? gc.x ?? 0,
          y: (gc as any).oy ?? gc.y ?? 0,
          w: gc.w || 100,
          h: gc.h || 100,
          rotation: gc.rotation ?? 0,
        },
      }
    }
    return null
  }

  activate(): void {
    this.isActive = true

    // 重置键盘编辑状态并标记钢笔编辑激活（BottomBar 提示）
    this.controlFlag = 'none'
    setPenPathEditingActive(true)

    // 聚焦画布，使键盘快捷键（方向键/Delete）在进入编辑模式后立即可用
    try {
      if (document.activeElement !== this.canvas) {
        this.canvas.focus({ preventScroll: true })
      }
    } catch {
      // 忽略聚焦失败
    }

    // 骨架自由编辑模式：使用上下文中的 bounds，不与 store 中的 selectedComponent 交互
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      // 为每支钢笔建立固定边界框（hover 检测等使用）
      const fullCtx = PenSelectTool.skeletonFreeEditContext!
      for (const entry of fullCtx.pens) {
        if (!editModeFixedBounds.has(entry.penUUID)) {
          // 使用钢笔点的实际包围框作为 origin bounds
          const penPoints = entry.penComponent.points
          const penBound = penPoints && penPoints.length > 0
            ? getAnchorBound(penPoints.reduce((arr: Array<{ x: number; y: number; type?: string }>, p: IPoint) => {
                arr.push({ x: p.x, y: p.y, type: (p as any).type })
                return arr
              }, []))
            : { x: skCtx.bounds.x, y: skCtx.bounds.y, w: 100, h: 100 }
          editModeFixedBounds.set(entry.penUUID, {
            x: penBound.x,
            y: penBound.y,
            w: penBound.w || 100,
            h: penBound.h || 100,
          })
        }
      }
      this.initialOriginBounds = editModeFixedBounds.get(skCtx.penUUID)!
      this.bindEvents()
      this.setRenderFunction(this.render.bind(this))
      this.triggerRender()
      return
    }

    // 立即初始化 editModeFixedBounds，确保首次渲染时有正确的固定边界框
    // 与 origin 逻辑：activate/onMouseMove 仅首次设，不覆盖已有条目避免坐标系跳变。
    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'
    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (selectedComponent && selectedComponent.type === 'pen') {
      const penComponent = selectedComponent.value as unknown as IPenComponent
      const { points } = penComponent
      if (points && points.length > 0) {
        // 只有在 editModeFixedBounds 中尚无该 uuid 的条目时才写入新边界。
        // 若工具切换后重新激活（编辑模式仍开着），保留原有边界避免坐标系跳变。
        // 条目应仅在 handleChangeEditMode(false) 关闭编辑模式时被删除。
        if (!editModeFixedBounds.has(selectedComponent.uuid)) {
          const bounds = getAnchorBound(
            points.reduce((arr: Array<{ x: number; y: number; type?: string }>, point: IPoint) => {
              arr.push({ x: point.x, y: point.y, type: (point as any).type })
              return arr
            }, [])
          )
          editModeFixedBounds.set(selectedComponent.uuid, bounds)
        }
        this.initialOriginBounds = editModeFixedBounds.get(selectedComponent.uuid)!
      }
    }

    this.bindEvents()
    this.setRenderFunction(this.render.bind(this))
  }

  deactivate(): void {
    this.isActive = false
    this.unbindEvents()
    this.selectAnchor = ''
    this.selectPenPoint = ''
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.mousedown = false
    this.selectedPointUUIDs.clear()
    this.marquee = null
    this.dragStartPositions.clear()
    hidePenContextMenu()
    // 恢复默认光标并取消钢笔编辑标记
    try {
      this.canvas.style.cursor = ''
    } catch {
      // 忽略
    }
    setPenPathEditingActive(false)
  }

  cleanup(): void {
    this.deactivate()
    this.initialOriginBounds = null
    this.setRenderFunction(null)
  }

  /**
   * 绑定事件
   */
  private bindEvents(): void {
    this.mouseDownHandler = this.onMouseDown.bind(this)
    this.mouseMoveHandler = this.onMouseMove.bind(this)
    this.mouseUpHandler = this.onMouseUp.bind(this)
    this.keyDownHandler = this.onKeyDown.bind(this)
    this.contextMenuHandler = this.onContextMenu.bind(this)

    this.canvas.addEventListener('mousedown', this.mouseDownHandler)
    document.addEventListener('mousemove', this.mouseMoveHandler)
    document.addEventListener('mouseup', this.mouseUpHandler)
    this.canvas.addEventListener('keydown', this.keyDownHandler)
    this.canvas.addEventListener('contextmenu', this.contextMenuHandler)
  }

  /**
   * 解绑事件
   */
  private unbindEvents(): void {
    if (this.mouseDownHandler) {
      this.canvas.removeEventListener('mousedown', this.mouseDownHandler)
      this.mouseDownHandler = null
    }
    if (this.mouseMoveHandler) {
      document.removeEventListener('mousemove', this.mouseMoveHandler)
      this.mouseMoveHandler = null
    }
    if (this.mouseUpHandler) {
      document.removeEventListener('mouseup', this.mouseUpHandler)
      this.mouseUpHandler = null
    }
    if (this.keyDownHandler) {
      this.canvas.removeEventListener('keydown', this.keyDownHandler)
      this.keyDownHandler = null
    }
    if (this.contextMenuHandler) {
      this.canvas.removeEventListener('contextmenu', this.contextMenuHandler)
      this.contextMenuHandler = null
    }
  }

  /**
   * 鼠标按下事件
   */
  onMouseDown(e: MouseEvent): void {
    // 骨架自由编辑模式：使用上下文中的钢笔组件
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      if (!skCtx.penComponent.points || skCtx.penComponent.points.length === 0) {
        this.mousedown = false
        return
      }

      const rect = this.canvas.getBoundingClientRect()
      const mx = this.getCoord(e.clientX - rect.left)
      const my = this.getCoord(e.clientY - rect.top)

      const { x: ox, y: oy, rotation } = skCtx.bounds

      // 转换为字形局部坐标
      let _x: number, _y: number
      if (rotation !== 0) {
        const centerX = ox + (skCtx.bounds.w || 100) / 2
        const centerY = oy + (skCtx.bounds.h || 100) / 2
        const rotated = rotatePoint({ x: mx, y: my }, { x: centerX, y: centerY }, -rotation)
        _x = rotated.x
        _y = rotated.y
      } else {
        _x = mx
        _y = my
      }

      const localX = _x - ox
      const localY = _y - oy

      const d = getStrokeWidth() * 2
      const fullCtx = PenSelectTool.skeletonFreeEditContext!

      // ① 锚点命中：扫描所有钢笔（锚点 uuid 全局唯一），命中即切换 active 钢笔
      for (const entry of fullCtx.pens) {
        const entryCtx = {
          penComponent: entry.penComponent,
          penUUID: entry.penUUID,
          bounds: skCtx.bounds,
        }
        const entryPoints = this.transformPenPointsForContext(entryCtx, false)
        for (let i = 0; i < entryPoints.length; i++) {
          const point = entryPoints[i]
          if (point.type === 'anchor' && distance(mx, my, point.x, point.y) <= d) {
            fullCtx.activePenUUID = entry.penUUID
            this.selectAnchor = point.uuid
            this.selectPenPoint = point.uuid
            this.controlFlag = 'none'
            this.lastX = localX
            this.lastY = localY
            this.mousedown = true
            this.triggerRender()
            return
          }
        }
      }

      // ② 控制点命中：只对当前 active 钢笔生效（保留原单笔语义）
      const _points = this.transformPenPointsForContext(skCtx, false)
      const rawPoints = skCtx.penComponent.points
      const rawClosePath = !!(skCtx.penComponent as any).closePath
      for (let i = 0; i < _points.length; i++) {
        const point = _points[i]
        if (distance(mx, my, point.x, point.y) <= d) {
          if (this.selectAnchor) {
            const _index: number = (() => {
              for (let j = 0; j < _points.length; j++) {
                if (_points[j].uuid === this.selectAnchor) return j
              }
              return -1
            })()
            const { left, right } = anchorControlIndices(rawPoints, _index, rawClosePath)
            const allowed = getAllowedControlIndices(rawPoints, _index, rawClosePath)
            if (allowed.has(i)) {
              this.selectPenPoint = point.uuid
              this.controlFlag = i === left ? 'left' : i === right ? 'right' : 'none'
              this.lastX = localX
              this.lastY = localY
              this.mousedown = true
              this.triggerRender()
              return
            } else if (i === 1 && _index === _points.length - 1) {
              this.selectPenPoint = point.uuid
              this.controlFlag = i === left ? 'left' : i === right ? 'right' : 'none'
              this.lastX = localX
              this.lastY = localY
              this.mousedown = true
              this.triggerRender()
              return
            }
          }
        }
      }

      // ③ 未点击到锚点/控制点：检查是否点击在路径上（新建锚点），active 优先扫描所有钢笔
      // 使用反旋转后的坐标 _x/_y，与 transformPenPointsForContext 的点空间一致
      const orderedPens = [
        fullCtx.pens.find((p) => p.penUUID === fullCtx.activePenUUID) ?? fullCtx.pens[0],
        ...fullCtx.pens.filter((p) => p.penUUID !== fullCtx.activePenUUID),
      ]
      for (const entry of orderedPens) {
        if (!entry) continue
        const entryCtx = {
          penComponent: entry.penComponent,
          penUUID: entry.penUUID,
          bounds: skCtx.bounds,
        }
        const pathHit = this.hitTestPathForSkeleton(entryCtx, _x, _y, d)
        if (pathHit) {
          fullCtx.activePenUUID = entry.penUUID
          this.insertAnchorAtHitForSkeleton(entryCtx, pathHit)
          return
        }
      }

      this.selectPenPoint = ''
      this.selectAnchor = ''
      this.hoverPenPoint = ''
      this.controlFlag = 'none'
      this.mousedown = false
      this.triggerRender()
      return
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'

    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || !selectedComponent.visible || selectedComponent.lock || selectedComponent.type !== 'pen') {
      this.mousedown = false
      return
    }

    const penComponent = selectedComponent.value as unknown as IPenComponent
    if (!penComponent.editMode) {
      this.mousedown = false
      return
    }

    // 统一使用 clientX - rect.left 计算鼠标坐标，与 onMouseMove 保持一致，
    // 避免 canvas 有叠加层时 offsetX/Y 相对于错误元素产生偏移。
    const rect = this.canvas.getBoundingClientRect()
    const offsetX = e.clientX - rect.left
    const offsetY = e.clientY - rect.top

    const { x, y, w, h, rotation } = selectedComponent
    const { x: _x, y: _y } = rotatePoint(
      { x: this.getCoord(offsetX), y: this.getCoord(offsetY) },
      { x: x + w / 2, y: y + h / 2 },
      -rotation
    )

    const d = getStrokeWidth() * 2
    const _points = this.transformPenPoints(selectedComponent, false)

    // 检查是否点击在锚点或控制点上（含最后一个点，修复开放路径末端锚点无法选中的问题）
    const rawPoints = penComponent.points || []
    const rawClosePath = !!penComponent.closePath
    for (let i = 0; i < _points.length; i++) {
      const point = _points[i]
      if (distance(_x, _y, point.x, point.y) <= d) {
        if (point.type === 'anchor') {
          this.beginPointDrag(point.uuid, e.shiftKey, rawPoints, _x, _y)
          this.selectAnchor = point.uuid
          this.selectPenPoint = point.uuid
          this.controlFlag = 'none'
          this.lastX = _x
          this.lastY = _y
          this.mousedown = true
          this.triggerRender() // 选中锚点后触发重新渲染
          return
        } else if (point.type === 'control') {
          // 框选选中的控制点：直接命中（不依赖单选 selectAnchor），支持框选后整体拖拽
          if (this.selectedPointUUIDs.has(point.uuid)) {
            this.beginPointDrag(point.uuid, e.shiftKey, rawPoints, _x, _y)
            this.selectPenPoint = point.uuid
            this.controlFlag = 'none'
            this.lastX = _x
            this.lastY = _y
            this.mousedown = true
            this.triggerRender()
            return
          } else if (this.selectAnchor) {
            // 未框选的控制点：走原单选逻辑（控制点在 selectAnchor 的 allowed 中）
            const _index: number = (() => {
              for (let j = 0; j < _points.length; j++) {
                if (_points[j].uuid === this.selectAnchor) {
                  return j
                }
              }
              return -1
            })()
            const { left, right } = anchorControlIndices(rawPoints, _index, rawClosePath)
            const allowed = getAllowedControlIndices(rawPoints, _index, rawClosePath)
            if (allowed.has(i)) {
              this.beginPointDrag(point.uuid, e.shiftKey, rawPoints, _x, _y)
              this.selectPenPoint = point.uuid
              this.controlFlag = i === left ? 'left' : i === right ? 'right' : 'none'
              this.lastX = _x
              this.lastY = _y
              this.mousedown = true
              this.triggerRender() // 选中控制点后触发重新渲染
              return
            } else if (i === 1 && _index === _points.length - 1) {
              // 最后一个锚点（和第一个锚点重合），第二个控制点为第一个锚点的第一个控制点
              this.beginPointDrag(point.uuid, e.shiftKey, rawPoints, _x, _y)
              this.selectPenPoint = point.uuid
              this.controlFlag = i === left ? 'left' : i === right ? 'right' : 'none'
              this.lastX = _x
              this.lastY = _y
              this.mousedown = true
              this.triggerRender() // 选中控制点后触发重新渲染
              return
            }
          }
        }
      }
    }

    // 未点击到锚点/控制点：检查是否点击在路径上（新建锚点）
    const pathHit = this.hitTestPathForComponent(selectedComponent, _x, _y, d)
    if (pathHit) {
      this.insertAnchorAtHit(selectedComponent, penComponent, pathHit, isGlyph)
      return
    }

    // 未命中锚点/控制点/路径：开始框选（mouseup 时按移动距离区分「点击空白清选」或「框选」）
    this.selectPenPoint = ''
    this.selectAnchor = ''
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.marquee = { startX: _x, startY: _y, currentX: _x, currentY: _y }
    this.marqueeShift = e.shiftKey
    this.mousedown = true
    this.triggerRender()
  }

  /**
   * mousedown 命中锚点/控制点时：记录拖拽起始位置与 Shift 状态，
   * 但不立即改变多选集合（Shift toggle 延迟到 mouseup 点击时，
   * 避免「Shift 框选后按住 Shift 拖拽」把拖拽点误移出集合）。
   */
  private beginPointDrag(pointUUID: string, shiftKey: boolean, rawPoints: IPoint[], downX: number, downY: number): void {
    this.pendingClickShift = shiftKey
    this.dragMoved = false
    this.mouseDownX = downX
    this.mouseDownY = downY

    // 拖拽移动的是「选中集合（含当前点）」或「当前点」：
    // 当前点在集合中 → 移动整个集合；否则只移动当前点（临时单选拖拽）。
    const moveSet = this.selectedPointUUIDs.has(pointUUID)
      ? this.selectedPointUUIDs
      : new Set<string>([pointUUID])
    this.dragStartPositions.clear()
    for (const uuid of moveSet) {
      const p = rawPoints.find((rp) => rp.uuid === uuid)
      if (p) this.dragStartPositions.set(uuid, { x: p.x, y: p.y })
    }
  }

  /**
   * mouseup 且未发生拖拽（点击）：按 Shift 决定 toggle 或单选。
   */
  private commitPointClick(pointUUID: string): void {
    if (this.pendingClickShift) {
      // Shift 点击：toggle 加选/减选
      if (this.selectedPointUUIDs.has(pointUUID)) {
        this.selectedPointUUIDs.delete(pointUUID)
      } else {
        this.selectedPointUUIDs.add(pointUUID)
      }
    } else {
      // 无 Shift 点击：点在多选集合中（集合>1）时保持多选，否则清空并单选
      const alreadyInMulti =
        this.selectedPointUUIDs.size > 1 && this.selectedPointUUIDs.has(pointUUID)
      if (!alreadyInMulti) {
        this.selectedPointUUIDs.clear()
        this.selectedPointUUIDs.add(pointUUID)
      }
    }
  }

  /**
   * 鼠标移动事件
   */
  onMouseMove(e: MouseEvent): void {
    // 骨架自由编辑模式
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      this.onMouseMoveForSkeletonContext(e, skCtx)
      return
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'

    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || !selectedComponent.visible || selectedComponent.lock || selectedComponent.type !== 'pen') return

    const penComponent = selectedComponent.value as unknown as IPenComponent
    if (!penComponent.editMode) return

    // 获取正确的鼠标坐标（处理事件可能不在canvas上触发的情况）
    let offsetX = e.offsetX
    let offsetY = e.offsetY
    const target = e.target as HTMLElement
    if (target !== this.canvas && !this.canvas.contains(target)) {
      const rect = this.canvas.getBoundingClientRect()
      offsetX = e.clientX - rect.left
      offsetY = e.clientY - rect.top
    }

    const { x, y, w, h, rotation, flipX, flipY, uuid } = selectedComponent
    const { x: _x, y: _y } = rotatePoint(
      { x: this.getCoord(offsetX), y: this.getCoord(offsetY) },
      { x: x + w / 2, y: y + h / 2 },
      -rotation
    )

    const { points, closePath } = penComponent

    if (this.mousedown && this.marquee) {
      // 框选拖拽中：更新矩形
      this.marquee.currentX = _x
      this.marquee.currentY = _y
      this.triggerRender()
    } else if (this.mousedown && this.selectPenPoint) {
      // 判断是否发生拖拽位移（超过阈值才算拖拽，否则 mouseup 视为点击）
      if (!this.dragMoved && (Math.abs(_x - this.mouseDownX) > 1 || Math.abs(_y - this.mouseDownY) > 1)) {
        this.dragMoved = true
      }

      if (this.dragMoved) {
        // 拖拽：按鼠标增量平移 dragStartPositions 里的所有点（多选整体移动 / 单选单点移动）
        const dx = _x - this.lastX
        const dy = _y - this.lastY
        const _points = R.clone(points)
        const movedUUIDs = new Set<string>()
        _points.forEach((point: IPoint) => {
          if (this.dragStartPositions.has(point.uuid)) {
            point.x = roundToPrecision(point.x + dx, 2)
            point.y = roundToPrecision(point.y + dy, 2)
            movedUUIDs.add(point.uuid)
          }
        })
        // 闭合路径首尾重合锚点同步（避免只移动一端导致首尾脱开）
        // 尾锚点位置随布局不同：布局1/2 悬空控制点在后 → 尾锚点在 len-2；布局3 显式收尾 → 尾锚点在 len-1
        if (closePath && _points.length >= 2) {
          const first = _points[0]
          const firstMoved = movedUUIDs.has(first.uuid)
          for (let i = _points.length - 1; i >= _points.length - 2 && i >= 1; i--) {
            const tail = _points[i]
            if (tail.type !== 'anchor') continue
            const coincide =
              first.type === 'anchor' &&
              Math.abs(first.x - tail.x) < 0.001 &&
              Math.abs(first.y - tail.y) < 0.001
            if (!coincide) continue
            const tailMoved = movedUUIDs.has(tail.uuid)
            if (firstMoved && !tailMoved) {
              tail.x = first.x
              tail.y = first.y
            } else if (tailMoved && !firstMoved) {
              first.x = tail.x
              first.y = tail.y
            }
          }
        }

        const modifyComponent = isGlyph ? (glyphStore as any).modifyComponent : (characterStore as any).modifyComponent
        modifyComponent(uuid, {
          value: { points: _points },
        } as Partial<IComponent>)
        this.triggerRender()
      }
    }

    if (!this.mousedown) {
      // hover检测
      const _points = this.transformPenPoints(selectedComponent, false)
      let foundHover = false
      const oldHoverPenPoint = this.hoverPenPoint
      
      // 先清除hover状态
      this.hoverPenPoint = ''
      const d = getStrokeWidth() * 2//5

      // 遍历所有点，找到距离最近的点
      for (let i = 0; i < _points.length; i++) {
        const point = _points[i]
        if (distance(_x, _y, point.x, point.y) <= d) {
          const originalPoint = points.find(p => p.uuid === point.uuid)
          if (originalPoint) {
            if (!closePath && originalPoint.type === 'control' && i === points.length - 1 && points.length >= 2 && originalPoint.x === points[1].x && originalPoint.y === points[1].y) {
              // 未闭合路径且最后一个控制点和第一个控制点重合时跳过 (闭合路径的悬空收尾控制点不在此跳过, 与注释语义对齐)
              continue
            } else {
              this.hoverPenPoint = originalPoint.uuid
              foundHover = true
              // 找到第一个匹配的点就停止（距离检测已经按顺序进行）
              break
            }
          }
        }
      }
      
      // 未悬停到锚点/控制点时检测路径：悬停在路径上显示「添加锚点」光标
      if (!foundHover) {
        const pathHit = this.hitTestPathForComponent(selectedComponent, _x, _y, d)
        this.canvas.style.cursor = pathHit ? 'copy' : ''
      } else if (this.canvas.style.cursor !== '') {
        this.canvas.style.cursor = ''
      }

      // 如果hover状态发生变化，触发重新渲染
      if (oldHoverPenPoint !== this.hoverPenPoint) {
        this.triggerRender()
      }
    }

    this.lastX = _x
    this.lastY = _y
  }

  /**
   * 鼠标抬起事件
   */
  onMouseUp(e: MouseEvent): void {
    // 骨架自由编辑模式：不做 modifyComponentValue（该操作由 GlyphEditPanel 的 rebind 负责）
    if (this.resolveSkeletonContext()) {
      this.mousedown = false
      this.marquee = null
      return
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'
    
    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || !selectedComponent.visible) {
      this.mousedown = false
      this.marquee = null
      return
    }

    // 框选结束：计算框内命中点，更新选区（点击空白则清选）
    if (this.marquee) {
      this.finishMarqueeSelection(selectedComponent)
      this.marquee = null
      this.mousedown = false
      this.dragStartPositions.clear()
      this.triggerRender()
      return
    }

    // 点击（未发生拖拽位移）：按 Shift 决定 toggle 加选/减选，或清空并单选
    if (this.selectPenPoint && !this.dragMoved) {
      this.commitPointClick(this.selectPenPoint)
    }

    this.modifyComponentValue(selectedComponent, isGlyph)
    this.mousedown = false
    this.dragStartPositions.clear()
    this.dragMoved = false
  }

  /**
   * 框选结束：按框选矩形计算命中点（锚点 + 控制点），替换或加选（Shift）。
   * 移动距离小于阈值视为「点击空白」→ 清空选区。
   */
  private finishMarqueeSelection(component: IComponent): void {
    const penComponent = component.value as unknown as IPenComponent
    const rawPoints = penComponent.points || []
    const m = this.marquee!
    const minX = Math.min(m.startX, m.currentX)
    const maxX = Math.max(m.startX, m.currentX)
    const minY = Math.min(m.startY, m.currentY)
    const maxY = Math.max(m.startY, m.currentY)
    const w = maxX - minX
    const h = maxY - minY

    // 移动距离很小：视为点击空白，清选（Shift 时保持原选区）
    if (w < 3 && h < 3) {
      if (!this.marqueeShift) {
        this.selectedPointUUIDs.clear()
      }
      this.selectAnchor = ''
      this.selectPenPoint = ''
      this.controlFlag = 'none'
      this.hoverPenPoint = ''
      return
    }

    // 框选命中：框内所有点（points 与 marquee 均为绝对坐标）
    const hit = rawPoints.filter(
      (p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY,
    )

    if (!this.marqueeShift) {
      this.selectedPointUUIDs.clear()
    }
    for (const p of hit) {
      this.selectedPointUUIDs.add(p.uuid)
    }

    // 设置主选中：优先第一个命中的锚点，否则第一个命中点
    if (this.selectedPointUUIDs.size > 0) {
      const firstAnchor = rawPoints.find(
        (p) => p.type === 'anchor' && this.selectedPointUUIDs.has(p.uuid),
      )
      if (firstAnchor) {
        this.selectAnchor = firstAnchor.uuid
        this.selectPenPoint = firstAnchor.uuid
        this.controlFlag = 'none'
      } else {
        const first = rawPoints.find((p) => this.selectedPointUUIDs.has(p.uuid))
        if (first) {
          this.selectPenPoint = first.uuid
          this.selectAnchor = ''
          this.controlFlag = 'none'
        }
      }
    } else {
      this.selectAnchor = ''
      this.selectPenPoint = ''
      this.controlFlag = 'none'
    }
  }

  /**
   * 键盘按下事件
   * 左右方向键：切换选中锚点（上一个/下一个）
   * 上下方向键：循环控制点标志（无 → 左控制点 → 右控制点 → 无）
   * Shift+方向键：移动当前点（未选控制点时移动锚点，已选控制点时移动控制点）
   * Delete/Backspace：删除选中锚点
   */
  onKeyDown(e: KeyboardEvent): void {
    // 锁定组件: 忽略一切编辑相关按键 (Enter 清除选择不在此列, 走下方分支)
    {
      const characterStore = useCharacterStore()
      const glyphStore = useGlyphStore()
      const isGlyph = this.config.mode === 'glyph'
      const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
      if (selectedComponent?.lock && e.code !== 'Enter' && e.code !== 'Escape') return
    }

    // 骨架自由编辑模式：Enter 不做清除选择
    const isSkeleton = !!this.resolveSkeletonContext()

    if (e.code === 'Enter') {
      if (isSkeleton) {
        return
      }
      const characterStore = useCharacterStore()
      const glyphStore = useGlyphStore()
      const isGlyph = this.config.mode === 'glyph'

      const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
      if (!selectedComponent || !selectedComponent.visible) return

      this.modifyComponentValue(selectedComponent, isGlyph)
      if (isGlyph) {
        (glyphStore as any).clearSelection()
      } else {
        (characterStore as any).clearSelection()
      }
      return
    }

    if (e.code === 'Escape') {
      e.preventDefault()
      const characterStore = useCharacterStore()
      const glyphStore = useGlyphStore()
      const isGlyph = this.config.mode === 'glyph'
      const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
      if (selectedComponent && selectedComponent.type === 'pen') {
        const penComponent = selectedComponent.value as unknown as IPenComponent
        if (penComponent.editMode) {
          const modifyComponent = isGlyph ? (glyphStore as any).modifyComponent : (characterStore as any).modifyComponent
          modifyComponent(selectedComponent.uuid, { value: { ...penComponent, editMode: false } })
          editModeFixedBounds.delete(selectedComponent.uuid)
          this.selectAnchor = ''
          this.selectPenPoint = ''
          this.hoverPenPoint = ''
          this.controlFlag = 'none'
          this.selectedPointUUIDs.clear()
          this.marquee = null
          this.dragStartPositions.clear()
          this.triggerRender()
        }
      }
      return
    }

    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      const dx = e.code === 'ArrowRight' ? 1 : -1
      if (e.shiftKey) {
        this.moveSelectionByKeys(dx, 0)
      } else {
        this.switchAnchorByKeys(e.code === 'ArrowRight' ? 1 : -1)
      }
      return
    }

    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault()
      const dy = e.code === 'ArrowDown' ? 1 : -1
      if (e.shiftKey) {
        this.moveSelectionByKeys(0, dy)
      } else {
        this.cycleControlFlag(e.code === 'ArrowUp' ? 1 : -1)
      }
      return
    }

    if (e.code === 'KeyS') {
      // 平滑选中锚点：S = 切线连续（非对称），Shift+S = 对称平滑
      if (this.selectAnchor) {
        e.preventDefault()
        this.smoothSelectedAnchor(e.shiftKey)
      }
      return
    }

    if (e.code === 'KeyH') {
      // 水平对齐选中的多个点（连成水平线）
      if (this.selectedPointUUIDs.size >= 2) {
        e.preventDefault()
        this.alignSelectedPoints('horizontal')
      }
      return
    }

    if (e.code === 'KeyV') {
      // 垂直对齐选中的多个点（连成竖直线）
      if (this.selectedPointUUIDs.size >= 2) {
        e.preventDefault()
        this.alignSelectedPoints('vertical')
      }
      return
    }

    if (e.code === 'Delete' || e.code === 'Backspace') {
      // 仅当有选中锚点时删除锚点，并阻止事件冒泡到全局删除逻辑（EditorLayout 的 editor-delete），
      // 避免删除锚点的同时把整个组件也删掉；无选中锚点时交给全局逻辑删除组件
      if (this.selectAnchor) {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) {
          this.deleteSelectedAnchor()
        }
      }
    }
  }

  /**
   * 右键菜单事件：命中锚点/控制点时显示「平滑锚点」菜单（阻止原生右键菜单）
   */
  private onContextMenu(e: MouseEvent): void {
    // 骨架自由编辑模式：暂不支持右键菜单，仅阻止原生菜单
    if (this.resolveSkeletonContext()) {
      e.preventDefault()
      return
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'
    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || selectedComponent.type !== 'pen') return
    const penComponent = selectedComponent.value as unknown as IPenComponent
    if (!penComponent.editMode) return

    const rect = this.canvas.getBoundingClientRect()
    const offsetX = e.clientX - rect.left
    const offsetY = e.clientY - rect.top
    const { x, y, w, h, rotation } = selectedComponent
    const { x: _x, y: _y } = rotatePoint(
      { x: this.getCoord(offsetX), y: this.getCoord(offsetY) },
      { x: x + w / 2, y: y + h / 2 },
      -rotation,
    )

    const d = getStrokeWidth() * 2
    const _points = this.transformPenPoints(selectedComponent, false)
    const rawPoints = penComponent.points || []
    const rawClosePath = !!penComponent.closePath

    // 命中锚点：选中并显示菜单
    for (let i = 0; i < _points.length; i++) {
      const point = _points[i]
      if (point.type === 'anchor' && distance(_x, _y, point.x, point.y) <= d) {
        e.preventDefault()
        this.selectAnchor = point.uuid
        this.selectPenPoint = point.uuid
        this.controlFlag = 'none'
        this.triggerRender()
        showPenContextMenu(e.clientX, e.clientY)
        return
      }
    }

    // 命中控制点（需已选锚点）：显示菜单（平滑作用于锚点）
    if (this.selectAnchor) {
      const anchorIdx = rawPoints.findIndex((p) => p.uuid === this.selectAnchor)
      if (anchorIdx >= 0) {
        const allowed = getAllowedControlIndices(rawPoints, anchorIdx, rawClosePath)
        for (let i = 0; i < _points.length; i++) {
          const point = _points[i]
          if (point.type === 'control' && allowed.has(i) && distance(_x, _y, point.x, point.y) <= d) {
            e.preventDefault()
            this.selectPenPoint = point.uuid
            this.controlFlag = 'none'
            this.triggerRender()
            showPenContextMenu(e.clientX, e.clientY)
            return
          }
        }
      }
    }
  }

  /**
   * 获取当前编辑中的原始点数组（骨架模式读取上下文，普通模式读取 store 选中组件）
   */
  private getEditablePoints(): { points: IPoint[]; closePath: boolean } | null {
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      const points = skCtx.penComponent.points
      if (!points) return null
      return { points, closePath: !!(skCtx.penComponent as any).closePath }
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'
    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || selectedComponent.type !== 'pen') return null
    const penComponent = selectedComponent.value as unknown as IPenComponent
    if (!penComponent.points) return null
    return { points: penComponent.points, closePath: !!penComponent.closePath }
  }

  /**
   * 提交点数组修改（骨架模式直接写回上下文，普通模式写入 store）
   */
  private commitPoints(next: IPoint[], triggerRender: boolean): void {
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      skCtx.penComponent.points = next
    } else {
      const characterStore = useCharacterStore()
      const glyphStore = useGlyphStore()
      const isGlyph = this.config.mode === 'glyph'
      const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
      if (!selectedComponent) return
      const modifyComponent = isGlyph ? (glyphStore as any).modifyComponent : (characterStore as any).modifyComponent
      modifyComponent(selectedComponent.uuid, { value: { points: next } })
    }
    if (triggerRender) {
      this.triggerRender()
    }
  }

  /**
   * 组件空间坐标 → 原始点空间坐标。
   * 钢笔 points 是字形绝对坐标：组件空间 == 原始点空间，恒等返回。
   */
  private componentPointToOriginPoint(component: IComponent, p: PointXY): PointXY {
    return { x: p.x, y: p.y }
  }

  /** 将组件空间的分割点转换为原始点空间 */
  private convertSplitToOrigin(component: IComponent, split: SplitPoints): SplitPoints {
    const conv = (p: PointXY): PointXY => this.componentPointToOriginPoint(component, p)
    return {
      c1a: conv(split.c1a),
      c2a: conv(split.c2a),
      mid: conv(split.mid),
      c1b: conv(split.c1b),
      c2b: conv(split.c2b),
    }
  }

  /** 普通模式：检测鼠标（组件空间）是否在路径上 */
  private hitTestPathForComponent(component: IComponent, x: number, y: number, maxDist: number): PathHit | null {
    const penValue = component.value as unknown as IPenComponent
    if (!penValue.points || penValue.points.length === 0) return null
    const _points = this.transformPenPoints(component, false)
    const segments = getPenSegments(_points, !!penValue.closePath)
    return findClosestOnPath(segments, x, y, maxDist)
  }

  /** 骨架模式：检测鼠标（画布逻辑坐标）是否在路径上 */
  private hitTestPathForSkeleton(
    skCtx: NonNullable<ReturnType<typeof this.resolveSkeletonContext>>,
    x: number,
    y: number,
    maxDist: number,
  ): PathHit | null {
    const points = skCtx.penComponent.points
    if (!points || points.length === 0) return null
    const _points = this.transformPenPointsForContext(skCtx, false)
    const segments = getPenSegments(_points, !!(skCtx.penComponent as any).closePath)
    return findClosestOnPath(segments, x, y, maxDist)
  }

  /** 普通模式：在路径命中位置插入新锚点（贝塞尔分割，形状保持不变） */
  private insertAnchorAtHit(
    component: IComponent,
    penComponent: IPenComponent,
    hit: PathHit,
    isGlyph: boolean,
  ): void {
    const points = penComponent.points
    if (!points || points.length === 0) return
    const _points = this.transformPenPoints(component, false)
    const segments = getPenSegments(_points, !!penComponent.closePath)
    const seg = segments[hit.segIndex]
    if (!seg) return

    let next: IPoint[]
    let newAnchorUUID = ''
    if (seg.type === 'bezier') {
      const split = splitCubicAt(seg.p0, seg.c1, seg.c2, seg.p3, hit.t)
      const ins = this.convertSplitToOrigin(component, split)
      const result = insertBezierSplit(points, seg.startIndex, ins)
      next = result.points
      newAnchorUUID = result.newAnchorUUID
    } else {
      const split = lineSplitPoints(seg.p0, seg.p3, hit.t)
      const ins = this.convertSplitToOrigin(component, split)
      const result = insertClosingLineSplit(points, seg.startIndex, ins)
      next = result.points
      newAnchorUUID = result.newAnchorUUID
    }

    if (!newAnchorUUID) return

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const modifyComponent = isGlyph ? (glyphStore as any).modifyComponent : (characterStore as any).modifyComponent
    modifyComponent(component.uuid, { value: { points: next } })

    // 选中新插入的锚点
    this.selectAnchor = newAnchorUUID
    this.selectPenPoint = newAnchorUUID
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.mousedown = false
    this.triggerRender()
  }

  /** 骨架模式：在路径命中位置插入新锚点（画布坐标 → 字形局部坐标） */
  private insertAnchorAtHitForSkeleton(
    skCtx: NonNullable<ReturnType<typeof this.resolveSkeletonContext>>,
    hit: PathHit,
  ): void {
    const points = skCtx.penComponent.points
    if (!points || points.length === 0) return
    const _points = this.transformPenPointsForContext(skCtx, false)
    const segments = getPenSegments(_points, !!(skCtx.penComponent as any).closePath)
    const seg = segments[hit.segIndex]
    if (!seg) return

    const ox = skCtx.bounds.x
    const oy = skCtx.bounds.y
    const toLocal = (p: PointXY): PointXY => ({ x: p.x - ox, y: p.y - oy })

    let ins: SplitPoints
    if (seg.type === 'bezier') {
      ins = splitCubicAt(seg.p0, seg.c1, seg.c2, seg.p3, hit.t)
    } else {
      ins = lineSplitPoints(seg.p0, seg.p3, hit.t)
    }
    const localIns: SplitPoints = {
      c1a: toLocal(ins.c1a),
      c2a: toLocal(ins.c2a),
      mid: toLocal(ins.mid),
      c1b: toLocal(ins.c1b),
      c2b: toLocal(ins.c2b),
    }

    let next: IPoint[]
    let newAnchorUUID = ''
    if (seg.type === 'bezier') {
      const result = insertBezierSplit(points, seg.startIndex, localIns)
      next = result.points
      newAnchorUUID = result.newAnchorUUID
    } else {
      const result = insertClosingLineSplit(points, seg.startIndex, localIns)
      next = result.points
      newAnchorUUID = result.newAnchorUUID
    }

    if (!newAnchorUUID) return

    skCtx.penComponent.points = next
    this.selectAnchor = newAnchorUUID
    this.selectPenPoint = newAnchorUUID
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.mousedown = false
    this.triggerRender()
  }

  /** 左右方向键：切换选中锚点（上一个/下一个，循环） */
  private switchAnchorByKeys(direction: 1 | -1): void {
    const editable = this.getEditablePoints()
    if (!editable || editable.points.length === 0) return
    const anchorIndices = collectAnchorIndices(editable.points)
    if (anchorIndices.length === 0) return
    const currentIdx = editable.points.findIndex((p) => p.uuid === this.selectAnchor)
    const targetIdx = nextAnchorIndex(anchorIndices, currentIdx, direction)
    if (targetIdx < 0) return
    const target = editable.points[targetIdx]
    this.selectAnchor = target.uuid
    this.selectPenPoint = target.uuid
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.triggerRender()
  }

  /** 上下方向键：循环控制点标志（无 → 左控制点 → 右控制点 → 无） */
  private cycleControlFlag(direction: 1 | -1): void {
    if (!this.selectAnchor) return
    const editable = this.getEditablePoints()
    if (!editable) return
    const anchorIdx = editable.points.findIndex((p) => p.uuid === this.selectAnchor)
    if (anchorIdx < 0) return
    const { left, right } = anchorControlIndices(editable.points, anchorIdx, editable.closePath)

    const order: Array<'none' | 'left' | 'right'> = ['none', 'left', 'right']
    const pos = order.indexOf(this.controlFlag)
    let nextPos = (pos + direction + order.length) % order.length
    // 目标控制点不存在时继续尝试下一个状态（最多一圈）
    for (let step = 0; step < order.length; step++) {
      const candidate = order[nextPos]
      if (
        candidate === 'none' ||
        (candidate === 'left' && left >= 0) ||
        (candidate === 'right' && right >= 0)
      ) {
        this.controlFlag = candidate
        break
      }
      nextPos = (nextPos + direction + order.length) % order.length
    }
    this.triggerRender()
  }

  /** Shift+方向键：移动当前点（未选控制点移动锚点，已选控制点移动控制点） */
  private moveSelectionByKeys(dx: number, dy: number): void {
    if (!this.selectAnchor) return
    const editable = this.getEditablePoints()
    if (!editable) return
    const anchorIdx = editable.points.findIndex((p) => p.uuid === this.selectAnchor)
    if (anchorIdx < 0) return

    let next: IPoint[]
    if (this.controlFlag === 'none') {
      next = movePointSynced(editable.points, anchorIdx, dx, dy, editable.closePath)
    } else {
      const { left, right } = anchorControlIndices(editable.points, anchorIdx, editable.closePath)
      const ctrlIdx = this.controlFlag === 'left' ? left : right
      if (ctrlIdx < 0) return
      next = editable.points.map((p, i) =>
        i === ctrlIdx
          ? { ...p, x: roundToPrecision(p.x + dx, 2), y: roundToPrecision(p.y + dy, 2) }
          : p,
      )
    }
    this.commitPoints(next, true)
  }

  /** 平滑选中锚点：让左右控制点共线（symmetric=true 为对称平滑，等距共线） */
  smoothSelectedAnchor(symmetric: boolean): void {
    if (!this.selectAnchor) return
    const editable = this.getEditablePoints()
    if (!editable) return
    const anchorIdx = editable.points.findIndex((p) => p.uuid === this.selectAnchor)
    if (anchorIdx < 0) return
    const next = smoothAnchorAt(editable.points, anchorIdx, editable.closePath, symmetric)
    this.commitPoints(next, true)
  }

  /** 对齐选中的多个点：水平（y 取平均，连成水平线）或垂直（x 取平均，连成竖直线） */
  alignSelectedPoints(axis: 'horizontal' | 'vertical'): void {
    if (this.selectedPointUUIDs.size < 2) return
    const editable = this.getEditablePoints()
    if (!editable) return
    const next = alignPoints(editable.points, this.selectedPointUUIDs, axis)
    this.commitPoints(next, true)
  }

  /** 反转整个钢笔路径方向（不要求选中锚点）；反转后清空选中状态避免左右控制点错乱 */
  reverseSelectedPath(): void {
    const editable = this.getEditablePoints()
    if (!editable) return
    const next = reversePenPoints(editable.points, editable.closePath)
    this.selectAnchor = ''
    this.selectPenPoint = ''
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.selectedPointUUIDs.clear()
    this.commitPoints(next, true)
  }

  /** Delete/Backspace：删除选中锚点（连同其相邻控制点） */
  private deleteSelectedAnchor(): void {
    if (!this.selectAnchor) return
    const editable = this.getEditablePoints()
    if (!editable) return
    const anchorIdx = editable.points.findIndex((p) => p.uuid === this.selectAnchor)
    if (anchorIdx < 0) return

    // 删除后优先选中后继锚点，否则选中前一个锚点
    const anchorIndices = collectAnchorIndices(editable.points)
    const removedPos = anchorIndices.indexOf(anchorIdx)
    const nextAnchorUUID =
      removedPos >= 0 && removedPos + 1 < anchorIndices.length
        ? editable.points[anchorIndices[removedPos + 1]].uuid
        : removedPos > 0
          ? editable.points[anchorIndices[removedPos - 1]].uuid
          : ''

    const next = removeAnchorAt(editable.points, anchorIdx, editable.closePath)
    if (!next) return

    this.commitPoints(next, false)

    if (nextAnchorUUID && next.some((p) => p.uuid === nextAnchorUUID)) {
      this.selectAnchor = nextAnchorUUID
      this.selectPenPoint = nextAnchorUUID
    } else {
      const anchors = collectAnchorIndices(next)
      if (anchors.length > 0) {
        this.selectAnchor = next[anchors[anchors.length - 1]].uuid
        this.selectPenPoint = this.selectAnchor
      } else {
        this.selectAnchor = ''
        this.selectPenPoint = ''
      }
    }
    this.hoverPenPoint = ''
    this.controlFlag = 'none'
    this.triggerRender()
  }

  /**
   * 获取键盘标记的控制点在（变换后）点数组中的索引
   * 原始点与变换点索引一一对应
   */
  private getFlaggedControlIndex(_points: IPoint[]): number {
    if (this.controlFlag === 'none' || !this.selectAnchor) return -1
    const anchorIdx = _points.findIndex((p) => p.uuid === this.selectAnchor)
    if (anchorIdx < 0) return -1
    const editable = this.getEditablePoints()
    if (!editable) return -1
    const { left, right } = anchorControlIndices(editable.points, anchorIdx, editable.closePath)
    return this.controlFlag === 'left' ? left : right
  }

  /**
   * 修改组件值（更新contour和preview）
   */
  private modifyComponentValue(component: IComponent, isGlyph: boolean): void {
    if (!component || component.type !== 'pen') return
    
    const projectStore = useProjectStore()
    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const modifyComponent = isGlyph ? (glyphStore as any).modifyComponent : (characterStore as any).modifyComponent
    
    const { x, y, w, h, rotation, flipX, flipY, uuid } = component
    const penComponent = component.value as unknown as IPenComponent
    const points = penComponent.points
    const editMode = penComponent.editMode
    
    // 获取字体设置
    let options = {
      unitsPerEm: 1000,
      descender: -200,
      advanceWidth: 1000,
    }
    
    if (this.config.mode === 'character' && projectStore.selectedFile) {
      options.unitsPerEm = projectStore.selectedFile.fontSettings?.unitsPerEm || 1000
      options.descender = projectStore.selectedFile.fontSettings?.descender || -200
      options.advanceWidth = projectStore.selectedFile.fontSettings?.unitsPerEm || 1000
    }
    
    // 钢笔 points 是字形绝对坐标：直接生成轮廓（不经过包围盒 w/h 缩放）
    const transformed_points = points.map((p: IPoint) => ({ x: p.x, y: p.y }))
    
    // 格式化点并生成轮廓
    const contour_points = formatPoints(transformed_points, options, 1)
    const contour = genPenContour(contour_points)
    
    // 生成预览轮廓
    const scale = 100 / (options.unitsPerEm as number)
    const preview_points = transformed_points.map((point) => {
      return Object.assign({}, point, {
        x: point.x * scale,
        y: point.y * scale,
      })
    })
    const preview_contour = genPenContour(preview_points, 'none')

    // 钢笔 points 是字形绝对坐标：拖锚点/控制点后同步盒 = getBound(points)（仅作选择框元数据）
    const b = getBound(points.map((p: IPoint) => ({ x: p.x, y: p.y })))
    const patch: Partial<IComponent> = {
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      rotation: 0,
      flipX: false,
      flipY: false,
      value: {
        contour: contour,
        preview: preview_contour,
      } as IComponent['value'],
    }

    modifyComponent(uuid, patch as Partial<IComponent>)
  }

  /**
   * 转换钢笔组件中的点
   */
  private transformPenPoints(component: IComponent, canvasRatio: boolean): IPoint[] {
    const { value: penComponentValue } = component
    const { points } = penComponentValue as unknown as IPenComponent

    // 钢笔 points 是字形绝对坐标：直接使用，不经过包围盒（w/h 缩放）
    let _points = points.map((point: IPoint) => ({ ...point }))

    // 如果需要在画布坐标中渲染，应用相同的转换逻辑
    if (canvasRatio) {
      const scale = 1 // 编辑模式下scale为1
      _points = _points.map((point: IPoint) => {
        return {
          ...point,
          ...mapCanvasCoords({
            x: point.x * scale,
            y: point.y * scale,
          })
        }
      })
    }
    return _points
  }

  /**
   * 为骨架上下文转换钢笔点（替代 transformPenPoints 在骨架模式下的调用）
   */
  /**
   * 骨架自由编辑：将钢笔点从字形局部坐标变换到画布坐标
   * 仅做平移（ox/oy），不做缩放，与 glyphInstance.render 的行为保持一致
   */
  private transformPenPointsForContext(
    skCtx: NonNullable<ReturnType<typeof this.resolveSkeletonContext>>,
    canvasRatio: boolean,
  ): IPoint[] {
    const { penComponent } = skCtx
    const { points } = penComponent
    if (!points || points.length === 0) return []

    const ox = skCtx.bounds.x
    const oy = skCtx.bounds.y

    let _points = points.map((p: IPoint) => ({
      ...p,
      x: (p.x || 0) + ox,
      y: (p.y || 0) + oy,
    }))

    if (canvasRatio) {
      _points = _points.map((p: IPoint) => ({
        ...p,
        ...mapCanvasCoords({ x: p.x, y: p.y }),
      }))
    }
    return _points
  }

  /**
   * 骨架自由编辑模式下的鼠标移动处理
   */
  /**
   * 骨架自由编辑模式下的鼠标移动处理
   * 使用简单偏移（ox/oy）而非 transformPoints 的缩放逻辑
   */
  private onMouseMoveForSkeletonContext(
    e: MouseEvent,
    skCtx: NonNullable<ReturnType<typeof this.resolveSkeletonContext>>,
  ): void {
    let offsetX = e.offsetX
    let offsetY = e.offsetY
    const target = e.target as HTMLElement
    if (target !== this.canvas && !this.canvas.contains(target)) {
      const rect = this.canvas.getBoundingClientRect()
      offsetX = e.clientX - rect.left
      offsetY = e.clientY - rect.top
    }

    const { x: ox, y: oy, rotation } = skCtx.bounds
    const { points } = skCtx.penComponent

    // 鼠标在逻辑坐标中的位置
    const mx = this.getCoord(offsetX)
    const my = this.getCoord(offsetY)

    // 如果有旋转，反向旋转鼠标坐标到局部空间
    let _x: number, _y: number
    if (rotation !== 0) {
      const centerX = ox + (skCtx.bounds.w || 100) / 2
      const centerY = oy + (skCtx.bounds.h || 100) / 2
      const rotated = rotatePoint({ x: mx, y: my }, { x: centerX, y: centerY }, -rotation)
      _x = rotated.x
      _y = rotated.y
    } else {
      _x = mx
      _y = my
    }

    // 鼠标在字形局部坐标中的位置（减去 ox/oy）
    const localX = _x - ox
    const localY = _y - oy

    if (this.mousedown && this.selectPenPoint) {
      const _points = R.clone(points)
      _points.forEach((point: IPoint, index: number) => {
        if (this.selectPenPoint === point.uuid) {
          // 闭合路径：起始和收尾锚点同步移动
          if (point.type === 'anchor' && index < 2) {
            for (let i = _points.length - 2; i < _points.length; i++) {
              if (_points[i].type === 'anchor' && _points[i].x === point.x && _points[i].y === point.y) {
                _points[i].x = roundToPrecision(localX, 2)
                _points[i].y = roundToPrecision(localY, 2)
              }
            }
          } else if (point.type === 'anchor' && index > _points.length - 3) {
            for (let i = 0; i < 2; i++) {
              if (points[i].type === 'anchor' && _points[i].x === point.x && _points[i].y === point.y) {
                _points[i].x = roundToPrecision(localX, 2)
                _points[i].y = roundToPrecision(localY, 2)
              }
            }
          }

          point.x = roundToPrecision(localX, 2)
          point.y = roundToPrecision(localY, 2)
        }
      })

      skCtx.penComponent.points = _points
      this.triggerRender()
    }

    if (!this.mousedown) {
      // hover 检测：遍历所有钢笔，点已由 transformPenPointsForContext 转换到画布坐标
      const fullCtx = PenSelectTool.skeletonFreeEditContext
      const oldHoverPenPoint = this.hoverPenPoint
      this.hoverPenPoint = ''
      const d = getStrokeWidth() * 2

      const hoverEntries = fullCtx
        ? [
            fullCtx.pens.find((p) => p.penUUID === fullCtx.activePenUUID) ?? fullCtx.pens[0],
            ...fullCtx.pens.filter((p) => p.penUUID !== fullCtx.activePenUUID),
          ]
        : []
      for (const entry of hoverEntries) {
        if (!entry || this.hoverPenPoint) break
        const entryCtx = {
          penComponent: entry.penComponent,
          penUUID: entry.penUUID,
          bounds: skCtx.bounds,
        }
        const entryPoints = this.transformPenPointsForContext(entryCtx, false)
        const entryRaw = entry.penComponent.points
        for (let i = 0; i < entryPoints.length; i++) {
          const p = entryPoints[i]
          if (distance(mx, my, p.x, p.y) <= d) {
            const originalPoint = entryRaw.find((op: IPoint) => op.uuid === p.uuid)
            if (originalPoint) {
              const entryClosePath = !!(entry.penComponent as any).closePath
              if (!entryClosePath && originalPoint.type === 'control' && i === entryRaw.length - 1 && entryRaw.length >= 2 && originalPoint.x === entryRaw[1].x && originalPoint.y === entryRaw[1].y) {
                continue
              }
              this.hoverPenPoint = originalPoint.uuid
              break
            }
          }
        }
      }

      // 未悬停到点时检测路径：悬停在路径上显示「添加锚点」光标（active 优先扫描所有钢笔）
      // 使用反旋转后的坐标 _x/_y，与 transformPenPointsForContext 的点空间一致
      if (!this.hoverPenPoint) {
        let pathHit: ReturnType<typeof this.hitTestPathForSkeleton> = null
        for (const entry of hoverEntries) {
          if (!entry) continue
          const entryCtx = {
            penComponent: entry.penComponent,
            penUUID: entry.penUUID,
            bounds: skCtx.bounds,
          }
          pathHit = this.hitTestPathForSkeleton(entryCtx, _x, _y, d)
          if (pathHit) break
        }
        this.canvas.style.cursor = pathHit ? 'copy' : ''
      } else if (this.canvas.style.cursor !== '') {
        this.canvas.style.cursor = ''
      }

      if (oldHoverPenPoint !== this.hoverPenPoint) {
        this.triggerRender()
      }
    }

    this.lastX = _x
    this.lastY = _y
  }

  /**
   * 骨架自由编辑模式下的渲染
   */
  private renderForSkeletonContext(
    canvas: HTMLCanvasElement,
    skCtx: NonNullable<ReturnType<typeof this.resolveSkeletonContext>>,
  ): void {
    const { penComponent, penUUID, bounds } = skCtx
    const { points } = penComponent
    if (import.meta.env.DEV) {
      const pensCount = PenSelectTool.skeletonFreeEditContext?.pens.length ?? 1
      console.log('[SampledBind] renderForSkeletonContext: pens=' + pensCount +
        ' active=' + penUUID + ' points=' + (points?.length || 0) +
        ' bounds=(' + bounds.x + ',' + bounds.y + ' ' + bounds.w + 'x' + bounds.h + ')' +
        ' canvasSize=' + canvas.width + 'x' + canvas.height)
    }
    if (!points || points.length === 0) return

    const { x, y, w, h, rotation } = bounds
    const _x = mapCanvasX(x)
    const _y = mapCanvasY(y)
    const _w = mapCanvasWidth(w)
    const _h = mapCanvasHeight(h)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const strokeWidth = getStrokeWidth()
    ctx.lineWidth = strokeWidth
    ctx.save()

    if (rotation !== 0) {
      ctx.translate(_x + _w / 2, _y + _h / 2)
      ctx.rotate(rotation * Math.PI / 180)
      ctx.translate(-(_x + _w / 2), -(_y + _h / 2))
    }

    const _points = this.transformPenPointsForContext(skCtx, true)

    let bx = _x, by = _y, bw = _w, bh = _h
    if (_points.length > 0) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const p of _points) {
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x)
        maxY = Math.max(maxY, p.y)
      }
      bx = minX; by = minY; bw = maxX - minX; bh = maxY - minY
    }

    const d = strokeWidth * 2
    ctx.strokeStyle = '#79bbff'
    ctx.strokeRect(bx, by, bw, bh)
    ctx.strokeRect(bx - d, by - d, d * 2, d * 2)
    ctx.strokeRect(bx + bw - d, by - d, d * 2, d * 2)
    ctx.strokeRect(bx - d, by + bh - d, d * 2, d * 2)
    ctx.strokeRect(bx + bw - d, by + bh - d, d * 2, d * 2)

    const _map = listToMap(_points, 'uuid')

    const { index, pointType } = (() => {
      for (let i = 0; i < _points.length; i++) {
        if (_points[i].uuid === this.selectAnchor) return { index: i, pointType: _points[i].type }
      }
      return { index: -1, pointType: '' }
    })()

    // 编辑图层轮廓: 实线 accent (自由编辑的画布上笔组件渲染已让位给 overlay)
    {
      const accentStroke =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() ||
        '#3b82f6'
      ctx.save()
      ctx.strokeStyle = accentStroke
      ctx.lineWidth = 2
      // 与锚点相同的坐标映射: +ox/oy 偏移后再转画布坐标 (否则与锚点差一个 (ox,oy))
      // active 笔 = 实线编辑层; 其余图层笔 = 虚线幽灵 (点击其锚点即切换编辑)
      const activeUUID = PenSelectTool.skeletonFreeEditContext?.activePenUUID
      for (const entry of (PenSelectTool.skeletonFreeEditContext?.pens || [])) {
        const pts = entry.penComponent?.points as Array<{ x: number; y: number }> | undefined
        if (!pts || pts.length < 2) continue
        const mapped = pts.map((pt) =>
          mapCanvasCoords({ x: (pt.x || 0) + bounds.x, y: (pt.y || 0) + bounds.y }),
        )
        ctx.beginPath()
        ctx.moveTo(mapped[0].x, mapped[0].y)
        for (let i = 1; i < mapped.length - 2; i += 3) {
          if (i + 2 < mapped.length) {
            ctx.bezierCurveTo(mapped[i].x, mapped[i].y, mapped[i + 1].x, mapped[i + 1].y, mapped[i + 2].x, mapped[i + 2].y)
          }
        }
        if (entry.penUUID !== activeUUID) {
          ctx.save()
          ctx.setLineDash([6, 4])
          ctx.stroke()
          ctx.restore()
        } else {
          ctx.stroke()
        }
      }
      ctx.restore()
    }

    ctx.strokeStyle = '#153063'

    if (!this.selectAnchor) {
      // 未选中锚点时：绘制所有钢笔的锚点 (全部同深浅, active 图层以实线轮廓区分)
      const fullCtx = PenSelectTool.skeletonFreeEditContext
      const allPens = fullCtx ? fullCtx.pens : [{ penComponent: penComponent, penUUID }]
      for (const entry of allPens) {
        const entryPoints = this.transformPenPointsForContext(
          { penComponent: entry.penComponent, penUUID: entry.penUUID, bounds },
          true,
        )
        for (let i = 0; i < entryPoints.length; i++) {
          if (entryPoints[i].type === 'anchor') {
            ctx.beginPath()
            ctx.ellipse(entryPoints[i].x, entryPoints[i].y, d, d, 0, 0, 2 * Math.PI)
            ctx.stroke()
            ctx.closePath()
          }
        }
      }
    } else {
      const rawPoints = penComponent.points || []
      const rawClosePath = !!(penComponent as any).closePath
      const allowed = getAllowedControlIndices(rawPoints, index, rawClosePath)
      for (let i = 0; i < _points.length; i++) {
        if (_points[i].type === 'anchor') {
          ctx.beginPath()
          ctx.ellipse(_points[i].x, _points[i].y, d, d, 0, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.closePath()
        }
        if (_points[i].type === 'control' && allowed.has(i)) {
          const originUUID = _points[i].origin as string
          const originAnchor: IPoint = _map[originUUID]
          if (originAnchor) {
            ctx.strokeRect(_points[i].x - d, _points[i].y - d, 2 * d, 2 * d)
            ctx.beginPath()
            ctx.moveTo(_points[i].x, _points[i].y)
            ctx.lineTo(originAnchor.x, originAnchor.y)
            ctx.stroke()
            ctx.closePath()
          }
        }
        if (index === _points.length - 1 && _points[i].type === 'control' && i === 1) {
          const originUUID = _points[i].origin as string
          const originAnchor: IPoint = _map[originUUID]
          if (originAnchor) {
            ctx.strokeRect(_points[i].x - d, _points[i].y - d, 2 * d, 2 * d)
            ctx.beginPath()
            ctx.moveTo(_points[i].x, _points[i].y)
            ctx.lineTo(originAnchor.x, originAnchor.y)
            ctx.stroke()
            ctx.closePath()
          }
        }
      }
    }

    // 悬停高亮：hoverPenPoint 可能落在任意一支钢笔上
    const hoverFullCtx = PenSelectTool.skeletonFreeEditContext
    const hoverPens = hoverFullCtx ? hoverFullCtx.pens : [{ penComponent: penComponent, penUUID }]
    const hoverAllowed = getAllowedControlIndices(
      penComponent.points || [],
      index,
      !!(penComponent as any).closePath,
    )
    for (const entry of hoverPens) {
      if (!this.hoverPenPoint) break
      const entryPoints = this.transformPenPointsForContext(
        { penComponent: entry.penComponent, penUUID: entry.penUUID, bounds },
        true,
      )
      for (let i = 0; i < entryPoints.length; i++) {
        if (this.hoverPenPoint === entryPoints[i].uuid) {
          ctx.fillStyle = '#79bbff'
          if (entryPoints[i].type === 'anchor') {
            ctx.beginPath()
            ctx.ellipse(entryPoints[i].x, entryPoints[i].y, d, d, 0, 0, 2 * Math.PI)
            ctx.fill()
            ctx.closePath()
          }
          if (entryPoints[i].type === 'control' && hoverAllowed.has(i)) {
            ctx.fillRect(entryPoints[i].x - d, entryPoints[i].y - d, 2 * d, 2 * d)
          }
          ctx.fillStyle = '#fff'
          break
        }
      }
    }

    // 高亮键盘标记的控制点（样式与 hover 一致）
    if (this.controlFlag !== 'none' && this.selectAnchor) {
      const flagIdx = this.getFlaggedControlIndex(_points)
      if (flagIdx >= 0 && flagIdx < _points.length && _points[flagIdx].type === 'control') {
        const control = _points[flagIdx]
        const originUUID = control.origin as string
        const originAnchor: IPoint | undefined = originUUID ? _map[originUUID] : undefined
        const anchorPoint = originAnchor || (index >= 0 ? _points[index] : undefined)
        ctx.strokeStyle = '#153063'
        ctx.strokeRect(control.x - d, control.y - d, 2 * d, 2 * d)
        if (anchorPoint) {
          ctx.beginPath()
          ctx.moveTo(control.x, control.y)
          ctx.lineTo(anchorPoint.x, anchorPoint.y)
          ctx.stroke()
          ctx.closePath()
        }
        ctx.fillStyle = '#79bbff'
        ctx.fillRect(control.x - d, control.y - d, 2 * d, 2 * d)
        ctx.fillStyle = '#fff'
      }
    }

    // 高亮选中的锚点（不依赖鼠标 hover）
    if (this.selectAnchor && index >= 0 && _points[index].type === 'anchor') {
      ctx.fillStyle = '#79bbff'
      ctx.beginPath()
      ctx.ellipse(_points[index].x, _points[index].y, d, d, 0, 0, 2 * Math.PI)
      ctx.fill()
      ctx.closePath()
      ctx.fillStyle = '#fff'
    }

    ctx.restore()
  }

  /**
   * 渲染钢笔编辑器
   */
  render(canvas: HTMLCanvasElement): void {
    // 骨架自由编辑模式：使用上下文数据渲染
    const skCtx = this.resolveSkeletonContext()
    if (skCtx) {
      this.renderForSkeletonContext(canvas, skCtx)
      return
    }

    const characterStore = useCharacterStore()
    const glyphStore = useGlyphStore()
    const isGlyph = this.config.mode === 'glyph'

    const selectedComponent = isGlyph ? (glyphStore as any).selectedComponent : (characterStore as any).selectedComponent
    if (!selectedComponent || !selectedComponent.visible || selectedComponent.type !== 'pen') return

    const penComponent = selectedComponent.value as unknown as IPenComponent
    if (!penComponent.editMode) return

    const { x, y, w, h, rotation, flipX, flipY } = selectedComponent
    const _x = mapCanvasX(x)
    const _y = mapCanvasY(y)
    const _w = mapCanvasWidth(w)
    const _h = mapCanvasHeight(h)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 使用全局线宽
    const strokeWidth = getStrokeWidth()
    ctx.lineWidth = strokeWidth

    ctx.save()

    // 钢笔 points 是字形绝对坐标：不旋转，直接取点
    const _points = this.transformPenPoints(selectedComponent, true)

    // 编辑态包围框随当前点集 AABB（画布坐标），不再固定为组件 x,y,w,h
    let bx = _x
    let by = _y
    let bw = _w
    let bh = _h
    if (_points.length > 0) {
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const p of _points) {
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x)
        maxY = Math.max(maxY, p.y)
      }
      bx = minX
      by = minY
      bw = maxX - minX
      bh = maxY - minY
    }

    const d = strokeWidth * 2 // 顶点控件内部宽高为 strokeWidth 的两倍
    ctx.strokeStyle = '#79bbff'
    ctx.strokeRect(bx, by, bw, bh)
    ctx.strokeRect(bx - d, by - d, d * 2, d * 2)
    ctx.strokeRect(bx + bw - d, by - d, d * 2, d * 2)
    ctx.strokeRect(bx - d, by + bh - d, d * 2, d * 2)
    ctx.strokeRect(bx + bw - d, by + bh - d, d * 2, d * 2)
    const _map = listToMap(_points, 'uuid')

    // 找到selectAnchor对应的索引
    const { index, pointType } = (() => {
      for (let i = 0; i < _points.length; i++) {
        if (_points[i].uuid === this.selectAnchor) {
          return {
            index: i,
            pointType: _points[i].type
          }
        }
      }
      return { index: -1, pointType: '' }
    })()

    // 渲染锚点和控制点
    ctx.strokeStyle = '#153063'

    if (!this.selectAnchor) {
      // 显示所有锚点
      for (let i = 0; i < _points.length; i++) {
        if (_points[i].type === 'anchor') {
          ctx.beginPath()
          ctx.ellipse(_points[i].x, _points[i].y, d, d, 0, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.closePath()
        }
      }
    } else {
      // 显示选中锚点及其控制点
      const allowed = getAllowedControlIndices(
        penComponent.points || [],
        index,
        !!penComponent.closePath,
      )
      for (let i = 0; i < _points.length; i++) {
        if (_points[i].type === 'anchor') {
          ctx.beginPath()
          ctx.ellipse(_points[i].x, _points[i].y, d, d, 0, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.closePath()
        }
        if (_points[i].type === 'control' && allowed.has(i)) {
          const originUUID = _points[i].origin as string
          const originAnchor: IPoint = _map[originUUID]
          ctx.strokeRect(_points[i].x - d, _points[i].y - d, 2 * d, 2 * d)
          ctx.beginPath()
          ctx.moveTo(_points[i].x, _points[i].y)
          ctx.lineTo(originAnchor.x, originAnchor.y)
          ctx.stroke()
          ctx.closePath()
        }
        if (index === _points.length - 1 && _points[i].type === 'control' && i === 1) {
          // 最后一个锚点（和第一个锚点重合），第二个控制点为第一个锚点的第一个控制点
          const originUUID = _points[i].origin as string
          const originAnchor: IPoint = _map[originUUID]
          ctx.strokeRect(_points[i].x - d, _points[i].y - d, 2 * d, 2 * d)
          ctx.beginPath()
          ctx.moveTo(_points[i].x, _points[i].y)
          ctx.lineTo(originAnchor.x, originAnchor.y)
          ctx.stroke()
          ctx.closePath()
        }
      }
    }

    // 高亮hover的点
    const hoverAllowed = getAllowedControlIndices(
      penComponent.points || [],
      index,
      !!penComponent.closePath,
    )
    for (let i = 0; i < _points.length; i++) {
      if (this.hoverPenPoint === _points[i].uuid) {
        ctx.fillStyle = '#79bbff'
        if (_points[i].type === 'anchor') {
          ctx.beginPath()
          ctx.ellipse(_points[i].x, _points[i].y, d, d, 0, 0, 2 * Math.PI)
          ctx.fill()
          ctx.closePath()
        }
        if (_points[i].type === 'control' && hoverAllowed.has(i)) {
          ctx.fillRect(_points[i].x - d, _points[i].y - d, 2 * d, 2 * d)
        }
        ctx.fillStyle = '#fff'
      }
    }

    // 高亮键盘标记的控制点（样式与 hover 一致）
    if (this.controlFlag !== 'none' && this.selectAnchor) {
      const flagIdx = this.getFlaggedControlIndex(_points)
      if (flagIdx >= 0 && flagIdx < _points.length && _points[flagIdx].type === 'control') {
        const control = _points[flagIdx]
        const originUUID = control.origin as string
        const originAnchor: IPoint | undefined = originUUID ? _map[originUUID] : undefined
        const anchorPoint = originAnchor || (index >= 0 ? _points[index] : undefined)
        ctx.strokeStyle = '#153063'
        ctx.strokeRect(control.x - d, control.y - d, 2 * d, 2 * d)
        if (anchorPoint) {
          ctx.beginPath()
          ctx.moveTo(control.x, control.y)
          ctx.lineTo(anchorPoint.x, anchorPoint.y)
          ctx.stroke()
          ctx.closePath()
        }
        ctx.fillStyle = '#79bbff'
        ctx.fillRect(control.x - d, control.y - d, 2 * d, 2 * d)
        ctx.fillStyle = '#fff'
      }
    }

    // 高亮选中的锚点（不依赖鼠标 hover）
    if (this.selectAnchor && index >= 0 && _points[index].type === 'anchor') {
      ctx.fillStyle = '#79bbff'
      ctx.beginPath()
      ctx.ellipse(_points[index].x, _points[index].y, d, d, 0, 0, 2 * Math.PI)
      ctx.fill()
      ctx.closePath()
      ctx.fillStyle = '#fff'
    }

    // 多选高亮：多选集合中的点画外圈（区分于单选高亮）
    if (this.selectedPointUUIDs.size > 1) {
      ctx.strokeStyle = '#79bbff'
      for (let i = 0; i < _points.length; i++) {
        if (this.selectedPointUUIDs.has(_points[i].uuid)) {
          const p = _points[i]
          ctx.beginPath()
          ctx.arc(p.x, p.y, d + 3, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.closePath()
        }
      }
    }

    // 框选矩形渲染（marquee 坐标为逻辑绝对坐标，转画布坐标）
    if (this.marquee) {
      const m = this.marquee
      const sx = Math.min(m.startX, m.currentX)
      const sy = Math.min(m.startY, m.currentY)
      const sw = Math.abs(m.currentX - m.startX)
      const sh = Math.abs(m.currentY - m.startY)
      const tl = mapCanvasCoords({ x: sx, y: sy })
      const br = mapCanvasCoords({ x: sx + sw, y: sy + sh })
      ctx.save()
      ctx.fillStyle = 'rgba(121, 187, 255, 0.15)'
      ctx.strokeStyle = '#79bbff'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y)
      ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y)
      ctx.restore()
    }

    ctx.restore()
  }
}
