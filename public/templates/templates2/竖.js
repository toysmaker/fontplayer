const ox = 500
const oy = 500
const x0 = 500
const y0 = 250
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
  weight: glyph.getParam('字重') * glyph.getParam('字重比率') || 40,
  originalWeight: glyph.getParam('字重'),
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

const getJointsMap = (data) => {
  let { draggingJoint, deltaX, deltaY } = data
  const jointsMap = Object.assign({}, glyph.tempData)
  switch (draggingJoint.name) {
    case 'end': {
      const horizontal_span_range = glyph.getParamRange('水平延伸')
      deltaX = range(deltaX, horizontal_span_range)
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
  const horizontal_span_range = glyph.getParamRange('水平延伸')
  const vertical_span_range = glyph.getParamRange('竖直延伸')
  const horizontalSpan = range(end.x - start.x, horizontal_span_range)
  const verticalSpan = range(end.y - start.y, vertical_span_range)
  return {
    horizontalSpan,
    verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    horizontalSpan,
    verticalSpan,
    skeletonRefPos,
  } = params
  const { weight } = global_params

  let start, end
  const start_ref = new FP.Joint(
    'start_ref',
    {
      x: x0,
      y: y0,
    },
  )
  const end_ref = new FP.Joint(
    'end_ref',
    {
      x: start_ref.x + horizontalSpan,
      y: start_ref.y + verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x - weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x - weight / 2,
        y: end_ref.y,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x + weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x + weight / 2,
        y: end_ref.y,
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
  // 竖：起笔在上、收笔在下；装饰在起笔右侧、收笔左侧（相对横做90°旋转）
  const { start_style_type, start_style_value, end_style_type, end_style_value, weight } = global_params

  const getDecorStyle = (t, v) => {
    // 竖的凸笔：len 沿笔画方向（竖直），side 垂直方向（左右）
    if (t === 1) return { decorator_len: v * 20, decorator_side: weight * 0.25 }
    else if (t === 2) return { decorator_len: v * 20, decorator_side: weight * 0.25, decorator_radius: 20 }
    return {}
  }

  const start_style = getDecorStyle(start_style_type, start_style_value)
  const end_style = getDecorStyle(end_style_type, end_style_value)

  let { start, end } = skeleton
  const skelStart = FP.clonePoint(start)
  const skelEnd = FP.clonePoint(end)
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start: start, shu_end: end }, weight, { unticlockwise: true })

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

  // 竖的切线（向下）与法向（向左，out=左、in=右）
  const shu_t = norm(skelEnd.x - skelStart.x, skelEnd.y - skelStart.y)
  const shu_n = norm(out_shu_start.x - in_shu_start.x, out_shu_start.y - in_shu_start.y)
  // 把「沿 +x 偏移 dx」「沿 +y(向下) 偏移 dy」映射为沿切线/法向的向量偏移
  // 竖的 +x = 右 = -shu_n，+y = 下 = +shu_t
  const hoff = (base, dx, dy) => ({
    x: base.x - shu_n.x * dx + shu_t.x * dy,
    y: base.y - shu_n.y * dx + shu_t.y * dy,
  })
  // 把「方向 (dx, dy)」（dx 向右、dy 向下）旋转到切线/法向坐标系
  const hdir = (dx, dy) => norm(-shu_n.x * dx + shu_t.x * dy, -shu_n.y * dx + shu_t.y * dy)
  // hoff 的展开数组形式（用于 pen.lineTo/quadraticBezierTo/bezierTo 参数展开）
  const hp = (base, dx, dy) => { const p = hoff(base, dx, dy); return [p.x, p.y] }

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
    const tr = hoff(skelStart, side / 2, side / 2)
    const br = hoff(skelStart, -side / 2, side / 2)
    const tl = hoff(skelStart, side / 2 - side * Math.tan(qjRad(topSlant)) - topDY, -side / 2 + bottomDX)
    const bl = hoff(skelStart, -side / 2 - side * Math.tan(qjRad(bottomSlant)) - bottomDY, -side / 2 + topDX)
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
    const tl2 = hoff(skelEnd, side2 / 2, -side2 / 2)
    const bl2 = hoff(skelEnd, -side2 / 2, -side2 / 2)
    const tr2 = hoff(skelEnd, side2 / 2 - side2 * Math.tan(qjRad(topSlant2)) - topDY2, side2 / 2 + bottomDX2)
    const br2 = hoff(skelEnd, -side2 / 2 - side2 * Math.tan(qjRad(bottomSlant2)) - bottomDY2, side2 / 2 + topDX2)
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
  // 圆形部件整体旋转到切线方向（竖起笔豁口朝 +shu_t、收笔豁口朝 -shu_t，竖直时 rot=-90 与原来的「-90」一致）
  const shuAngle = Math.atan2(shu_t.y, shu_t.x) * 180 / Math.PI
  const rot = -shuAngle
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

  // 切角起笔（上边缘，沿切线/法向），装饰在右侧
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(in_shu_start, overshoot, cutW))
      pen.quadraticBezierTo(...hp(in_shu_start, overshoot * 0.2, cutW + arcW * 0.5), ...hp(in_shu_start, 0, cutW + arcW))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(out_shu_start, w * 0.7, 0), ...hp(in_shu_start, overshoot, cutW * 0.6), ...hp(in_shu_start, overshoot, cutW))
      pen.quadraticBezierTo(...hp(in_shu_start, overshoot, cutW + back * 0.5), ...hp(in_shu_start, 0, cutW + back))
    } else if (t === 6) {
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = hoff(out_shu_start, -sideSlant, 0)
      const F = hoff(in_shu_start, sideSlant, offsetD)
      const dirC2Body = hdir(sideSlant, w * 2.0)
      const dirC2F = hdir(w + 2 * sideSlant, offsetD)
      const dirF2Body = hdir(-sideSlant, w * 2.0 - offsetD)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(...hp(in_shu_start, 0, w * 2.0))
    }
  }

  // 切角收笔（下边缘，沿切线/法向），装饰在左侧
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(out_shu_end, -overshoot, -cutW))
      pen.quadraticBezierTo(...hp(out_shu_end, -overshoot * 0.2, -cutW - arcW * 0.5), ...hp(out_shu_end, 0, -cutW - arcW))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(in_shu_end, -w * 0.7, 0), ...hp(out_shu_end, -overshoot, -cutW * 0.6), ...hp(out_shu_end, -overshoot, -cutW))
      pen.quadraticBezierTo(...hp(out_shu_end, -overshoot, -cutW - back * 0.5), ...hp(out_shu_end, 0, -cutW - back))
    } else if (t === 6) {
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = hoff(in_shu_end, sideSlant, 0)
      const F = hoff(out_shu_end, -sideSlant, -offsetD)
      const dirC2Body = hdir(-sideSlant, -w * 2.0)
      const dirC2F = hdir(-w - 2 * sideSlant, -offsetD)
      const dirF2Body = hdir(sideSlant, -w * 2.0 + offsetD)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(...hp(out_shu_end, 0, -w * 2.0))
    }
  }

  // 起笔左点（左轮廓上端），棱形切角起时为主体连接点
  const startLeftPoint = () => {
    if (start_style_type === 6) return hoff(out_shu_start, 0, w * 2.0)
    return { x: out_shu_start.x, y: out_shu_start.y }
  }
  // 起笔右点（右轮廓上端），切角起时为切角终点
  const startRightPoint = () => {
    if (start_style_type === 4) return hoff(in_shu_start, 0, w * 1.7)
    if (start_style_type === 5) return hoff(in_shu_start, 0, w * 1.8)
    if (start_style_type === 6) return hoff(in_shu_start, 0, w * 2.0)
    if (isDecorStart) return hoff(in_shu_start, 0, start_style.decorator_len)
    return { x: in_shu_start.x, y: in_shu_start.y }
  }
  // 收笔左点（左轮廓下端），切角收时为切角终点
  const endLeftPoint = () => {
    if (end_style_type === 4) return hoff(out_shu_end, 0, -w * 1.7)
    if (end_style_type === 5) return hoff(out_shu_end, 0, -w * 1.8)
    if (end_style_type === 6) return hoff(out_shu_end, 0, -w * 2.0)
    if (isDecorEnd) return hoff(out_shu_end, 0, -end_style.decorator_len)
    return { x: out_shu_end.x, y: out_shu_end.y }
  }
  // 收笔右点（右轮廓下端），棱形切角收时为主体连接点
  const endRightPoint = () => {
    if (end_style_type === 6) return hoff(in_shu_end, 0, -w * 2.0)
    return { x: in_shu_end.x, y: in_shu_end.y }
  }

  // 弯笔分支：骨架弯曲（左右弯）+ 描边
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
    const sDx = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const eDx = w * 0.4 * eP.bend * -eP.dir
    const eExt = w * 0.8 * eP.bend

    const N = 20
    const pts = []
    if (isBendStart) {
      const junc_s = hoff(skelStart, 0, sExt)
      const startPt = hoff(skelStart, sDx, -w * 0.5)
      const p0 = startPt
      const p1 = hoff(skelStart, 0, -w * 0.5 + sDx * sP.dir)
      const p2 = hoff(skelStart, 0, sExt - w * 0.3)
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
      const junc_e = hoff(skelEnd, 0, -eExt)
      const endPt = hoff(skelEnd, eDx, w * 0.5)
      const p0 = junc_e
      const p1 = hoff(skelEnd, 0, -eExt + w * 0.3)
      const p2 = hoff(skelEnd, 0, w * 0.5 + eDx * eP.dir)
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

    if (isCutStart) {
      const sr = startRightPoint()
      pen.moveTo(sr.x, sr.y)
    } else if (isDecorStart) {
      const sds = start_style.decorator_side
      const sdl = start_style.decorator_len
      pen.moveTo(...hp(in_shu_start, sds, 0))
      pen.lineTo(...hp(in_shu_start, sds, sdl))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_shu_start, 0, sdl), ...hp(in_shu_start, 0, sdl + start_style.decorator_radius))
      else pen.lineTo(...hp(in_shu_start, 0, sdl))
    } else {
      pen.moveTo(bottom[0].x, bottom[0].y)
    }

    // 右轮廓（bottom 数组 = 右侧）
    if (isDecorEnd) {
      const rightBottomY = end_style_type === 2 ? -end_style.decorator_len - end_style.decorator_radius : -end_style.decorator_len
      for (let i = 1; i < bottom.length - 1; i++) pen.lineTo(bottom[i].x, bottom[i].y)
      pen.lineTo(...hp(in_shu_end, 0, rightBottomY))
    } else if (end_style_type === 6) {
      for (let i = 1; i < bottom.length - 1; i++) pen.lineTo(bottom[i].x, bottom[i].y)
      pen.lineTo(...hp(in_shu_end, 0, -w * 2.0))
    } else {
      for (let i = 1; i < bottom.length; i++) pen.lineTo(bottom[i].x, bottom[i].y)
    }

    // 收笔（下边缘）
    if (isCutEnd) {
      drawEndCut()
    } else if (isDecorEnd) {
      const eds = end_style.decorator_side
      const edl = end_style.decorator_len
      if (end_style_type === 2) {
        pen.quadraticBezierTo(...hp(in_shu_end, 0, -edl), ...hp(in_shu_end, eds, -edl))
        pen.lineTo(...hp(in_shu_end, eds, 0))
        pen.lineTo(...hp(out_shu_end, -eds, 0))
        pen.lineTo(...hp(out_shu_end, -eds, -edl))
        pen.quadraticBezierTo(...hp(out_shu_end, 0, -edl), ...hp(out_shu_end, 0, -edl - end_style.decorator_radius))
      } else {
        pen.lineTo(...hp(in_shu_end, eds, -edl))
        pen.lineTo(...hp(in_shu_end, eds, 0))
        pen.lineTo(...hp(out_shu_end, -eds, 0))
        pen.lineTo(...hp(out_shu_end, -eds, -edl))
        pen.lineTo(...hp(out_shu_end, 0, -edl))
      }
    } else {
      pen.lineTo(top[top.length - 1].x, top[top.length - 1].y)
    }

    // 左轮廓（top 数组 = 左侧）
    if (isDecorStart) {
      const sds = start_style.decorator_side
      const sdl = start_style.decorator_len
      const leftTopY = start_style_type === 2 ? sdl + start_style.decorator_radius : sdl
      for (let i = top.length - 1; i >= 1; i--) pen.lineTo(top[i].x, top[i].y)
      pen.lineTo(...hp(out_shu_start, 0, leftTopY))
    } else if (start_style_type === 6) {
      for (let i = top.length - 1; i >= 1; i--) pen.lineTo(top[i].x, top[i].y)
      pen.lineTo(...hp(out_shu_start, 0, w * 2.0))
    } else if (isDecorEnd || isCutEnd) {
      for (let i = top.length - 2; i >= 0; i--) pen.lineTo(top[i].x, top[i].y)
    } else {
      for (let i = top.length - 1; i >= 0; i--) pen.lineTo(top[i].x, top[i].y)
    }

    // 起笔（上边缘）
    if (isCutStart) {
      drawStartCut()
    } else if (isDecorStart) {
      const sds = start_style.decorator_side
      const sdl = start_style.decorator_len
      if (start_style_type === 2) {
        pen.quadraticBezierTo(...hp(out_shu_start, 0, sdl), ...hp(out_shu_start, -sds, sdl))
        pen.lineTo(...hp(out_shu_start, -sds, 0))
      } else {
        pen.lineTo(...hp(out_shu_start, -sds, sdl))
        pen.lineTo(...hp(out_shu_start, -sds, 0))
      }
    } else {
      pen.lineTo(bottom[0].x, bottom[0].y)
    }

    pen.closePath()
    return finalizePen(pen)
  }

  // === 非弯笔 ===
  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）：装饰包裹上下边缘
    const sL = isDecorStart ? start_style.decorator_len : 0
    const sS = isDecorStart ? start_style.decorator_side : 0
    const sR = (isDecorStart && start_style_type === 2) ? start_style.decorator_radius : 0
    const eL = isDecorEnd ? end_style.decorator_len : 0
    const eS = isDecorEnd ? end_style.decorator_side : 0
    const eR = (isDecorEnd && end_style_type === 2) ? end_style.decorator_radius : 0

    // 起笔（上边缘）：凸笔右侧凸起
    if (isDecorStart) {
      pen.moveTo(...hp(in_shu_start, sS, 0))
      pen.lineTo(...hp(in_shu_start, sS, sL))
      if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_shu_start, 0, sL), ...hp(in_shu_start, 0, sL + sR))
      else pen.lineTo(...hp(in_shu_start, 0, sL))
    } else {
      const sr = startRightPoint()
      pen.moveTo(sr.x, sr.y)
    }

    // 右轮廓（下到收笔）
    if (isDecorEnd) {
      const rightBottomY = end_style_type === 2 ? -eL - eR : -eL
      pen.lineTo(...hp(in_shu_end, 0, rightBottomY))
    } else {
      const er = endRightPoint()
      pen.lineTo(er.x, er.y)
    }

    // 收笔（下边缘）：凸笔左右凸起
    if (isDecorEnd) {
      if (end_style_type === 2) {
        pen.quadraticBezierTo(...hp(in_shu_end, 0, -eL), ...hp(in_shu_end, eS, -eL))
        pen.lineTo(...hp(in_shu_end, eS, 0))
        pen.lineTo(...hp(out_shu_end, -eS, 0))
        pen.lineTo(...hp(out_shu_end, -eS, -eL))
        pen.quadraticBezierTo(...hp(out_shu_end, 0, -eL), ...hp(out_shu_end, 0, -eL - eR))
      } else {
        pen.lineTo(...hp(in_shu_end, eS, -eL))
        pen.lineTo(...hp(in_shu_end, eS, 0))
        pen.lineTo(...hp(out_shu_end, -eS, 0))
        pen.lineTo(...hp(out_shu_end, -eS, -eL))
        pen.lineTo(...hp(out_shu_end, 0, -eL))
      }
    } else if (isCutEnd) {
      drawEndCut()
    } else {
      pen.lineTo(...hp(out_shu_end, 0, 0))
    }

    // 左轮廓（上到起笔）
    if (isDecorStart) {
      const leftTopY = start_style_type === 2 ? sL + sR : sL
      pen.lineTo(...hp(out_shu_start, 0, leftTopY))
    } else {
      const sl = startLeftPoint()
      pen.lineTo(sl.x, sl.y)
    }

    // 起笔（上边缘）：凸笔左侧凸起
    if (isDecorStart) {
      if (start_style_type === 2) {
        pen.quadraticBezierTo(...hp(out_shu_start, 0, sL), ...hp(out_shu_start, -sS, sL))
        pen.lineTo(...hp(out_shu_start, -sS, 0))
      } else {
        pen.lineTo(...hp(out_shu_start, -sS, sL))
        pen.lineTo(...hp(out_shu_start, -sS, 0))
      }
    } else {
      drawStartCut()
    }
    pen.closePath()
    return finalizePen(pen)
  }

  // === 无凸笔：起笔/收笔都是无(0)或切角(4/5/6)或切角方形(7) ===
  const startRight = startRightPoint()
  const startLeft = startLeftPoint()
  const endRight = endRightPoint()

  // 主干 pen：完整矩形（切角方形(7)不融入主干，独立组件后 roundJunctionCorners 并集）
  pen.moveTo(startRight.x, startRight.y)
  pen.lineTo(endRight.x, endRight.y)
  if (isCutEnd) drawEndCut()
  else pen.lineTo(...hp(out_shu_end, 0, 0))
  pen.lineTo(startLeft.x, startLeft.y)
  if (isCutStart) drawStartCut()
  else pen.lineTo(...hp(in_shu_start, 0, 0))
  pen.closePath()
  return finalizePen(pen)
}
updateGlyphByParams(params, global_params)
