const ox = 500
const oy = 500
const x0 = 250
const y0 = 250
const params = {
  shu_horizontalSpan: glyph.getParam('竖-水平延伸'),
  shu_verticalSpan: glyph.getParam('竖-竖直延伸'),
  zhe_horizontalSpan: glyph.getParam('折-水平延伸'),
  zhe_verticalSpan: glyph.getParam('折-竖直延伸'),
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
      jointsMap['shu_end'] = {
        x: glyph.tempData['shu_end'].x + deltaX,
        y: glyph.tempData['shu_end'].y + deltaY,
      }
      jointsMap['zhe_start'] = {
        x: glyph.tempData['zhe_start'].x + deltaX,
        y: glyph.tempData['zhe_start'].y + deltaY,
      }
      jointsMap['zhe_end'] = {
        x: glyph.tempData['zhe_end'].x + deltaX,
        y: glyph.tempData['zhe_end'].y + deltaY,
      }
      break
    }
    case 'zhe_start': {
      jointsMap['shu_end'] = {
        x: glyph.tempData['shu_end'].x + deltaX,
        y: glyph.tempData['shu_end'].y + deltaY,
      }
      jointsMap['zhe_start'] = {
        x: glyph.tempData['zhe_start'].x + deltaX,
        y: glyph.tempData['zhe_start'].y + deltaY,
      }
      jointsMap['zhe_end'] = {
        x: glyph.tempData['zhe_end'].x + deltaX,
        y: glyph.tempData['zhe_end'].y + deltaY,
      }
      break
    }
    case 'zhe_end': {
      const vertical_span_range = glyph.getParamRange('折-竖直延伸')
      deltaY = range(deltaY, vertical_span_range)
      jointsMap['zhe_end'] = {
        x: glyph.tempData['zhe_end'].x + deltaX,
        y: glyph.tempData['zhe_end'].y + deltaY,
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
  glyph.setParam('折-水平延伸', _params.zhe_horizontalSpan)
  glyph.setParam('折-竖直延伸', _params.zhe_verticalSpan)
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
  const { shu_start, shu_end, zhe_start, zhe_end } = jointsMap
  const shu_horizontal_span_range = glyph.getParamRange('竖-水平延伸')
  const shu_vertical_span_range = glyph.getParamRange('竖-竖直延伸')
  const zhe_horizontal_span_range = glyph.getParamRange('折-水平延伸')
  const zhe_vertical_span_range = glyph.getParamRange('折-竖直延伸')
  const shu_horizontalSpan = range(shu_end.x - shu_start.x, shu_horizontal_span_range)
  const shu_verticalSpan = range(shu_end.y - shu_start.y, shu_vertical_span_range)
  const zhe_horizontalSpan = range(zhe_end.x - zhe_start.x, zhe_horizontal_span_range)
  const zhe_verticalSpan = range(zhe_start.y - zhe_end.y, zhe_vertical_span_range)
  return {
    shu_horizontalSpan,
    shu_verticalSpan,
    zhe_horizontalSpan,
    zhe_verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    shu_horizontalSpan,
    shu_verticalSpan,
    zhe_horizontalSpan,
    zhe_verticalSpan,
    skeletonRefPos,
  } = params
  const { weight } = global_params

  // 竖
  const shu_start = new FP.Joint(
    'shu_start',
    {
      x: x0,
      y: y0,
    },
  )
  const shu_end = new FP.Joint(
    'shu_end',
    {
      x: shu_start.x + shu_horizontalSpan,
      y: shu_start.y + shu_verticalSpan,
    },
  )

  // 折
  let zhe_start, zhe_end
  const zhe_start_ref = new FP.Joint(
    'zhe_start_ref',
    {
      x: shu_start.x + shu_horizontalSpan,
      y: shu_start.y + shu_verticalSpan,
    },
  )
  const zhe_end_ref = new FP.Joint(
    'zhe_end_ref',
    {
      x: zhe_start_ref.x + zhe_horizontalSpan,
      y: zhe_start_ref.y - zhe_verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    zhe_start = new FP.Joint(
      'zhe_start',
      {
        x: zhe_start_ref.x,
        y: zhe_start_ref.y + weight / 2,
      },
    )
    zhe_end = new FP.Joint(
      'zhe_end',
      {
        x: zhe_end_ref.x,
        y: zhe_end_ref.y + weight / 2,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    zhe_start = new FP.Joint(
      'zhe_start',
      {
        x: zhe_start_ref.x,
        y: zhe_start_ref.y - weight / 2,
      },
    )
    zhe_end = new FP.Joint(
      'zhe_end',
      {
        x: zhe_end_ref.x,
        y: zhe_end_ref.y - weight / 2,
      },
    )
  } else {
    // 默认骨架参考位置，即骨架参考位置为中间实际绘制的骨架位置
    zhe_start = new FP.Joint(
      'zhe_start',
      {
        x: zhe_start_ref.x,
        y: zhe_start_ref.y,
      },
    )
    zhe_end = new FP.Joint(
      'zhe_end',
      {
        x: zhe_end_ref.x,
        y: zhe_end_ref.y,
      },
    )
  }
  glyph.addJoint(zhe_start_ref)
  glyph.addJoint(zhe_end_ref)
  glyph.addRefLine(refline(zhe_start_ref, zhe_end_ref, 'ref'))

  glyph.addJoint(shu_start)
  glyph.addJoint(shu_end)
  glyph.addJoint(zhe_start)
  glyph.addJoint(zhe_end)

  const skeleton = {
    shu_start,
    shu_end,
    zhe_start,
    zhe_end,
  }

  glyph.addRefLine(refline(shu_start, shu_end))
  glyph.addRefLine(refline(zhe_start, zhe_end))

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
    zhe_start,
    zhe_end,
  } = skeleton

  const skelStart = FP.clonePoint(shu_start)
  const skelEnd = FP.clonePoint(zhe_end)
  shu_start = FP.clonePoint(shu_start)
  zhe_end = FP.clonePoint(zhe_end)
  shu_start = FP.goStraight(shu_end, shu_start, global_params.originalWeight * 0.5)
  zhe_end = FP.goStraight(zhe_start, zhe_end, global_params.originalWeight * 0.5)

  // out指左侧（外侧）轮廓线
  // in指右侧（内侧）轮廓线
  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start, shu_end }, weight, {
    unticlockwise: true,
  })
  const { out_zhe_start, out_zhe_end, in_zhe_start, in_zhe_end } = FP.getLineContours('zhe', { zhe_start, zhe_end }, weight, {
    unticlockwise: true,
  })
  const { corner: in_corner_shu_zhe } = FP.getIntersection(
    { type: 'line', start: in_shu_start, end: in_shu_end },
    { type: 'line', start: in_zhe_start, end: in_zhe_end },
  )
  const { corner: out_corner_shu_zhe } = FP.getIntersection(
    { type: 'line', start: out_shu_start, end: out_shu_end },
    { type: 'line', start: out_zhe_start, end: out_zhe_end },
  )

  // 计算竖折拐角处内外圆角相关的点与数据
  let in_radius_shu_zhe = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_shu_zhe = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
  // 如果in_radius超出竖或折长度，取竖或折的最小长度
  const in_radius_min_length_shu_zhe = Math.min(
    getDistance(in_corner_shu_zhe, in_shu_start),
    getDistance(in_corner_shu_zhe, in_zhe_end),
  )
  const out_radius_min_length_shu_zhe = Math.min(
    getDistance(out_zhe_end, out_shu_start),
    getDistance(out_zhe_start, out_zhe_end),
  )
  if (in_radius_shu_zhe >= in_radius_min_length_shu_zhe) {
    in_radius_shu_zhe = in_radius_min_length_shu_zhe
  }
  if (out_radius_shu_zhe >= out_radius_min_length_shu_zhe) {
    out_radius_shu_zhe = out_radius_min_length_shu_zhe
  }
  const in_radius_start_shu_zhe = getRadiusPoint({
    start: in_corner_shu_zhe,
    end: in_shu_start,
    radius: in_radius_shu_zhe,
  })
  const in_radius_end_shu_zhe = getRadiusPoint({
    start: in_corner_shu_zhe,
    end: in_zhe_end,
    radius: in_radius_shu_zhe,
  })
  const out_radius_start_shu_zhe = getRadiusPoint({
    start: out_corner_shu_zhe,
    end: out_shu_start,
    radius: out_radius_shu_zhe,
  })
  const out_radius_end_shu_zhe = getRadiusPoint({
    start: out_corner_shu_zhe,
    end: out_zhe_end,
    radius: out_radius_shu_zhe,
  })

  let turn_data = {}
  if (turn_style_type === 1) {
    // 计算转角风格1（凸起，圆滑连接）所需要的数据
    const turn_length = 20 * turn_style_value
    const inner_angle = Math.PI / 2
    const mid_angle = Math.PI / 4
    const inner_corner_length = weight
    const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
    const turn_control_1 = getRadiusPoint({
      start: out_corner_shu_zhe,
      end: out_shu_start,
      radius: corner_radius,
    })
    const turn_start_1 = getRadiusPoint({
      start: turn_control_1,
      end: out_shu_start,
      radius: corner_radius,
    })
    const turn_end_1 = {
      x: turn_control_1.x - turn_length * Math.cos(mid_angle),
      y: turn_control_1.y + turn_length * Math.sin(mid_angle),
    }
    const turn_control_2 = getRadiusPoint({
      start: out_corner_shu_zhe,
      end: out_zhe_end,
      radius: corner_radius,
    })
    const turn_start_2 = getRadiusPoint({
      start: turn_control_2,
      end: out_zhe_end,
      radius: corner_radius,
    })
    const turn_end_2 = {
      x: turn_control_2.x - turn_length * Math.cos(mid_angle),
      y: turn_control_2.y + turn_length * Math.sin(mid_angle),
    }
    turn_data = {
      turn_start_1,
      turn_control_1,
      turn_end_1,
      turn_start_2,
      turn_control_2,
      turn_end_2,
    }
  }

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  const w = weight
  const sv = start_style_value
  const ev = end_style_value
  const norm = (x, y) => { const l = Math.sqrt(x * x + y * y) || 1; return { x: x / l, y: y / l } }
  // 折收笔变量：切线（指向收笔端）与 out 法向（in→out）
  const zhe_t = norm(zhe_end.x - zhe_start.x, zhe_end.y - zhe_start.y)
  const zhe_n = norm(out_zhe_end.x - in_zhe_end.x, out_zhe_end.y - in_zhe_end.y)

  // 竖切线（指向收笔端）与法向（out=左、in=右，out-in=左）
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
  const isCutEnd = end_style_type === 4 || end_style_type === 5 || end_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
  const isBendStart = start_style_type === 3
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

  // 起笔=竖，照竖.js 起笔切角几何（shu_t/shu_n + hoff，中心=骨架起点）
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

  // 收笔=横，照横.js 收笔切角几何，沿折切线/法向旋转
  let qjEnd = null
  if (isQjEnd) {
    const side2 = w
    const ee = Math.max(0, ev)
    const topSlant2 = -22 * ee, bottomSlant2 = 13 * ee
    const topDX2 = 40 * ee, topDY2 = 0, bottomDX2 = 0, bottomDY2 = 15 * ee
    const topCurve2 = -0.36 * ee, rightCurve2 = 0.43 * ee, bottomCurve2 = -0.35 * ee
    const p2 = (dx, dy) => ({ x: skelEnd.x + zhe_t.x * dx + zhe_n.x * dy, y: skelEnd.y + zhe_t.y * dx + zhe_n.y * dy })
    const tl2 = p2(-side2 / 2, -side2 / 2)
    const bl2 = p2(-side2 / 2, side2 / 2)
    const tr2 = p2(side2 / 2 + topDX2, -side2 / 2 + side2 * Math.tan(qjRad(topSlant2)) + topDY2)
    const br2 = p2(side2 / 2 + bottomDX2, side2 / 2 + side2 * Math.tan(qjRad(bottomSlant2)) + bottomDY2)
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
  // 起笔=竖：圆心在骨架起点，月牙整体旋转到竖切线方向（豁口朝 +shu_t）
  const shuAngle = Math.atan2(shu_t.y, shu_t.x) * 180 / Math.PI
  const shuRot = -shuAngle
  if (isCircleStart) {
    pushCircle(skelStart.x, skelStart.y, Math.max(30, 130 - 100 * Math.min(2, Math.max(0, sv))) + shuRot, (330 - 100 * Math.max(0, Math.min(2, Math.max(0, sv)) - 1)) + shuRot)
  }
  // 收笔=横：圆心在折右端，月牙整体旋转到折切线方向（豁口朝 -zhe_t）
  if (isCircleEnd) {
    const zheAngle = Math.atan2(zhe_t.y, zhe_t.x) * 180 / Math.PI
    const rot = -zheAngle
    pushCircle(skelEnd.x, skelEnd.y, (210 + 100 * Math.max(0, Math.min(2, Math.max(0, ev)) - 1)) + rot, (50 + 100 * Math.min(Math.min(2, Math.max(0, ev)), 1)) + rot)
  }

  const finalizePen = (p) => {
    const all = [p, ...qjPens, ...circlePens]
    if (all.length === 1) return [p]
    const smooth = FP.roundJunctionCorners(all, 15)
    return smooth ? [smooth] : all
  }

  // 竖起笔变量（竖 out=左，in=右）
  const shu_left = out_shu_start.x
  const shu_top = out_shu_start.y
  const in_pt = { x: in_zhe_end.x, y: in_zhe_end.y }
  const out_pt = { x: out_zhe_end.x, y: out_zhe_end.y }

  // 竖起笔切角（复用竖.js：右切角/右圆角/棱形，沿切线/法向）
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

  // 折收笔切角（沿折切线/法向，棱形尖朝 in）
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(out_pt.x + zhe_n.x * overshoot - zhe_t.x * cutW, out_pt.y + zhe_n.y * overshoot - zhe_t.y * cutW)
      pen.quadraticBezierTo(out_pt.x + zhe_n.x * (overshoot * 0.2) - zhe_t.x * (cutW + arcW * 0.5), out_pt.y + zhe_n.y * (overshoot * 0.2) - zhe_t.y * (cutW + arcW * 0.5), out_pt.x - zhe_t.x * (cutW + arcW), out_pt.y - zhe_t.y * (cutW + arcW))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(in_pt.x + zhe_n.x * (w * 0.7), in_pt.y + zhe_n.y * (w * 0.7), out_pt.x + zhe_n.x * overshoot - zhe_t.x * (cutW * 0.6), out_pt.y + zhe_n.y * overshoot - zhe_t.y * (cutW * 0.6), out_pt.x + zhe_n.x * overshoot - zhe_t.x * cutW, out_pt.y + zhe_n.y * overshoot - zhe_t.y * cutW)
      pen.quadraticBezierTo(out_pt.x + zhe_n.x * overshoot - zhe_t.x * (cutW + back * 0.5), out_pt.y + zhe_n.y * overshoot - zhe_t.y * (cutW + back * 0.5), out_pt.x - zhe_t.x * (cutW + back), out_pt.y - zhe_t.y * (cutW + back))
    } else if (t === 6) {
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: in_pt.x - zhe_n.x * sideSlant, y: in_pt.y - zhe_n.y * sideSlant }
      const F = { x: out_pt.x + zhe_n.x * sideSlant - zhe_t.x * offsetD, y: out_pt.y + zhe_n.y * sideSlant - zhe_t.y * offsetD }
      const dirC2Body = norm(zhe_n.x * sideSlant - zhe_t.x * (w * 2.0), zhe_n.y * sideSlant - zhe_t.y * (w * 2.0))
      const dirC2F = norm(zhe_n.x * (w + 2 * sideSlant) - zhe_t.x * offsetD, zhe_n.y * (w + 2 * sideSlant) - zhe_t.y * offsetD)
      const dirF2Body = norm(-zhe_n.x * sideSlant - zhe_t.x * (w * 2.0 - offsetD), -zhe_n.y * sideSlant - zhe_t.y * (w * 2.0 - offsetD))
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(out_pt.x - zhe_t.x * (w * 2.0), out_pt.y - zhe_t.y * (w * 2.0))
      pen.lineTo(E.x, E.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(B.x, B.y)
      pen.lineTo(in_pt.x - zhe_t.x * (w * 2.0), in_pt.y - zhe_t.y * (w * 2.0))
    }
  }

  // 起笔左点（竖 out 轮廓上端），棱形切角起时为主体连接点
  const startLeftPoint = () => {
    if (start_style_type === 6) return hoff(out_shu_start, 0, w * 2.0)
    return { x: out_shu_start.x, y: out_shu_start.y }
  }
  // 起笔右点（竖 in 轮廓上端），切角起时为主体连接点
  const startRightPoint = () => {
    if (start_style_type === 4) return hoff(in_shu_start, 0, w * 1.7)
    if (start_style_type === 5) return hoff(in_shu_start, 0, w * 1.8)
    if (start_style_type === 6) return hoff(in_shu_start, 0, w * 2.0)
    if (isDecorStart) return hoff(in_shu_start, 0, start_style.decorator_len)
    return { x: in_shu_start.x, y: in_shu_start.y }
  }
  // 收笔上点（折 in 轮廓右端），棱形切角收时为主体连接点
  const endTopPoint = () => {
    if (end_style_type === 6) return { x: out_pt.x - zhe_t.x * w * 2.0, y: out_pt.y - zhe_t.y * w * 2.0 }
    return { x: out_pt.x, y: out_pt.y }
  }

  // 绘制外侧轮廓（竖 out 边 → 转角 → 折 out 边）
  const drawOuterToEnd = () => {
    if (turn_style_type === 0) {
      pen.lineTo(out_radius_start_shu_zhe.x, out_radius_start_shu_zhe.y)
      pen.quadraticBezierTo(out_corner_shu_zhe.x, out_corner_shu_zhe.y, out_radius_end_shu_zhe.x, out_radius_end_shu_zhe.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data.turn_start_1.x, turn_data.turn_start_1.y)
      pen.quadraticBezierTo(turn_data.turn_control_1.x, turn_data.turn_control_1.y, turn_data.turn_end_1.x, turn_data.turn_end_1.y)
      pen.lineTo(turn_data.turn_end_2.x, turn_data.turn_end_2.y)
      pen.quadraticBezierTo(turn_data.turn_control_2.x, turn_data.turn_control_2.y, turn_data.turn_start_2.x, turn_data.turn_start_2.y)
    }
    pen.lineTo(out_zhe_end.x, out_zhe_end.y)
  }

  // 绘制内侧轮廓（折 in 边 → 转角 → 竖 in 边）
  const drawInnerToStart = () => {
    pen.lineTo(in_radius_end_shu_zhe.x, in_radius_end_shu_zhe.y)
    pen.quadraticBezierTo(in_corner_shu_zhe.x, in_corner_shu_zhe.y, in_radius_start_shu_zhe.x, in_radius_start_shu_zhe.y)
    pen.lineTo(in_shu_start.x, in_shu_start.y)
  }

  // 起笔外侧装饰（竖 out 边，凸笔包裹，沿切线/法向）
  const drawStartDecorOuter = () => {
    const sS = start_style.decorator_side
    const sL = start_style.decorator_len
    const sR = start_style_type === 2 ? start_style.decorator_radius : 0
    pen.moveTo(...hp(out_shu_start, -sS, 0))
    pen.lineTo(...hp(out_shu_start, -sS, sL))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_shu_start, 0, sL), ...hp(out_shu_start, 0, sL + sR))
    else pen.lineTo(...hp(out_shu_start, 0, sL))
  }
  // 起笔内侧装饰（竖 in 边，凸笔包裹，沿切线/法向）
  const drawStartDecorInner = () => {
    const sS = start_style.decorator_side
    const sL = start_style.decorator_len
    const sR = start_style_type === 2 ? start_style.decorator_radius : 0
    const rightTopY = start_style_type === 2 ? sL + sR : sL
    pen.lineTo(...hp(in_shu_start, 0, rightTopY))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_shu_start, 0, sL), ...hp(in_shu_start, sS, sL))
    else pen.lineTo(...hp(in_shu_start, sS, sL))
    pen.lineTo(...hp(in_shu_start, sS, 0))
    pen.lineTo(...hp(out_shu_start, -sS, 0))
  }
  // 收笔装饰（折右端，凸笔包裹，沿折切线/法向，上下凸起均圆角）
  const drawEndDecor = () => {
    const eL = end_style.decorator_len
    const eS = end_style.decorator_side
    const eR = end_style_type === 2 ? end_style.decorator_radius : 0
    const inStartOffset = end_style_type === 2 ? eL + eR : eL
    const inStart = { x: in_pt.x - zhe_t.x * inStartOffset, y: in_pt.y - zhe_t.y * inStartOffset }
    const outTop = { x: out_pt.x + zhe_n.x * eS - zhe_t.x * eL, y: out_pt.y + zhe_n.y * eS - zhe_t.y * eL }
    const outBottom = { x: out_pt.x + zhe_n.x * eS, y: out_pt.y + zhe_n.y * eS }
    const inBottom = { x: in_pt.x - zhe_n.x * eS, y: in_pt.y - zhe_n.y * eS }
    const inTop = { x: in_pt.x - zhe_n.x * eS - zhe_t.x * eL, y: in_pt.y - zhe_n.y * eS - zhe_t.y * eL }
    const outCtl = { x: out_pt.x - zhe_t.x * eL, y: out_pt.y - zhe_t.y * eL }
    const inCtl = { x: in_pt.x - zhe_t.x * eL, y: in_pt.y - zhe_t.y * eL }
    const inEnd = { x: in_pt.x - zhe_t.x * (eL + eR), y: in_pt.y - zhe_t.y * (eL + eR) }
    pen.lineTo(inStart.x, inStart.y)
    if (end_style_type === 2) {
      pen.quadraticBezierTo(outCtl.x, outCtl.y, outTop.x, outTop.y)
      pen.lineTo(outBottom.x, outBottom.y)
      pen.lineTo(inBottom.x, inBottom.y)
      pen.lineTo(inTop.x, inTop.y)
      pen.quadraticBezierTo(inCtl.x, inCtl.y, inEnd.x, inEnd.y)
    } else {
      pen.lineTo(outTop.x, outTop.y)
      pen.lineTo(outBottom.x, outBottom.y)
      pen.lineTo(inBottom.x, inBottom.y)
      pen.lineTo(inTop.x, inTop.y)
      pen.lineTo(inEnd.x, inEnd.y)
    }
  }

  // 弯笔起笔分支：骨架弯曲 + offsetOutline 描边（起笔端替换为弯曲轮廓）
  if (isBendStart) {
    const bendParam = (v) => {
      const dir = v < 0 ? -1 : 1
      const mag = Math.abs(v)
      const bend = Math.min(mag, 1)
      return { dir, bend }
    }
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
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const mt = 1 - t
      pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y })
    }
    const { top, bottom } = offsetOutline(pts, w / 2)

    pen.moveTo(top[0].x, top[0].y)
    for (let i = 1; i < top.length; i++) pen.lineTo(top[i].x, top[i].y)
    drawOuterToEnd()
    if (isCutEnd) drawEndCut()
    else if (isDecorEnd) drawEndDecor()
    else pen.lineTo(in_pt.x, in_pt.y)
    pen.lineTo(in_radius_end_shu_zhe.x, in_radius_end_shu_zhe.y)
    pen.quadraticBezierTo(in_corner_shu_zhe.x, in_corner_shu_zhe.y, in_radius_start_shu_zhe.x, in_radius_start_shu_zhe.y)
    pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    for (let i = bottom.length - 2; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)
    pen.closePath()
    return finalizePen(pen)
  }

  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）分支
    if (isDecorStart) {
      drawStartDecorOuter()
    } else {
      const sl = startLeftPoint()
      pen.moveTo(sl.x, sl.y)
    }
    drawOuterToEnd()
    if (isDecorEnd) {
      drawEndDecor()
    } else if (isCutEnd) {
      drawEndCut()
    } else {
      pen.lineTo(in_pt.x, in_pt.y)
    }
    drawInnerToStart()
    if (isDecorStart) {
      drawStartDecorInner()
    } else if (isCutStart) {
      drawStartCut()
    } else {
      pen.lineTo(shu_left, shu_top)
    }
  } else {
    // 无凸笔分支（含切角 4/5/6）
    const sl = startLeftPoint()
    const sr = startRightPoint()
    const et = endTopPoint()
    pen.moveTo(sl.x, sl.y)
    drawOuterToEnd()
    if (isCutEnd) drawEndCut()
    else pen.lineTo(in_pt.x, in_pt.y)
    drawInnerToStart()
    pen.lineTo(sr.x, sr.y)
    if (isCutStart) drawStartCut()
    else pen.lineTo(shu_left, shu_top)
  }

  pen.closePath()
  return finalizePen(pen)
}

updateGlyphByParams(params, global_params)