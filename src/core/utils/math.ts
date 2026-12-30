/**
 * 数学工具函数
 * 从原代码迁移的数学计算函数
 */

export interface IPoint {
  x: number
  y: number
}

/**
 * 获取点的边界框
 */
export function getBound(points: Array<{ x: number; y: number }>): {
  x: number
  y: number
  w: number
  h: number
} {
  let minx = Infinity
  let miny = Infinity
  let maxx = -Infinity
  let maxy = -Infinity
  for (let i = 0; i < points.length; i++) {
    if (points[i].x < minx) {
      minx = points[i].x
    }
    if (points[i].x > maxx) {
      maxx = points[i].x
    }
    if (points[i].y < miny) {
      miny = points[i].y
    }
    if (points[i].y > maxy) {
      maxy = points[i].y
    }
  }
  return {
    x: minx,
    y: miny,
    w: maxx - minx,
    h: maxy - miny,
  }
}

/**
 * 只计算锚点（type === 'anchor'）的包围框。
 * 钢笔轮廓的控制点可能外凸于锚点（贝塞尔切线拉出），若用 getBound（锚点+控制点）
 * 作为组件盒，拖锚点整体调窄时控制点不动 → 盒宽被控制点钉死 → 退出编辑模式盒恢复原宽。
 * 钢笔的组件盒应只跟随锚点，故用锚点包围框。无锚点标记时回退到全点包围框。
 */
export function getAnchorBound(points: Array<{ x: number; y: number; type?: string }>): {
  x: number
  y: number
  w: number
  h: number
} {
  let anchors = points
  if (points.some((p) => (p as any)?.type === 'anchor')) {
    anchors = points.filter((p) => (p as any)?.type === 'anchor')
  }
  return getBound(anchors as Array<{ x: number; y: number }>)
}

/**
 * 旋转点
 */
export function rotatePoint(
  point: IPoint,
  center: IPoint,
  angle: number
): IPoint {
  const _angle = (angle * Math.PI) / 180
  return {
    x:
      center.x +
      (point.x - center.x) * Math.cos(_angle) -
      (point.y - center.y) * Math.sin(_angle),
    y:
      center.y +
      (point.x - center.x) * Math.sin(_angle) +
      (point.y - center.y) * Math.cos(_angle),
  }
}

/**
 * 变换点数组
 */
export function transformPoints(
  points: Array<{ x: number; y: number }>,
  transform: {
    x: number
    y: number
    w: number
    h: number
    rotation: number
    flipX: boolean
    flipY: boolean
  },
  fixedOriginBounds?: { x: number; y: number; w: number; h: number }
): Array<{ x: number; y: number }> {
  // 如果提供了固定的边界框（编辑模式下），使用它；否则使用当前点的边界框
  const { x: origin_x, y: origin_y, w: origin_w, h: origin_h } =
    fixedOriginBounds || getBound(points)
  const { x, y, w, h, rotation, flipX, flipY } = transform
  const _points: Array<{ x: number; y: number }> = points.map((point) => {
    let _point = { ...point }
    // 翻转应该在原始点空间内进行，相对于原始点的边界框中心
    if (flipX) {
      _point.x = origin_x + origin_w / 2 + (origin_x + origin_w / 2 - _point.x)
    }
    if (flipY) {
      _point.y = origin_y + origin_h / 2 + (origin_y + origin_h / 2 - _point.y)
    }
    _point = rotatePoint(_point, {
      x: origin_x + origin_w / 2,
      y: origin_y + origin_h / 2,
    }, rotation)
    _point = {
      x: _point.x + (x - origin_x),
      y: _point.y + (y - origin_y),
    }
    _point = {
      x: x + (origin_w ? ((_point.x - x) * w) / origin_w : 0),
      y: y + (origin_h ? ((_point.y - y) * h) / origin_h : 0),
    }
    return _point
  })
  return _points
}

