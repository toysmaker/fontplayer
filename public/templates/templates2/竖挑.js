const ox = 500
const oy = 500
const x0 = 420
const y0 = 250
const params = {
  shu_horizontalSpan: glyph.getParam('竖-水平延伸'),
  shu_verticalSpan: glyph.getParam('竖-竖直延伸'),
  tiao_horizontalSpan: glyph.getParam('挑-水平延伸'),
  tiao_verticalSpan: glyph.getParam('挑-竖直延伸'),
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

const distance = (p1, p2) => {
  return Math.sqrt((p1.x - p2.x) * (p1.x - p2.x) + (p1.y - p2.y) * (p1.y - p2.y))
}

const getJointsMap = (data) => {
  let { draggingJoint, deltaX, deltaY } = data
  const jointsMap = Object.assign({}, glyph.tempData)
  switch (draggingJoint.name) {
    case 'shu_end': {
      const horizontal_span_range = glyph.getParamRange('竖-水平延伸')
      deltaX = range(deltaX, horizontal_span_range)
      jointsMap['shu_end'] = {
        x: glyph.tempData['shu_end'].x + deltaX,
        y: glyph.tempData['shu_end'].y + deltaY,
      }
      jointsMap['tiao_start'] = {
        x: glyph.tempData['tiao_start'].x + deltaX,
        y: glyph.tempData['tiao_start'].y + deltaY,
      }
      jointsMap['tiao_end'] = {
        x: glyph.tempData['tiao_end'].x + deltaX,
        y: glyph.tempData['tiao_end'].y + deltaY,
      }
      break
    }
    case 'tiao_start': {
      const horizontal_span_range = glyph.getParamRange('竖-水平延伸')
      deltaX = range(deltaX, horizontal_span_range)
      jointsMap['shu_end'] = {
        x: glyph.tempData['shu_end'].x + deltaX,
        y: glyph.tempData['shu_end'].y + deltaY,
      }
      jointsMap['tiao_start'] = {
        x: glyph.tempData['tiao_start'].x + deltaX,
        y: glyph.tempData['tiao_start'].y + deltaY,
      }
      jointsMap['tiao_end'] = {
        x: glyph.tempData['tiao_end'].x + deltaX,
        y: glyph.tempData['tiao_end'].y + deltaY,
      }
      break
    }
    case 'tiao_end': {
      jointsMap['tiao_end'] = {
        x: glyph.tempData['tiao_end'].x + deltaX,
        y: glyph.tempData['tiao_end'].y + deltaY,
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
  glyph.setParam('竖-水平延伸', _params.shu_horizontalSpan)
  glyph.setParam('竖-竖直延伸', _params.shu_verticalSpan)
  glyph.setParam('挑-水平延伸', _params.tiao_horizontalSpan)
  glyph.setParam('挑-竖直延伸', _params.tiao_verticalSpan)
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
  const { shu_start, shu_end, tiao_start, tiao_end } = jointsMap
  const shu_horizontal_span_range = glyph.getParamRange('竖-水平延伸')
  const shu_vertical_span_range = glyph.getParamRange('竖-竖直延伸')
  const tiao_horizontal_span_range = glyph.getParamRange('挑-水平延伸')
  const tiao_vertical_span_range = glyph.getParamRange('挑-竖直延伸')
  const shu_horizontalSpan = range(shu_end.x - shu_start.x, shu_horizontal_span_range)
  const shu_verticalSpan = range(shu_end.y - shu_start.y, shu_vertical_span_range)
  const tiao_horizontalSpan = range(tiao_end.x - tiao_start.x, tiao_horizontal_span_range)
  const tiao_verticalSpan = range(tiao_start.y - tiao_end.y, tiao_vertical_span_range)
  return {
    shu_horizontalSpan,
    shu_verticalSpan,
    tiao_horizontalSpan,
    tiao_verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    shu_horizontalSpan,
    shu_verticalSpan,
    tiao_horizontalSpan,
    tiao_verticalSpan,
    skeletonRefPos,
  } = params
  const { weight } = global_params

  // 竖
  let shu_start, shu_end
  const shu_start_ref = new FP.Joint(
    'shu_start_ref',
    {
      x: x0,
      y: y0,
    },
  )
  const shu_end_ref = new FP.Joint(
    'shu_end_ref',
    {
      x: shu_start_ref.x + shu_horizontalSpan,
      y: shu_start_ref.y + shu_verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    shu_start = new FP.Joint(
      'shu_start',
      {
        x: shu_start_ref.x - weight / 2,
        y: shu_start_ref.y,
      },
    )
    shu_end = new FP.Joint(
      'shu_end',
      {
        x: shu_end_ref.x - weight / 2,
        y: shu_end_ref.y,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    shu_start = new FP.Joint(
      'shu_start',
      {
        x: shu_start_ref.x + weight / 2,
        y: shu_start_ref.y,
      },
    )
    shu_end = new FP.Joint(
      'shu_end',
      {
        x: shu_end_ref.x + weight / 2,
        y: shu_end_ref.y,
      },
    )
  } else {
    // 默认骨架参考位置，即骨架参考位置为中间实际绘制的骨架位置
    shu_start = new FP.Joint(
      'shu_start',
      {
        x: shu_start_ref.x,
        y: shu_start_ref.y,
      },
    )
    shu_end = new FP.Joint(
      'shu_end',
      {
        x: shu_end_ref.x,
        y: shu_end_ref.y,
      },
    )
  }
  glyph.addJoint(shu_start_ref)
  glyph.addJoint(shu_end_ref)
  glyph.addRefLine(refline(shu_start_ref, shu_end_ref, 'ref'))

  // 挑
  const tiao_start = new FP.Joint(
    'tiao_start',
    {
      x: shu_end.x,
      y: shu_end.y,
    },
  )
  const tiao_end = new FP.Joint(
    'tiao_end',
    {
      x: tiao_start.x + tiao_horizontalSpan,
      y: tiao_start.y - tiao_verticalSpan,
    },
  )

  glyph.addJoint(shu_start)
  glyph.addJoint(shu_end)
  glyph.addJoint(tiao_start)
  glyph.addJoint(tiao_end)

  const skeleton = {
    shu_start,
    shu_end,
    tiao_start,
    tiao_end,
  }

  glyph.addRefLine(refline(shu_start, shu_end))
  glyph.addRefLine(refline(tiao_start, tiao_end))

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

const getComponents = (skeleton) => {
  const {
    weights_variation_power,
    start_style_type,
    start_style_value,
    end_style_type,
    end_style_value,
    turn_style_type,
    turn_style_value,
    bending_degree,
    weight,
  } = global_params

  const getDecorStyle = (t, v) => {
    if (t === 1) return { decorator_len: v * 20, decorator_side: weight * 0.25 }
    else if (t === 2) return { decorator_len: v * 20, decorator_side: weight * 0.25, decorator_radius: 20 }
    return {}
  }

  const start_style = getDecorStyle(start_style_type, start_style_value)
  const end_style = getDecorStyle(end_style_type, end_style_value)

  // 根据骨架计算轮廓关键点
  let {
    shu_start,
    shu_end,
    tiao_start,
    tiao_end,
  } = skeleton

  const skelStart = FP.clonePoint(shu_start)
  shu_start = FP.clonePoint(shu_start)
  tiao_end = FP.clonePoint(tiao_end)
  shu_start = FP.goStraight(shu_end, shu_start, global_params.originalWeight * 0.5)
  tiao_end = FP.goStraight(tiao_start, tiao_end, global_params.originalWeight * 0.5)

  // out指左侧（外侧）轮廓线
  // in指右侧（内侧）轮廓线
  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start, shu_end }, weight, {
    unticlockwise: true,
  })
  const { out_tiao_start, out_tiao_end, in_tiao_start, in_tiao_end } = FP.getLineContours('tiao', { tiao_start, tiao_end }, weight, {
    unticlockwise: true,
  })
  const { corner: out_corner_shu_tiao } = FP.getIntersection(
    { type: 'line', start: out_shu_start, end: out_shu_end },
    { type: 'line', start: out_tiao_start, end: out_tiao_end },
  )
  const { corner: in_corner_shu_tiao } = FP.getIntersection(
    { type: 'line', start: in_shu_start, end: in_shu_end },
    { type: 'line', start: in_tiao_start, end: in_tiao_end },
  )
  const tiao_angle = Math.atan2(tiao_start.y - tiao_end.y, tiao_end.x - tiao_start.x)
  const out_corner_shu_tiao_1 = {
    x: out_corner_shu_tiao.x - weight * Math.sin(tiao_angle),
    y: out_corner_shu_tiao.y - weight * Math.cos(tiao_angle)
  }
  const { corner: out_corner_shu_tiao_2 } = FP.getIntersection(
    { type: 'line', start: out_shu_start, end: out_shu_end },
    { type: 'line', start: in_tiao_start, end: in_tiao_end },
  )

  const w = weight
  const sv = start_style_value
  const ev = end_style_value
  const norm = (x, y) => { const l = Math.sqrt(x * x + y * y) || 1; return { x: x / l, y: y / l } }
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

  // 竖的切线（向下）与法向（向左，out=左、in=右）
  const shu_t = norm(shu_end.x - skelStart.x, shu_end.y - skelStart.y)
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
  const isBendStart = start_style_type === 3
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
  // 切角(7)/圆形(8) 起笔/收笔样式（竖挑：起笔为竖，收笔为挑=钩，不加收笔样式）
  const isQjStart = start_style_type === 7
  const isQjEnd = end_style_type === 7
  const isCircleStart = start_style_type === 8
  const isCircleEnd = end_style_type === 8

  // 切角(7)/圆形(8) 起笔独立组件（照竖.js 起笔几何；收笔为挑=钩，不加收笔样式）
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
  // 圆形部件整体旋转到切线方向（竖起笔豁口朝 +shu_t，竖直时 rot=-90 与原来的「-90」一致）
  const shuAngle = Math.atan2(shu_t.y, shu_t.x) * 180 / Math.PI
  const rot = -shuAngle
  if (isCircleStart) {
    pushCircle(skelStart.x, skelStart.y, Math.max(30, 130 - 100 * Math.min(2, Math.max(0, sv))) + rot, 330 - 100 * Math.max(0, Math.min(2, Math.max(0, sv)) - 1) + rot)
  }

  const finalizePen = (p) => {
    const all = [p, ...qjPens, ...circlePens]
    if (all.length === 1) return [p]
    const smooth = FP.roundJunctionCorners(all, 15)
    return smooth ? [smooth] : all
  }

  // 竖起笔切角（复用竖.js：右切角/右圆角/棱形）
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

  // 起笔左点（竖 out 轮廓上端），切角起时为切角终点
  const startLeftPoint = () => {
    if (start_style_type === 6) return hoff(out_shu_start, 0, w * 2.0)
    if (isDecorStart) return hoff(out_shu_start, 0, start_style.decorator_len)
    return { x: out_shu_start.x, y: out_shu_start.y }
  }
  // 起笔右点（竖 in 轮廓上端），切角起时为切角终点
  const startRightPoint = () => {
    if (start_style_type === 4) return hoff(in_shu_start, 0, w * 1.7)
    if (start_style_type === 5) return hoff(in_shu_start, 0, w * 1.8)
    if (start_style_type === 6) return hoff(in_shu_start, 0, w * 2.0)
    return { x: in_shu_start.x, y: in_shu_start.y }
  }

  // 起笔外侧装饰（竖 out 边，凸笔包裹）
  const drawStartDecorOuter = () => {
    pen.moveTo(...hp(out_shu_start, -start_style.decorator_side, 0))
    pen.lineTo(...hp(out_shu_start, -start_style.decorator_side, start_style.decorator_len))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_shu_start, 0, start_style.decorator_len), ...hp(out_shu_start, 0, start_style.decorator_len + start_style.decorator_radius))
    else pen.lineTo(...hp(out_shu_start, 0, start_style.decorator_len))
  }
  // 起笔内侧装饰（竖 in 边，凸笔包裹）
  const drawStartDecorInner = () => {
    const rightTopY = start_style_type === 2 ? start_style.decorator_len + start_style.decorator_radius : start_style.decorator_len
    pen.lineTo(...hp(in_shu_start, 0, rightTopY))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_shu_start, 0, start_style.decorator_len), ...hp(in_shu_start, start_style.decorator_side, start_style.decorator_len))
    else pen.lineTo(...hp(in_shu_start, start_style.decorator_side, start_style.decorator_len))
    pen.lineTo(...hp(in_shu_start, start_style.decorator_side, 0))
    pen.lineTo(...hp(out_shu_start, -start_style.decorator_side, 0))
  }

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  // 弯笔起笔分支：骨架弯曲 + offsetOutline 描边
  if (isBendStart) {
    const bendParam = (v) => { const dir = v < 0 ? -1 : 1; const mag = Math.abs(v); const bend = Math.min(mag, 1); return { dir, bend } }
    const sP = bendParam(sv)
    const sDx = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const N = 20
    const pts = []
    const junc_s = hoff(skelStart, 0, sExt)
    const startPt = hoff(skelStart, sDx, -w * 0.5)
    const p0 = startPt
    const p1 = hoff(skelStart, 0, -w * 0.5 + sDx * sP.dir)
    const p2 = hoff(skelStart, 0, sExt - w * 0.3)
    const p3 = junc_s
    for (let i = 0; i <= N; i++) { const t = i / N; const mt = 1 - t; pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y }) }
    const { top, bottom } = offsetOutline(pts, w / 2)
    pen.moveTo(top[0].x, top[0].y)
    for (let i = 1; i < top.length; i++) pen.lineTo(top[i].x, top[i].y)
    pen.lineTo(out_corner_shu_tiao_2.x, out_corner_shu_tiao_2.y)
    pen.lineTo(out_corner_shu_tiao_1.x, out_corner_shu_tiao_1.y)
    pen.lineTo(out_corner_shu_tiao.x, out_corner_shu_tiao.y)
    pen.lineTo(out_tiao_end.x, out_tiao_end.y)
    pen.lineTo(in_tiao_end.x, in_tiao_end.y)
    pen.lineTo(in_corner_shu_tiao.x, in_corner_shu_tiao.y)
    pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    for (let i = bottom.length - 2; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)
    pen.closePath()
    return finalizePen(pen)
  }

  // 按逆时针方向绘制轮廓
  // 绘制左侧（外侧）轮廓
  if (isDecorStart) {
    drawStartDecorOuter()
  } else {
    const sl = startLeftPoint()
    pen.moveTo(sl.x, sl.y)
  }
  pen.lineTo(out_corner_shu_tiao_2.x, out_corner_shu_tiao_2.y)
  pen.lineTo(out_corner_shu_tiao_1.x, out_corner_shu_tiao_1.y)
  pen.lineTo(out_corner_shu_tiao.x, out_corner_shu_tiao.y)
  pen.lineTo(out_tiao_end.x, out_tiao_end.y)

  // 绘制轮廓连接线
  pen.lineTo(in_tiao_end.x, in_tiao_end.y)

  // 绘制右侧（内侧）轮廓
  pen.lineTo(in_corner_shu_tiao.x, in_corner_shu_tiao.y)
  if (isDecorStart) {
    drawStartDecorInner()
  } else if (isCutStart) {
    const sr = startRightPoint()
    pen.lineTo(sr.x, sr.y)
    drawStartCut()
  } else {
    pen.lineTo(in_shu_start.x, in_shu_start.y)
    pen.lineTo(out_shu_start.x, out_shu_start.y)
  }


  // // 按顺时针方向绘制轮廓
  // // 绘制右侧（内侧）轮廓
  // if (start_style_type === 0) {
  //   // 无起笔样式
  //   pen.moveTo(in_shu_start.x, in_shu_start.y)
  // } else if (start_style_type === 1) {
  //   // 起笔左右凸起长方形
  //   pen.moveTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y)
  //   pen.lineTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y + start_style.start_style_decorator_height)
  //   pen.lineTo(in_shu_start.x, in_shu_start.y + start_style.start_style_decorator_height)
  // } else if (start_style_type === 2) {
  //   // 起笔左右凸起长方形，长方形内侧转角为圆角
  //   pen.moveTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y)
  //   pen.lineTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y + start_style.start_style_decorator_height)
  //   pen.quadraticBezierTo(
  //     in_shu_start.x,
  //     in_shu_start.y + start_style.start_style_decorator_height,
  //     in_shu_start.x,
  //     in_shu_start.y + start_style.start_style_decorator_height + start_style.start_style_decorator_radius,
  //   )
  // }
  // pen.lineTo(in_corner_shu_tiao.x, in_corner_shu_tiao.y)
  // pen.lineTo(in_tiao_end.x, in_tiao_end.y)

  // // 绘制轮廓连接线
  // pen.lineTo(out_tiao_end.x, out_tiao_end.y)

  // // 绘制左侧（外侧）轮廓
  // pen.lineTo(out_corner_shu_tiao.x, out_corner_shu_tiao.y)
  // pen.lineTo(out_corner_shu_tiao_1.x, out_corner_shu_tiao_1.y)
  // pen.lineTo(out_corner_shu_tiao_2.x, out_corner_shu_tiao_2.y)
  // if (start_style_type === 0) {
  //   // 无起笔样式
  //   pen.lineTo(out_shu_start.x, out_shu_start.y)
  // } else if (start_style_type === 1) {
  //   // 起笔上下凸起长方形
  //   pen.lineTo(out_shu_start.x, out_shu_start.y + start_style.start_style_decorator_height)
  //   pen.lineTo(out_shu_start.x - start_style.start_style_decorator_width, out_shu_start.y + start_style.start_style_decorator_height)
  //   pen.lineTo(out_shu_start.x - start_style.start_style_decorator_width, out_shu_start.y)
  // } else if (start_style_type === 2) {
  //   // 起笔上下凸起长方形，长方形内侧转角为圆角
  //   pen.lineTo(
  //     out_shu_start.x,
  //     out_shu_start.y + start_style.start_style_decorator_height + start_style.start_style_decorator_radius,
  //   )
  //   pen.quadraticBezierTo(
  //     out_shu_start.x,
  //     out_shu_start.y + start_style.start_style_decorator_height,
  //     out_shu_start.x - start_style.start_style_decorator_width,
  //     out_shu_start.y + start_style.start_style_decorator_height,
  //   )
  //   pen.lineTo(out_shu_start.x - start_style.start_style_decorator_width, out_shu_start.y)
  // }

  // // 绘制轮廓连接线
  // if (start_style_type === 0) {
  //   // 无起笔样式
  //   pen.lineTo(in_shu_start.x, in_shu_start.y)
  // } else if (start_style_type === 1) {
  //   // 起笔上下凸起长方形
  //   pen.lineTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y)
  // } else if (start_style_type === 2) {
  //   // 起笔上下凸起长方形，长方形内侧转角为圆角
  //   pen.lineTo(in_shu_start.x + start_style.start_style_decorator_width, in_shu_start.y)
  // }

  pen.closePath()
  return finalizePen(pen)
}

updateGlyphByParams(params, global_params)