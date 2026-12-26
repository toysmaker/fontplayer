const ox = 500
const oy = 500
const x0 = 250
const y0 = 500
const params = {
  horizontalSpan: glyph.getParam('水平延伸'),
  verticalSpan: glyph.getParam('竖直延伸'),
  skeletonRefPos: glyph.getParam('参考位置'),
}
const global_params = {
  weights_variation_power: glyph.getParam('字重变化'),
  start_style_type: glyph.getParam('起笔风格'),
  start_style_value: glyph.getParam('起笔数值'),
  end_style_type: glyph.getParam('收笔风格'),
  end_style_value: glyph.getParam('收笔数值'),
  turn_style_type: glyph.getParam('转角风格'),
  turn_style_value: glyph.getParam('转角数值'),
  bending_degree: glyph.getParam('弯曲程度'),
  weights_variation_power: glyph.getParam('字重变化'),
  weight: glyph.getParam('字重') * glyph.getParam('字重比率') || 40,
  originalWeight: glyph.getParam('字重'),
}

const getJointsMap = (data) => {
  let { draggingJoint, deltaX, deltaY } = data
  const jointsMap = Object.assign({}, glyph.tempData)
  switch (draggingJoint.name) {
    case 'end': {
      const verticalSpan_range = glyph.getParamRange('竖直延伸')
      deltaY = range(deltaY, verticalSpan_range)
      jointsMap['end'] = {
        x: glyph.tempData['end'].x + deltaX,
        y: glyph.tempData['end'].y + deltaY,
      }
      break
    }
  }
  return jointsMap
}

glyph.onSkeletonDragStart = (data) => {
  // joint数据格式：{x, y, name}
  const { draggingJoint } = data
  glyph.tempData = {}
  glyph.getJoints().map((joint) => {
    const _joint = {
      name: joint.name,
      x: joint.x,
      y: joint.y,
    }
    glyph.tempData[_joint.name] = _joint
  })
}

glyph.onSkeletonDrag = (data) => {
  if (!glyph.tempData) return
  glyph.clear()
  // joint数据格式：{x, y, name}
  const jointsMap = getJointsMap(data)
  const _params = computeParamsByJoints(jointsMap)
  updateGlyphByParams(_params, global_params)
}

glyph.onSkeletonDragEnd = (data) => {
  if (!glyph.tempData) return
  glyph.clear()
  // joint数据格式：{x, y, name}
  const jointsMap = getJointsMap(data)
  const _params = computeParamsByJoints(jointsMap)
  updateGlyphByParams(_params, global_params)
  glyph.setParam('水平延伸', _params.horizontalSpan)
  glyph.setParam('竖直延伸', _params.verticalSpan)
  glyph.tempData = null
}

const range = (value, range) => {
  if (value < range.min) {
    return range.min
  } else if (value > range.max) {
    return range.max
  }
  return value
}

const computeParamsByJoints = (jointsMap) => {
  const { start, end } = jointsMap
  const horizontalSpan_range = glyph.getParamRange('水平延伸')
  const verticalSpan_range = glyph.getParamRange('竖直延伸')
  const horizontalSpan = range(end.x - start.x, horizontalSpan_range)
  const verticalSpan = range(start.y - end.y, verticalSpan_range)
  return {
    horizontalSpan,
    verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const refline = (p1, p2, type) => {
  const refline =  {
    name: `${p1.name}-${p2.name}`,
    start: p1.name,
    end: p2.name,
  }
  if (type) {
    refline.type = type
  }
  return refline
}

const updateGlyphByParams = (params, global_params) => {
  const { horizontalSpan, verticalSpan, skeletonRefPos } = params
  const { weight } = global_params
  const length = Math.sqrt(horizontalSpan * horizontalSpan + verticalSpan * verticalSpan)

  let start, end
  const start_ref = new FP.Joint(
    'start_ref',
    {
      x: x0,
      y: y0 + verticalSpan / 2,
    },
  )
  const end_ref = new FP.Joint(
    'end_ref',
    {
      x: start_ref.x + horizontalSpan,
      y: start_ref.y - verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x,
        y: start_ref.y + weight / 2,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x,
        y: end_ref.y + weight / 2,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x,
        y: start_ref.y - weight / 2,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x,
        y: end_ref.y - weight / 2,
      },
    )
  } else {
    // 默认骨架参考位置，即骨架参考位置为中间实际绘制的骨架位置
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x,
        y: end_ref.y,
      },
    )
  }
  glyph.addJoint(start_ref)
  glyph.addJoint(end_ref)
  glyph.addRefLine(refline(start_ref, end_ref, 'ref'))
  
  glyph.addJoint(start)
  glyph.addJoint(end)

  const skeleton = {
    start,
    end,
  }
  
  glyph.addRefLine(refline(start, end))

  const components = getComponents(skeleton, global_params)
  for (let i = 0; i < components.length; i++) {
    glyph.addComponent(components[i])
  }

  glyph.getSkeleton = () => {
    return skeleton
  }
  glyph.getComponentsBySkeleton = (skeleton) => {
    return getComponents(skeleton, global_params)
  }
}