/**
 * 骨架绑定烘焙：把钢笔组件的组件级变换按渲染器语义烘焙进 points，并返回归一化后的组件盒。
 *
 * 渲染器(EditorCanvasRenderer 钢笔分支)的变换顺序：
 *   transformPoints(points, {x,y,w,h,rotation:0,flipX,flipY})  → 绕放置中心(x+w/2, y+h/2)旋转 rotation
 * 烘焙后组件旋转/翻转归零、盒=新 points 包围盒，视觉位置与烘焙前完全一致，
 * 且"原始 points == 字形空间"，后续采样/写回无需再考虑组件变换。
 *
 * @returns 烘焙后的 points 与新包围盒；若组件无有效变换(无需烘焙)则返回 null
 */
export function bakeComponentTransformIntoPoints(
  points: Array<{ x: number; y: number; type?: string }>,
  transform: {
    x?: number
    y?: number
    w?: number
    h?: number
    rotation?: number
    flipX?: boolean
    flipY?: boolean
  },
): { points: Array<{ x: number; y: number }>; x: number; y: number; w: number; h: number } | null {
  if (!points || points.length === 0) return null
  const rotation = transform.rotation ?? 0
  const flipX = !!transform.flipX
  const flipY = !!transform.flipY

  // 烘焙用全点包围盒（锚点+控制点），与 transformPoints 内部的 getBound 语义一致
  const origin = getBound(points)
  const originW = origin.w || 1
  const originH = origin.h || 1

  // 有效组件盒判定: x/y 为数值且 w/h 至少一侧为正(全 0/缺失视为"未设置", 不视为有效位置)
  const hasBox =
    typeof transform.x === 'number' &&
    typeof transform.y === 'number' &&
    ((transform.w ?? 0) > 0 || (transform.h ?? 0) > 0)

  // 条件烘焙: 仅当组件确有有效变换(盒与点包围盒不一致, 或旋转/翻转非零)
  const x = hasBox ? transform.x! : origin.x
  const y = hasBox ? transform.y! : origin.y
  const w = hasBox ? (transform.w || originW) : originW
  const h = hasBox ? (transform.h || originH) : originH
  const hasBoxTransform =
    hasBox &&
    (Math.abs(x - origin.x) > 1e-6 ||
      Math.abs(y - origin.y) > 1e-6 ||
      Math.abs(w - originW) > 1e-6 ||
      Math.abs(h - originH) > 1e-6)
  if (!hasBoxTransform && rotation === 0 && !flipX && !flipY) {
    return null
  }

  // 1. 渲染器的 transformPoints(rotation 传 0, 旋转由第 2 步绕放置中心完成)
  let baked = transformPoints(points, {
    x, y, w, h,
    rotation: 0,
    flipX,
    flipY,
  })

  // 2. 绕放置中心旋转(渲染器 ctx.rotate 语义); 无有效盒时退回点包围盒中心
  if (rotation !== 0) {
    const cx = hasBox ? x + w / 2 : origin.x + originW / 2
    const cy = hasBox ? y + h / 2 : origin.y + originH / 2
    baked = baked.map((p) => rotatePoint(p, { x: cx, y: cy }, rotation))
  }

  const bound = getBound(baked)
  return {
    points: baked,
    x: bound.x,
    y: bound.y,
    w: bound.w || originW,
    h: bound.h || originH,
  }
}

/**
 * Y 向下坐标系中多边形有向面积（鞋带公式）的一半；外轮廓取逆时针时通常为负值。
 */
export function polygonSignedAreaYDown(
  points: Array<{ x: number; y: number }>
): number {
  if (points.length < 3) return 0
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    s += points[i].x * points[j].y - points[j].x * points[i].y
  }
  return s / 2
}

/**
 * 获取椭圆点数组（闭合近似为逆时针，便于 nonzero 与其它笔划组合）
 */
export function getEllipsePoints(
  radiusX: number,
  radiusY: number,
  n: number = 1000,
  originX: number = 0,
  originY: number = 0
): Array<{ x: number; y: number }> {
  const points1: Array<{ x: number; y: number }> = []
  const points2: Array<{ x: number; y: number }> = []
  for (let i = 0; i < n / 2; i++) {
    const x = -radiusX + (radiusX * 2) / (n / 2) * i
    const y = Math.sqrt(
      (1 - (x * x) / (radiusX * radiusX)) * radiusY * radiusY
    )
    points1.push({
      x: originX + x,
      y: originY + y,
    })
    points2.push({
      x: originX + x,
      y: originY - y,
    })
  }
  const loop = points1.concat(points2.reverse())
  // 逆时针（Y 向下）：有向面积应为负；若为正则整体反转
  if (polygonSignedAreaYDown(loop) > 0) {
    return [...loop].reverse()
  }
  return loop
}

