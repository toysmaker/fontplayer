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
  const in_radius_start_shu_zhe = {
    x: in_corner_shu_zhe.x,
    y: in_corner_shu_zhe.y - in_radius_shu_zhe,
  }
  const in_radius_end_shu_zhe = getRadiusPoint({
    start: in_corner_shu_zhe,
    end: in_zhe_end,
    radius: in_radius_shu_zhe,
  })
  const out_radius_start_shu_zhe = {
    x: out_corner_shu_zhe.x,
    y: out_corner_shu_zhe.y - out_radius_shu_zhe,
  }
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
    const turn_control_2 = {
      x: out_corner_shu_zhe.x + corner_radius,
      y: out_corner_shu_zhe.y,
    }
    const turn_start_2 = {
      x: turn_control_2.x + corner_radius,
      y: turn_control_2.y,
    }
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

  // 竖起笔变量（竖 out=左，in=右）
  const shu_left = out_shu_start.x
  const shu_right = in_shu_start.x
  const shu_top = out_shu_start.y
  // 折收笔变量：切线（指向收笔端）与 out 法向（in→out）
  const zhe_t = norm(zhe_end.x - zhe_start.x, zhe_end.y - zhe_start.y)
  const zhe_n = norm(out_zhe_end.x - in_zhe_end.x, out_zhe_end.y - in_zhe_end.y)
  const in_pt = { x: in_zhe_end.x, y: in_zhe_end.y }
  const out_pt = { x: out_zhe_end.x, y: out_zhe_end.y }

  // 竖起笔切角（复用竖.js：右切角/右圆角/棱形）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(shu_right + overshoot, shu_top + cutW)
      pen.quadraticBezierTo(shu_right + overshoot * 0.2, shu_top + cutW + arcW * 0.5, shu_right, shu_top + cutW + arcW)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(shu_left + w * 0.7, shu_top, shu_right + overshoot, shu_top + cutW * 0.6, shu_right + overshoot, shu_top + cutW)
      pen.quadraticBezierTo(shu_right + overshoot, shu_top + cutW + back * 0.5, shu_right, shu_top + cutW + back)
    } else if (t === 6) {
      const bodyY = shu_top + w * 2.0
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: shu_left - sideSlant, y: shu_top }
      const F = { x: shu_right + sideSlant, y: shu_top + offsetD }
      const dirC2Body = norm(shu_left - C.x, bodyY - C.y)
      const dirC2F = norm(F.x - C.x, F.y - C.y)
      const dirF2Body = norm(shu_right - F.x, bodyY - F.y)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(shu_right, bodyY)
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
      pen.lineTo(in_pt.x - zhe_t.x * (w * 2.0), in_pt.y - zhe_t.y * (w * 2.0))
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(out_pt.x - zhe_t.x * (w * 2.0), out_pt.y - zhe_t.y * (w * 2.0))
    }
  }

  // 起笔左点（竖 out 轮廓上端），切角起时为切角终点
  const startLeftPoint = () => {
    if (start_style_type === 6) return { x: shu_left, y: shu_top + w * 2.0 }
    if (isDecorStart) return { x: shu_left, y: shu_top + start_style.decorator_len }
    return { x: shu_left, y: shu_top }
  }
  // 起笔右点（竖 in 轮廓上端），棱形切角起时为主体连接点
  const startRightPoint = () => {
    if (start_style_type === 4) return { x: shu_right, y: shu_top + w * 1.7 }
    if (start_style_type === 5) return { x: shu_right, y: shu_top + w * 1.8 }
    if (start_style_type === 6) return { x: shu_right, y: shu_top + w * 2.0 }
    return { x: shu_right, y: shu_top }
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

  // 起笔外侧装饰（竖 out 边，凸笔包裹）
  const drawStartDecorOuter = () => {
    pen.moveTo(shu_left - start_style.decorator_side, shu_top)
    pen.lineTo(shu_left - start_style.decorator_side, shu_top + start_style.decorator_len)
    if (start_style_type === 2) pen.quadraticBezierTo(shu_left, shu_top + start_style.decorator_len, shu_left, shu_top + start_style.decorator_len + start_style.decorator_radius)
    else pen.lineTo(shu_left, shu_top + start_style.decorator_len)
  }
  // 起笔内侧装饰（竖 in 边，凸笔包裹）
  const drawStartDecorInner = () => {
    const rightTopY = start_style_type === 2 ? shu_top + start_style.decorator_len + start_style.decorator_radius : shu_top + start_style.decorator_len
    pen.lineTo(shu_right, rightTopY)
    if (start_style_type === 2) pen.quadraticBezierTo(shu_right, shu_top + start_style.decorator_len, shu_right + start_style.decorator_side, shu_top + start_style.decorator_len)
    else pen.lineTo(shu_right + start_style.decorator_side, shu_top + start_style.decorator_len)
    pen.lineTo(shu_right + start_style.decorator_side, shu_top)
    pen.lineTo(shu_left - start_style.decorator_side, shu_top)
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
    const junc_s = { x: skelStart.x, y: skelStart.y + sExt }
    const startPt = { x: skelStart.x + sDx, y: skelStart.y - w * 0.5 }
    const p0 = startPt
    const p1 = { x: skelStart.x, y: startPt.y + sDx * sP.dir }
    const p2 = { x: skelStart.x, y: junc_s.y - w * 0.3 }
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
    return [ pen ]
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
  return [ pen ]
}

updateGlyphByParams(params, global_params)