const getComponents = (skeleton, global_params) => {
  // 获取骨架以外的全局风格变量
  const { start_style_type, start_style_value, end_style_type, end_style_value, weight } = global_params

  const getDecorStyle = (t, v) => {
    if (t === 1) return { decorator_width: v * 20, decorator_height: weight * 0.25 }
    else if (t === 2) return { decorator_width: v * 20, decorator_height: weight * 0.25, decorator_radius: 20 }
    return {}
  }

  const start_style = getDecorStyle(start_style_type, start_style_value)
  const end_style = getDecorStyle(end_style_type, end_style_value)

  // 根据骨架计算轮廓关键点
  let { start, end } = skeleton
  const skelStart = FP.clonePoint(start)
  const skelEnd = FP.clonePoint(end)
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start: start, heng_end: end }, weight)

  const pen = new FP.PenComponent()
  pen.beginPath()

  const w = weight
  const sv = start_style_value
  const ev = end_style_value

  const offsetOutline = (pts, halfW) => {
    const top = []
    const bottom = []
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const prev = pts[Math.max(0, i - 1)]
      const next = pts[Math.min(pts.length - 1, i + 1)]
      const tx = next.x - prev.x
      const ty = next.y - prev.y
      const tl = Math.sqrt(tx * tx + ty * ty) || 1
      const nx = -ty / tl
      const ny = tx / tl
      const hw = typeof halfW === 'function' ? halfW(i) : halfW
      top.push({ x: p.x + nx * hw, y: p.y + ny * hw })
      bottom.push({ x: p.x - nx * hw, y: p.y - ny * hw })
    }
    return { top, bottom }
  }

  const norm = (x, y) => {
    const len = Math.sqrt(x * x + y * y) || 1
    return { x: x / len, y: y / len }
  }

  // 横的切线（向右）与法向（向上，out=上、in=下）
  const heng_t = norm(skelEnd.x - skelStart.x, skelEnd.y - skelStart.y)
  const heng_n = norm(out_heng_start.x - in_heng_start.x, out_heng_start.y - in_heng_start.y)
  // 把「沿 +x 偏移 dx」「沿 +y(向下) 偏移 dy」映射为沿切线/法向的向量偏移
  const hoff = (base, dx, dy) => ({
    x: base.x + heng_t.x * dx - heng_n.x * dy,
    y: base.y + heng_t.y * dx - heng_n.y * dy,
  })
  // 把「方向 (dx, dy)」（dx 向右、dy 向下）旋转到切线/法向坐标系
  const hdir = (dx, dy) => norm(heng_t.x * dx - heng_n.x * dy, heng_t.y * dx - heng_n.y * dy)
  // hoff 的展开数组形式（用于 pen.lineTo/quadraticBezierTo/bezierTo 参数展开）
  const hp = (base, dx, dy) => { const p = hoff(base, dx, dy); return [p.x, p.y] }

  // 起笔/收笔是否为切角（4/5/6）、凸笔（1/2）、弯笔（3）
  const isCutStart = start_style_type === 4 || start_style_type === 5 || start_style_type === 6
  const isCutEnd = end_style_type === 4 || end_style_type === 5 || end_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
  const isBendStart = start_style_type === 3
  const isBendEnd = end_style_type === 3
  // 切角(7)/圆形(8) 起笔/收笔样式
  const isQjStart = start_style_type === 7
  const isQjEnd = end_style_type === 7
  const isCircleStart = start_style_type === 8
  const isCircleEnd = end_style_type === 8

  const circlePens = []
  const qjRad = (deg) => (deg * Math.PI) / 180
  const qjNorm = (v) => { const l = Math.sqrt(v.x * v.x + v.y * v.y) || 1; return { x: v.x / l, y: v.y / l } }
  const qjBend = (p0, p1, curvature, center, side) => {
    const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
    const d = qjNorm({ x: p1.x - p0.x, y: p1.y - p0.y })
    let n = { x: -d.y, y: d.x }
    const out = qjNorm({ x: mid.x - center.x, y: mid.y - center.y })
    if (n.x * out.x + n.y * out.y < 0) n = { x: -n.x, y: -n.y }
    return { x: mid.x + curvature * side * 0.5 * n.x, y: mid.y + curvature * side * 0.5 * n.y }
  }

  // 切角方形(7) 起笔：中心 = skelStart，四角沿切向 + 法向
  let qj = null
  if (isQjStart) {
    const side = w
    const vv = Math.max(0, sv)
    const topSlant = -22 * vv, bottomSlant = 13 * vv
    const topDX = -40 * vv, topDY = 0, bottomDX = 0, bottomDY = 15 * vv
    const topCurve = -0.36 * vv, leftCurve = 0.43 * vv, bottomCurve = -0.35 * vv
    const tr = hoff(skelStart, side / 2, -side / 2)
    const br = hoff(skelStart, side / 2, side / 2)
    const tl = hoff(skelStart, -side / 2 + topDX, -side / 2 + side * Math.tan(qjRad(topSlant)) + topDY)
    const bl = hoff(skelStart, -side / 2 + bottomDX, side / 2 + side * Math.tan(qjRad(bottomSlant)) + bottomDY)
    const center = { x: (tl.x + tr.x + br.x + bl.x) / 4, y: (tl.y + tr.y + br.y + bl.y) / 4 }
    const topBend = qjBend(tl, tr, topCurve, center, side)
    const bottomBend = qjBend(br, bl, bottomCurve, center, side)
    const leftBend = qjBend(bl, tl, leftCurve, center, side)
    qj = { tl, bl, tr, br, topBend, leftBend, bottomBend }
  }

  // 切角方形(7) 收笔：中心 = skelEnd
  let qjEnd = null
  if (isQjEnd) {
    const side2 = w
    const ee = Math.max(0, ev)
    const topSlant2 = -22 * ee, bottomSlant2 = 13 * ee
    const topDX2 = 40 * ee, topDY2 = 0, bottomDX2 = 0, bottomDY2 = 15 * ee
    const topCurve2 = -0.36 * ee, rightCurve2 = 0.43 * ee, bottomCurve2 = -0.35 * ee
    const tl2 = hoff(skelEnd, -side2 / 2, -side2 / 2)
    const bl2 = hoff(skelEnd, -side2 / 2, side2 / 2)
    const tr2 = hoff(skelEnd, side2 / 2 + topDX2, -side2 / 2 + side2 * Math.tan(qjRad(topSlant2)) + topDY2)
    const br2 = hoff(skelEnd, side2 / 2 + bottomDX2, side2 / 2 + side2 * Math.tan(qjRad(bottomSlant2)) + bottomDY2)
    const center2 = { x: (tl2.x + tr2.x + br2.x + bl2.x) / 4, y: (tl2.y + tr2.y + br2.y + bl2.y) / 4 }
    const topBend2 = qjBend(tl2, tr2, topCurve2, center2, side2)
    const rightBend2 = qjBend(tr2, br2, rightCurve2, center2, side2)
    const bottomBend2 = qjBend(br2, bl2, bottomCurve2, center2, side2)
    qjEnd = { tl: tl2, bl: bl2, tr: tr2, br: br2, topBend: topBend2, rightBend: rightBend2, bottomBend: bottomBend2 }
  }

  // 切角方形(7)独立组件（不融入主干，末尾 roundJunctionCorners 并集）
  const qjPens = []
  if (isQjStart && qj && sv > 0) {
    const cc = new FP.PenComponent()
    cc.beginPath()
    cc.moveTo(qj.bl.x, qj.bl.y)
    cc.quadraticBezierTo(qj.bottomBend.x, qj.bottomBend.y, qj.br.x, qj.br.y)
    cc.lineTo(qj.tr.x, qj.tr.y)
    cc.quadraticBezierTo(qj.topBend.x, qj.topBend.y, qj.tl.x, qj.tl.y)
    cc.quadraticBezierTo(qj.leftBend.x, qj.leftBend.y, qj.bl.x, qj.bl.y)
    cc.closePath()
    qjPens.push(cc)
  }
  if (isQjEnd && qjEnd && ev > 0) {
    const cc = new FP.PenComponent()
    cc.beginPath()
    cc.moveTo(qjEnd.bl.x, qjEnd.bl.y)
    cc.quadraticBezierTo(qjEnd.bottomBend.x, qjEnd.bottomBend.y, qjEnd.br.x, qjEnd.br.y)
    cc.quadraticBezierTo(qjEnd.rightBend.x, qjEnd.rightBend.y, qjEnd.tr.x, qjEnd.tr.y)
    cc.quadraticBezierTo(qjEnd.topBend.x, qjEnd.topBend.y, qjEnd.tl.x, qjEnd.tl.y)
    cc.lineTo(qjEnd.bl.x, qjEnd.bl.y)
    cc.closePath()
    qjPens.push(cc)
  }

  // 圆形部件（独立月牙组件）
  const pushCircle = (cx, cyy, startAngle, endAngle) => {
    const R = w * 0.8
    const rad = (deg) => (deg * Math.PI) / 180
    const ptOn = (deg) => ({ x: cx + R * Math.cos(rad(deg)), y: cyy - R * Math.sin(rad(deg)) })
    const start = ptOn(startAngle)
    const end = ptOn(endAngle)
    const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
    const away = (() => { const l = Math.hypot(mid.x - cx, mid.y - cyy) || 1; return { x: (mid.x - cx) / l, y: (mid.y - cyy) / l } })()
    const bend = { x: mid.x + (-0.3) * R * away.x, y: mid.y + (-0.3) * R * away.y }
    let a0 = ((startAngle % 360) + 360) % 360, a1 = ((endAngle % 360) + 360) % 360
    let sweep = a1 - a0; if (sweep <= 0) sweep += 360
    const n = Math.max(1, Math.ceil(sweep / 90))
    const arcs = []
    for (let i = 0; i < n; i++) {
      const ss = rad(a0 + (sweep / n) * i), ee = rad(a0 + (sweep / n) * (i + 1))
      const p0 = ptOn(a0 + (sweep / n) * i), p1 = ptOn(a0 + (sweep / n) * (i + 1))
      const half = (ee - ss) / 2, k = (4 / 3) * Math.tan(half / 2)
      arcs.push({ p0, p1, c1: { x: p0.x - k * R * Math.sin(ss), y: p0.y - k * R * Math.cos(ss) }, c2: { x: p1.x + k * R * Math.sin(ee), y: p1.y + k * R * Math.cos(ee) } })
    }
    const cc = new FP.PenComponent()
    cc.beginPath()
    cc.moveTo(start.x, start.y)
    cc.quadraticBezierTo(bend.x, bend.y, end.x, end.y)
    for (let i = arcs.length - 1; i >= 0; i--) {
      const c = arcs[i]
      cc.bezierTo(c.c2.x, c.c2.y, c.c1.x, c.c1.y, c.p0.x, c.p0.y)
    }
    cc.closePath()
    cc.reversePath()
    circlePens.push(cc)
  }
  // 圆形部件整体旋转到切线方向（横起笔豁口朝 +heng_t、收笔豁口朝 -heng_t，水平时 rot=0 与原来一致）
  const hengAngle = Math.atan2(heng_t.y, heng_t.x) * 180 / Math.PI
  const rot = -hengAngle
  if (isCircleStart) {
    pushCircle(skelStart.x, skelStart.y, Math.max(30, 130 - 100 * Math.min(2, Math.max(0, sv))) + rot, 330 - 100 * Math.max(0, Math.min(2, Math.max(0, sv)) - 1) + rot)
  }
  if (isCircleEnd) {
    pushCircle(skelEnd.x, skelEnd.y, 210 + 100 * Math.max(0, Math.min(2, Math.max(0, ev)) - 1) + rot, 50 + 100 * Math.min(Math.min(2, Math.max(0, ev)), 1) + rot)
  }

  const finalizePen = (p) => {
    const all = [p, ...qjPens, ...circlePens]
    if (all.length === 1) return [p]
    const smooth = FP.roundJunctionCorners(all, 15)
    return smooth ? [smooth] : all
  }

  // 切角起笔（下边缘，沿切线/法向）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(in_heng_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng_start, cutW + arcW * 0.5, overshoot * 0.2), ...hp(in_heng_start, cutW + arcW, 0))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(out_heng_start, 0, w * 0.7), ...hp(in_heng_start, cutW * 0.6, overshoot), ...hp(in_heng_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng_start, cutW + back * 0.5, overshoot), ...hp(in_heng_start, cutW + back, 0))
    } else if (t === 6) {
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = hoff(out_heng_start, 0, -topSlant)
      const F = hoff(in_heng_start, leftDx, bottomSlant)
      const topDir = hdir(w * 2.0, topSlant)
      const leftDir = hdir(leftDx, w + 2 * topSlant)
      const bottomDir = hdir(w * 2.0 - leftDx, -bottomSlant)
      const A = { x: C.x + leftDir.x * d, y: C.y + leftDir.y * d }
      const B = { x: C.x + topDir.x * d, y: C.y + topDir.y * d }
      const D = { x: F.x - leftDir.x * d, y: F.y - leftDir.y * d }
      const E = { x: F.x + bottomDir.x * d, y: F.y + bottomDir.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(...hp(in_heng_start, w * 2.0, 0))
    }
  }

  // 切角收笔（上边缘，沿切线/法向）
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(out_heng_end, -cutW, -overshoot))
      pen.quadraticBezierTo(...hp(out_heng_end, -cutW - arcW * 0.5, -overshoot * 0.2), ...hp(out_heng_end, -cutW - arcW, 0))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(in_heng_end, 0, -w * 0.7), ...hp(out_heng_end, -cutW * 0.6, -overshoot), ...hp(out_heng_end, -cutW, -overshoot))
      pen.quadraticBezierTo(...hp(out_heng_end, -cutW - back * 0.5, -overshoot), ...hp(out_heng_end, -cutW - back, 0))
    } else if (t === 6) {
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = hoff(in_heng_end, 0, topSlant)
      const F = hoff(out_heng_end, -leftDx, -bottomSlant)
      const dirCB = hdir(-w * 2.0, -topSlant)
      const leftDir = hdir(-leftDx, -w - 2 * topSlant)
      const dirFB = hdir(-w * 2.0 + leftDx, bottomSlant)
      const A = { x: C.x + leftDir.x * d, y: C.y + leftDir.y * d }
      const B = { x: C.x + dirCB.x * d, y: C.y + dirCB.y * d }
      const D = { x: F.x - leftDir.x * d, y: F.y - leftDir.y * d }
      const E = { x: F.x + dirFB.x * d, y: F.y + dirFB.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(...hp(out_heng_end, -w * 2.0, 0))
    }
  }

  // 起笔下点（下轮廓左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return hoff(in_heng_start, w * 1.7, 0)
    if (start_style_type === 5) return hoff(in_heng_start, w * 1.8, 0)
    if (start_style_type === 6) return hoff(in_heng_start, w * 2.0, 0)
    if (isDecorStart) return hoff(in_heng_start, start_style.decorator_width, 0)
    return { x: in_heng_start.x, y: in_heng_start.y }
  }
  // 收笔上点（上轮廓右端），切角收时为切角终点
  const endTopPoint = () => {
    if (end_style_type === 4) return hoff(out_heng_end, -w * 1.7, 0)
    if (end_style_type === 5) return hoff(out_heng_end, -w * 1.8, 0)
    if (end_style_type === 6) return hoff(out_heng_end, -w * 2.0, 0)
    if (isDecorEnd) return hoff(out_heng_end, -end_style.decorator_width, 0)
    return { x: out_heng_end.x, y: out_heng_end.y }
  }
  // 收笔下点（下轮廓右端），棱形切角收时为主体连接点
  const endBottomPoint = () => {
    if (end_style_type === 6) return hoff(in_heng_end, -w * 2.0, 0)
    return { x: in_heng_end.x, y: in_heng_end.y }
  }

  // 弯笔分支：骨架弯曲 + 描边，非弯笔端应用切角/凸笔
  if (isBendStart || isBendEnd) {
    const bendParam = (v) => {
      const dir = v < 0 ? -1 : 1
      const mag = Math.abs(v)
      const bend = Math.min(mag, 1)
      const thicken = Math.max(0, Math.min(mag, 2) - 1)
      return { dir, bend, thicken }
    }
    const sP = bendParam(sv)
    const eP = bendParam(ev)
    const sDy = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const eDy = w * 0.4 * eP.bend * -eP.dir
    const eExt = w * 0.8 * eP.bend

    const N = 20
    const pts = []
    if (isBendStart) {
      const junc_s = hoff(skelStart, sExt, 0)
      const startPt = hoff(skelStart, -w * 0.5, sDy)
      const p0 = startPt
      const p1 = hoff(skelStart, -w * 0.5 + sDy * sP.dir, 0)
      const p2 = hoff(skelStart, sExt - w * 0.3, 0)
      const p3 = junc_s
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const mt = 1 - t
        pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y })
      }
    } else {
      pts.push({ x: start.x, y: start.y })
    }
    if (isBendEnd) {
      const junc_e = hoff(skelEnd, -eExt, 0)
      const endPt = hoff(skelEnd, w * 0.5, eDy)
      const p0 = junc_e
      const p1 = hoff(skelEnd, -eExt + w * 0.3, 0)
      const p2 = hoff(skelEnd, w * 0.5 + eDy * eP.dir, 0)
      const p3 = endPt
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const mt = 1 - t
        pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y })
      }
    } else {
      pts.push({ x: end.x, y: end.y })
    }

    const total = pts.length - 1
    const halfWAt = (i) => {
      const t = i / total
      const sThick = isBendStart ? w * 0.3 * sP.thicken : 0
      const eThick = isBendEnd ? w * 0.3 * eP.thicken : 0
      const sm = t * t * (3 - 2 * t)
      const sTaper = isBendStart ? (1 - sm) : 0
      const eTaper = isBendEnd ? sm : 0
      return w / 2 + (sThick / 2) * sTaper + (eThick / 2) * eTaper
    }

    const { top, bottom } = offsetOutline(pts, halfWAt)

    // 绘制轮廓：下轮廓 → 收笔 → 上轮廓 → 起笔
    if (isCutStart) {
      const sb = startBottomPoint()
      pen.moveTo(sb.x, sb.y)
    } else if (isDecorStart) {
      const sdw = start_style.decorator_width
      const sdh = start_style.decorator_height
      pen.moveTo(...hp(in_heng_start, 0, sdh))
      pen.lineTo(...hp(in_heng_start, sdw, sdh))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_heng_start, sdw, 0), ...hp(in_heng_start, sdw + start_style.decorator_radius, 0))
      else pen.lineTo(...hp(in_heng_start, sdw, 0))
    } else {
      pen.moveTo(top[0].x, top[0].y)
    }

    // 下轮廓（棱形切角收时停到主体连接点，避免主干下轮廓来回交叉）
    const topEndIdx = end_style_type === 6 ? top.length - 2 : top.length - 1
    for (let i = 1; i <= topEndIdx; i++) pen.lineTo(top[i].x, top[i].y)
    if (end_style_type === 6) pen.lineTo(...hp(in_heng_end, -w * 2.0, 0))

    // 收笔（右边缘）
    if (isCutEnd) {
      drawEndCut()
    } else if (isDecorEnd) {
      const edw = end_style.decorator_width
      const edh = end_style.decorator_height
      pen.lineTo(...hp(in_heng_end, -edw, edh))
      pen.lineTo(...hp(in_heng_end, 0, edh))
      pen.lineTo(...hp(out_heng_end, 0, -edh))
      pen.lineTo(...hp(out_heng_end, -edw, -edh))
      if (end_style_type === 2) pen.quadraticBezierTo(...hp(out_heng_end, -edw, 0), ...hp(out_heng_end, -edw - end_style.decorator_radius, 0))
      else pen.lineTo(...hp(out_heng_end, -edw, 0))
    } else {
      pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    }

    // 上轮廓（切角收时跳过 bottom 最后一个点，因为 drawEndCut 已画到切角终点）
    const bottomEndIdx = (isCutEnd || isDecorEnd) ? bottom.length - 2 : bottom.length - 1
    for (let i = bottomEndIdx; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)

    // 起笔（左边缘）
    if (isCutStart) {
      drawStartCut()
    } else if (isDecorStart) {
      const sdw = start_style.decorator_width
      const sdh = start_style.decorator_height
      const topInT = (start_style_type === 2) ? sdw + start_style.decorator_radius : sdw
      pen.lineTo(...hp(out_heng_start, topInT, 0))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_heng_start, sdw, 0), ...hp(out_heng_start, sdw, -sdh))
      else pen.lineTo(...hp(out_heng_start, sdw, -sdh))
      pen.lineTo(...hp(out_heng_start, 0, -sdh))
    } else {
      pen.lineTo(top[0].x, top[0].y)
    }

    pen.closePath()
    return finalizePen(pen)
  }

  // === 非弯笔 ===
  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）：装饰包裹左右边缘
    const sH = isDecorStart ? start_style.decorator_height : 0
    const sW = isDecorStart ? start_style.decorator_width : 0
    const sR = (isDecorStart && start_style_type === 2) ? start_style.decorator_radius : 0
    const eH = isDecorEnd ? end_style.decorator_height : 0
    const eW = isDecorEnd ? end_style.decorator_width : 0
    const eR = (isDecorEnd && end_style_type === 2) ? end_style.decorator_radius : 0

    if (isDecorStart) {
      pen.moveTo(...hp(in_heng_start, 0, sH))
      pen.lineTo(...hp(in_heng_start, sW, sH))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_heng_start, sW, 0), ...hp(in_heng_start, sW + sR, 0))
      else pen.lineTo(...hp(in_heng_start, sW, 0))
    } else {
      const sb = startBottomPoint()
      pen.moveTo(sb.x, sb.y)
    }

    if (isDecorEnd) {
      const eb = hoff(in_heng_end, -eW - (end_style_type === 2 ? eR : 0), 0)
      pen.lineTo(eb.x, eb.y)
      if (end_style_type === 2) pen.quadraticBezierTo(...hp(in_heng_end, -eW, 0), ...hp(in_heng_end, -eW, eH))
      else pen.lineTo(...hp(in_heng_end, -eW, eH))
      pen.lineTo(...hp(in_heng_end, 0, eH))
      pen.lineTo(...hp(out_heng_end, 0, -eH))
      pen.lineTo(...hp(out_heng_end, -eW, -eH))
      if (end_style_type === 2) pen.quadraticBezierTo(...hp(out_heng_end, -eW, 0), ...hp(out_heng_end, -eW - eR, 0))
      else pen.lineTo(...hp(out_heng_end, -eW, 0))
    } else {
      const eb = endBottomPoint()
      pen.lineTo(eb.x, eb.y)
      if (isCutEnd) drawEndCut()
      else pen.lineTo(...hp(out_heng_end, 0, 0))
    }

    if (isDecorStart) {
      const topInT = (start_style_type === 2) ? sW + sR : sW
      pen.lineTo(...hp(out_heng_start, topInT, 0))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_heng_start, sW, 0), ...hp(out_heng_start, sW, -sH))
      else pen.lineTo(...hp(out_heng_start, sW, -sH))
      pen.lineTo(...hp(out_heng_start, 0, -sH))
    } else {
      const st = start_style_type === 6 ? hoff(out_heng_start, w * 2.0, 0) : { x: out_heng_start.x, y: out_heng_start.y }
      pen.lineTo(st.x, st.y)
      drawStartCut()
    }
    pen.closePath()
    return finalizePen(pen)
  }

  // === 无凸笔：起笔/收笔都是无(0)或切角(4/5/6)或切角方形(7) ===
  const startTop = start_style_type === 6 ? hoff(out_heng_start, w * 2.0, 0) : { x: out_heng_start.x, y: out_heng_start.y }
  const startBottom = startBottomPoint()
  const endTop = endTopPoint()
  const endBottom = endBottomPoint()

  // 主干 pen：完整矩形（切角方形(7)不融入主干，独立组件后 roundJunctionCorners 并集）
  pen.moveTo(startBottom.x, startBottom.y)
  pen.lineTo(endBottom.x, endBottom.y)
  if (isCutEnd) drawEndCut()
  else pen.lineTo(...hp(out_heng_end, 0, 0))
  pen.lineTo(startTop.x, startTop.y)
  if (isCutStart) drawStartCut()
  else pen.lineTo(...hp(in_heng_start, 0, 0))
  pen.closePath()
  return finalizePen(pen)
}
updateGlyphByParams(params, global_params)