/**
 * 获取矩形点数组（Y 向下为逆时针：左上 → 左下 → 右下 → 右上）
 */
export function getRectanglePoints(
  rectX: number,
  rectY: number,
  originX: number,
  originY: number
): Array<{ x: number; y: number }> {
  return [
    { x: originX, y: originY },
    { x: originX, y: originY + rectY },
    { x: originX + rectX, y: originY + rectY },
    { x: originX + rectX, y: originY },
  ]
}

/**
 * 平移点
 */
export function translate(
  p: { x: number; y: number },
  offset: { x: number; y: number }
): { x: number; y: number } {
  return {
    x: p.x + offset.x,
    y: p.y + offset.y,
  }
}

/**
 * 计算两点之间的距离
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((y2 - y1) * (y2 - y1) + (x2 - x1) * (x2 - x1))
}

/**
 * 判断点是否在组件边界框内
 * 若组件无 x/y/w/h（如字形组件不设 xywh），直接返回 false，由调用方用精确 bbox 判断
 */
export function inComponentBound(
  point: { x: number; y: number },
  component: { x?: number; y?: number; w?: number; h?: number; rotation?: number },
  d: number = 0
): boolean {
  const x = component.x ?? 0
  const y = component.y ?? 0
  const w = component.w ?? 0
  const h = component.h ?? 0
  const rotation = component.rotation ?? 0
  if (w <= 0 || h <= 0) return false
  const { x: _x, y: _y } = rotatePoint(
    { x: point.x, y: point.y },
    { x: x + w / 2, y: y + h / 2 },
    -rotation
  )
  if (_x >= x - d && _x <= x + w + d && _y >= y - d && _y <= y + h + d) {
    return true
  }
  return false
}

/**
 * 判断点是否接近另一个点
 */
export function isNearPoint(x1: number, y1: number, x2: number, y2: number, d: number): boolean {
  return distance(x1, y1, x2, y2) <= d
}

/**
 * 判断点是否在左上角旋转控制区域
 */
export function leftTop(x1: number, y1: number, x2: number, y2: number, d: number): boolean {
  if (distance(x1, y1, x2, y2) > 4 * d) return false
  if (distance(x1, y1, x2, y2) < 2 * d) return false
  if (x1 < x2 && y1 < y2) return true
  return false
}

/**
 * 判断点是否在左下角旋转控制区域
 */
export function leftBottom(x1: number, y1: number, x2: number, y2: number, d: number): boolean {
  if (distance(x1, y1, x2, y2) > 4 * d) return false
  if (distance(x1, y1, x2, y2) < 2 * d) return false
  if (x1 < x2 && y1 > y2) return true
  return false
}

/**
 * 判断点是否在右上角旋转控制区域
 */
export function rightTop(x1: number, y1: number, x2: number, y2: number, d: number): boolean {
  if (distance(x1, y1, x2, y2) > 4 * d) return false
  if (distance(x1, y1, x2, y2) < 2 * d) return false
  if (x1 > x2 && y1 < y2) return true
  return false
}

/**
 * 判断点是否在右下角旋转控制区域
 */
export function rightBottom(x1: number, y1: number, x2: number, y2: number, d: number): boolean {
  if (distance(x1, y1, x2, y2) > 4 * d) return false
  if (distance(x1, y1, x2, y2) < 2 * d) return false
  if (x1 > x2 && y1 > y2) return true
  return false
}

/**
 * 计算两个向量之间的角度差
 */
export function angleBetween(vec1: { x: number; y: number }, vec2: { x: number; y: number }): number {
  const angle1 = Math.atan2(vec1.y, vec1.x)
  const angle2 = Math.atan2(vec2.y, vec2.x)
  return Math.round((angle1 - angle2) * 180 / Math.PI)
}
