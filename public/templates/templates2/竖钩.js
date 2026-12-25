const ox = 500
const oy = 500
const x0 = 500
const y0 = 250
const params = {
  shu_horizontalSpan: glyph.getParam('竖-水平延伸'),
  shu_verticalSpan: glyph.getParam('竖-竖直延伸'),
  gou_horizontalSpan: glyph.getParam('钩-水平延伸'),
  gou_verticalSpan: glyph.getParam('钩-竖直延伸'),
  skeletonRefPos: glyph.getParam('参考位置'),
}
const global_params = {
  weights_variation_power: glyph.getParam('字重变化'),
  start_style_type: glyph.getParam('起笔风格'),
  start_style_value: glyph.getParam('起笔数值'),
  turn_style_type: glyph.getParam('转角风格'),
  turn_style_value: glyph.getParam('转角数值'),
  end_style_type: glyph.getParam('收笔风格'),
  end_style_value: glyph.getParam('收笔数值'),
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
      jointsMap['gou_start'] = {
        x: glyph.tempData['gou_start'].x + deltaX,
        y: glyph.tempData['gou_start'].y + deltaY,
      }
      jointsMap['gou_end'] = {
        x: glyph.tempData['gou_end'].x + deltaX,
        y: glyph.tempData['gou_end'].y + deltaY,
      }
      break
    }
    case 'gou_start': {
      const horizontal_span_range = glyph.getParamRange('竖-水平延伸')
      deltaX = range(deltaX, horizontal_span_range)
      jointsMap['shu_end'] = {
        x: glyph.tempData['shu_end'].x + deltaX,
        y: glyph.tempData['shu_end'].y + deltaY,
      }
      jointsMap['gou_start'] = {
        x: glyph.tempData['gou_start'].x + deltaX,
        y: glyph.tempData['gou_start'].y + deltaY,
      }
      jointsMap['gou_end'] = {
        x: glyph.tempData['gou_end'].x + deltaX,
        y: glyph.tempData['gou_end'].y + deltaY,
      }
      break
    }
    case 'gou_end': {
      jointsMap['gou_end'] = {
        x: glyph.tempData['gou_end'].x + deltaX,
        y: glyph.tempData['gou_end'].y + deltaY,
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
  glyph.setParam('钩-水平延伸', _params.gou_horizontalSpan)
  glyph.setParam('钩-竖直延伸', _params.gou_verticalSpan)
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
  const { shu_start, shu_end, gou_start, gou_end } = jointsMap
  const shu_horizontal_span_range = glyph.getParamRange('竖-水平延伸')
  const shu_vertical_span_range = glyph.getParamRange('竖-竖直延伸')
  const gou_horizontal_span_range = glyph.getParamRange('钩-水平延伸')
  const gou_vertical_span_range = glyph.getParamRange('钩-竖直延伸')
  const shu_horizontalSpan = range(shu_end.x - shu_start.x, shu_horizontal_span_range)
  const shu_verticalSpan = range(shu_end.y - shu_start.y, shu_vertical_span_range)
  const gou_horizontalSpan = range(gou_start.x - gou_end.x, gou_horizontal_span_range)
  const gou_verticalSpan = range(gou_end.y - gou_start.y, gou_vertical_span_range)
  return {
    shu_horizontalSpan,
    shu_verticalSpan,
    gou_horizontalSpan,
    gou_verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    shu_horizontalSpan,
    shu_verticalSpan,
    gou_horizontalSpan,
    gou_verticalSpan,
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

  // 钩
  const gou_start = new FP.Joint(
    'gou_start',
    {
      x: shu_end.x,
      y: shu_end.y,
    },
  )
  const gou_end = new FP.Joint(
    'gou_end',
    {
      x: gou_start.x - gou_horizontalSpan,
      y: gou_start.y + gou_verticalSpan,
    },
  )

  glyph.addJoint(shu_start)
  glyph.addJoint(shu_end)
  glyph.addJoint(gou_start)
  glyph.addJoint(gou_end)

  const skeleton = {
    shu_start,
    shu_end,
    gou_start,
    gou_end,
  }

  glyph.addRefLine(refline(shu_start, shu_end))
  glyph.addRefLine(refline(gou_start, gou_end))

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
  const {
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

  const getDistance = (p1, p2) => {
    if(!p1 || !p2) return 0
    return Math.sqrt((p1.x - p2.x) * (p1.x - p2.x) + (p1.y - p2.y) * (p1.y - p2.y))
  }

  const getRadiusPoint = (options) => {
    const { start, end, radius } = options
    const angle = Math.atan2(end.y - start.y, end.x - start.x)
    const point = {
      x: start.x + Math.cos(angle) * radius,
      y: start.y + Math.sin(angle) * radius,
    }
    return point
  }

  // 根据骨架计算轮廓关键点
  let {
    shu_start,
    shu_end,
    gou_start,
    gou_end,
  } = skeleton

  const skelStart = FP.clonePoint(shu_start)
  shu_start = FP.clonePoint(shu_start)
  gou_end = FP.clonePoint(gou_end)
  shu_start = FP.goStraight(shu_end, shu_start, global_params.originalWeight * 0.5)
  gou_end = FP.goStraight(gou_start, gou_end, global_params.originalWeight * 0.5)

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start, shu_end }, weight)
  const { out_gou_start, out_gou_end, in_gou_start, in_gou_end } = FP.getLineContours('gou', { gou_start, gou_end }, weight)
  const { corner: in_corner_shu_gou } = FP.getIntersection(
    { type: 'line', start: in_shu_start, end: in_shu_end },
    { type: 'line', start: in_gou_start, end: in_gou_end },
  )
  const { corner: out_corner_shu_gou } = FP.getIntersection(
    { type: 'line', start: out_shu_start, end: out_shu_end },
    { type: 'line', start: out_gou_start, end: out_gou_end },
  )

  // 计算竖钩拐角处内外圆角相关的点与数据
  let in_radius = 30 * bending_degree
  let out_radius = 30 * bending_degree
  const in_radius_min_length = Math.min(
    getDistance(in_corner_shu_gou, in_gou_end),
    getDistance(in_corner_shu_gou, in_shu_start),
  )
  const out_radius_min_length = Math.min(
    getDistance(gou_start, gou_end),
    getDistance(shu_start, shu_end),
  )
  if (in_radius >= in_radius_min_length) {
    in_radius = in_radius_min_length
  }
  if (out_radius >= out_radius_min_length) {
    out_radius = out_radius_min_length
  }
  const in_radius_start = {
    x: in_shu_end.x,
    y: in_corner_shu_gou.y - in_radius,
  }
  const in_radius_end = getRadiusPoint({
    start: in_corner_shu_gou,
    end: in_gou_end,
    radius: in_radius,
  })
  const out_radius_start = {
    x: out_shu_end.x,
    y: out_shu_end.y - out_radius,
  }
  const out_radius_end = getRadiusPoint({
    start: out_gou_start,
    end: out_gou_end,
    radius: out_radius,
  })

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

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


  const isCutStart = start_style_type === 4 || start_style_type === 5 || start_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isBendStart = start_style_type === 3

  // 竖起笔变量（竖 out=右，in=左，镜像竖.js）
  const shu_out_x = out_shu_start.x
  const shu_in_x = in_shu_start.x
  const shu_top = out_shu_start.y

  // 竖起笔切角（镜像竖.js：右切角→左切角，棱形尖朝右）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(shu_in_x - overshoot, shu_top + cutW)
      pen.quadraticBezierTo(shu_in_x - overshoot * 0.2, shu_top + cutW + arcW * 0.5, shu_in_x, shu_top + cutW + arcW)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(shu_out_x - w * 0.7, shu_top, shu_in_x - overshoot, shu_top + cutW * 0.6, shu_in_x - overshoot, shu_top + cutW)
      pen.quadraticBezierTo(shu_in_x - overshoot, shu_top + cutW + back * 0.5, shu_in_x, shu_top + cutW + back)
    } else if (t === 6) {
      const bodyY = shu_top + w * 2.0
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: shu_out_x + sideSlant, y: shu_top }
      const F = { x: shu_in_x - sideSlant, y: shu_top + offsetD }
      const dirC2Body = norm(shu_out_x - C.x, bodyY - C.y)
      const dirC2F = norm(F.x - C.x, F.y - C.y)
      const dirF2Body = norm(shu_in_x - F.x, bodyY - F.y)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(shu_in_x, bodyY)
    }
  }

  // 起笔内侧点（竖 in=左 轮廓上端），切角起时为切角终点
  const startInPoint = () => {
    if (start_style_type === 4) return { x: shu_in_x, y: shu_top + w * 1.7 }
    if (start_style_type === 5) return { x: shu_in_x, y: shu_top + w * 1.8 }
    if (start_style_type === 6) return { x: shu_in_x, y: shu_top + w * 2.0 }
    if (isDecorStart) return { x: shu_in_x, y: shu_top + start_style.decorator_len }
    return { x: shu_in_x, y: shu_top }
  }
  // 起笔外侧点（竖 out=右 轮廓上端），棱形切角起时为主体连接点
  const startOutPoint = () => {
    if (start_style_type === 6) return { x: shu_out_x, y: shu_top + w * 2.0 }
    return { x: shu_out_x, y: shu_top }
  }

  // 起笔内侧装饰（竖 in=左 边，凸笔包裹）
  const drawStartDecorInner = () => {
    pen.moveTo(shu_in_x - start_style.decorator_side, shu_top)
    pen.lineTo(shu_in_x - start_style.decorator_side, shu_top + start_style.decorator_len)
    if (start_style_type === 2) pen.quadraticBezierTo(shu_in_x, shu_top + start_style.decorator_len, shu_in_x, shu_top + start_style.decorator_len + start_style.decorator_radius)
    else pen.lineTo(shu_in_x, shu_top + start_style.decorator_len)
  }
  // 起笔外侧装饰（竖 out=右 边，凸笔包裹）
  const drawStartDecorOuter = () => {
    const outTopY = start_style_type === 2 ? shu_top + start_style.decorator_len + start_style.decorator_radius : shu_top + start_style.decorator_len
    pen.lineTo(shu_out_x, outTopY)
    if (start_style_type === 2) pen.quadraticBezierTo(shu_out_x, shu_top + start_style.decorator_len, shu_out_x + start_style.decorator_side, shu_top + start_style.decorator_len)
    else pen.lineTo(shu_out_x + start_style.decorator_side, shu_top + start_style.decorator_len)
    pen.lineTo(shu_out_x + start_style.decorator_side, shu_top)
    pen.lineTo(shu_in_x - start_style.decorator_side, shu_top)
  }

  // 中间轮廓（竖 in=左 边 → 钩 in 边）
  const drawInnerToEnd = () => {
    pen.lineTo(in_radius_start.x, in_radius_start.y)
    pen.quadraticBezierTo(in_corner_shu_gou.x, in_corner_shu_gou.y, in_radius_end.x, in_radius_end.y)
    pen.lineTo(in_gou_end.x, in_gou_end.y)
  }
  // 中间轮廓（钩 out 边 → 竖 out=右 边）
  const drawOuterToStart = () => {
    pen.lineTo(out_gou_end.x, out_gou_end.y)
    pen.lineTo(out_radius_end.x, out_radius_end.y)
    pen.quadraticBezierTo(out_corner_shu_gou.x, out_corner_shu_gou.y, out_radius_start.x, out_radius_start.y)
  }

  // 弯笔起笔分支：骨架弯曲 + offsetOutline 描边
  if (isBendStart) {
    const bendParam = (v) => { const dir = v < 0 ? -1 : 1; const mag = Math.abs(v); const bend = Math.min(mag, 1); return { dir, bend } }
    const sP = bendParam(sv)
    const sDx = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const N = 20
    const pts = []
    const junc_s = { x: skelStart.x, y: skelStart.y + sExt }
    const startPt = { x: skelStart.x + sDx, y: skelStart.y - w * 0.5 }
    const p0 = startPt
    const p1 = { x: skelStart.x, y: startPt.y + sDx * sP.dir }
    const p2 = { x: skelStart.x, y: junc_s.y - w * 0.3 }
    const p3 = junc_s
    for (let i = 0; i <= N; i++) { const t = i / N; const mt = 1 - t; pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y }) }
    const { top, bottom } = offsetOutline(pts, w / 2)
    pen.moveTo(top[0].x, top[0].y)
    for (let i = 1; i < top.length; i++) pen.lineTo(top[i].x, top[i].y)
    drawInnerToEnd()
    drawOuterToStart()
    pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    for (let i = bottom.length - 2; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)
    pen.closePath()
    return [ pen ]
  }

  if (isDecorStart) {
    // 凸笔（1/2）分支
    drawStartDecorInner()
    drawInnerToEnd()
    drawOuterToStart()
    drawStartDecorOuter()
  } else {
    // 无凸笔分支（含切角 4/5/6）
    const si = startInPoint()
    const so = startOutPoint()
    pen.moveTo(si.x, si.y)
    drawInnerToEnd()
    drawOuterToStart()
    pen.lineTo(so.x, so.y)
    if (isCutStart) drawStartCut()
    else pen.lineTo(shu_in_x, shu_top)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)
