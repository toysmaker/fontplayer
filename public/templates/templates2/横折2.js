const ox = 500
const oy = 500
const x0 = 250
const y0 = 345
const params = {
  heng_horizontalSpan: glyph.getParam('横-水平延伸'),
  heng_verticalSpan: glyph.getParam('横-竖直延伸'),
  zhe_length: glyph.getParam('折-长度'),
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
    case 'heng_end': {
      const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
      deltaY = range(deltaY, heng_verticalSpan_range)
      jointsMap['heng_end'] = {
        x: glyph.tempData['heng_end'].x + deltaX,
        y: glyph.tempData['heng_end'].y + deltaY,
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
      const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
      deltaY = range(deltaY, heng_verticalSpan_range)
      jointsMap['heng_end'] = {
        x: glyph.tempData['heng_end'].x + deltaX,
        y: glyph.tempData['heng_end'].y + deltaY,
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
      jointsMap['zhe_end'] = {
        x: glyph.tempData['zhe_end'].x,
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
  glyph.setParam('横-水平延伸', _params.heng_horizontalSpan)
  glyph.setParam('横-竖直延伸', _params.heng_verticalSpan)
  glyph.setParam('折-长度', _params.zhe_length)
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
  const { heng_start, heng_end, zhe_start, zhe_end } = jointsMap
  const heng_horizontalSpan_range = glyph.getParamRange('横-水平延伸')
  const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
  const zhe_length_range = glyph.getParamRange('折-长度')
  const heng_horizontalSpan = range(heng_end.x - heng_start.x, heng_horizontalSpan_range)
  const heng_verticalSpan = range(heng_start.y - heng_end.y, heng_verticalSpan_range)
  const zhe_length = range(zhe_end.y - zhe_start.y, zhe_length_range)
  return {
    heng_horizontalSpan,
    heng_verticalSpan,
    zhe_length,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    heng_horizontalSpan,
    heng_verticalSpan,
    zhe_length,
    skeletonRefPos,
  } = params
  const { weight } = global_params

  const _weight = weight * 1.0

  // 横
  let heng_start, heng_end
  const heng_start_ref = new FP.Joint(
    'heng_start_ref',
    {
      x: x0,
      y: y0 + heng_verticalSpan / 2,
    },
  )
  const heng_end_ref = new FP.Joint(
    'heng_end_ref',
    {
      x: heng_start_ref.x + heng_horizontalSpan,
      y: heng_start_ref.y - heng_verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    heng_start = new FP.Joint(
      'heng_start',
      {
        x: heng_start_ref.x,
        y: heng_start_ref.y + _weight / 2,
      },
    )
    heng_end = new FP.Joint(
      'heng_end',
      {
        x: heng_end_ref.x,
        y: heng_end_ref.y + _weight / 2,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    heng_start = new FP.Joint(
      'heng_start',
      {
        x: heng_start_ref.x,
        y: heng_start_ref.y - _weight / 2,
      },
    )
    heng_end = new FP.Joint(
      'heng_end',
      {
        x: heng_end_ref.x,
        y: heng_end_ref.y - _weight / 2,
      },
    )
  } else {
    // 默认骨架参考位置，即骨架参考位置为中间实际绘制的骨架位置
    heng_start = new FP.Joint(
      'heng_start',
      {
        x: heng_start_ref.x,
        y: heng_start_ref.y,
      },
    )
    heng_end = new FP.Joint(
      'heng_end',
      {
        x: heng_end_ref.x,
        y: heng_end_ref.y,
      },
    )
  }
  glyph.addJoint(heng_start_ref)
  glyph.addJoint(heng_end_ref)
  glyph.addRefLine(refline(heng_start_ref, heng_end_ref, 'ref'))

  // 折
  let zhe_start, zhe_end
  const zhe_start_ref = new FP.Joint(
    'zhe_start_ref',
    {
      x: heng_end_ref.x,
      y: heng_end_ref.y,
    },
  )
  const zhe_end_ref = new FP.Joint(
    'zhe_end_ref',
    {
      x: zhe_start_ref.x,
      y: zhe_start_ref.y + zhe_length,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    zhe_start = new FP.Joint(
      'zhe_start',
      {
        x: zhe_start_ref.x - weight / 2,
        y: zhe_start_ref.y,
      },
    )
    zhe_end = new FP.Joint(
      'zhe_end',
      {
        x: zhe_end_ref.x - weight / 2,
        y: zhe_end_ref.y,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    zhe_start = new FP.Joint(
      'zhe_start',
      {
        x: zhe_start_ref.x + weight / 2,
        y: zhe_start_ref.y,
      },
    )
    zhe_end = new FP.Joint(
      'zhe_end',
      {
        x: zhe_end_ref.x + weight / 2,
        y: zhe_end_ref.y,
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

  glyph.addJoint(heng_start)
  glyph.addJoint(heng_end)
  glyph.addJoint(zhe_start)
  glyph.addJoint(zhe_end)

  const skeleton = {
    heng_start,
    heng_end,
    zhe_start,
    zhe_end,
  }

  glyph.addRefLine(refline(heng_start, heng_end))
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
    heng_start,
    heng_end,
    zhe_start,
    zhe_end,
  } = skeleton

  const skelStart = FP.clonePoint(heng_start)
  heng_start = FP.clonePoint(heng_start)
  zhe_end = FP.clonePoint(zhe_end)
  heng_start = FP.goStraight(heng_end, heng_start, global_params.originalWeight * 0.5)
  zhe_end = FP.goStraight(zhe_start, zhe_end, global_params.originalWeight * 0.5)

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start, heng_end }, weight)
  const { out_zhe_start, out_zhe_end, in_zhe_start, in_zhe_end } = FP.getLineContours('zhe', { zhe_start, zhe_end }, weight)
  const { corner: in_corner_heng_zhe } = FP.getIntersection(
    { type: 'line', start: in_heng_start, end: in_heng_end },
    { type: 'line', start: in_zhe_start, end: in_zhe_end },
  )
  const { corner: out_corner_heng_zhe } = FP.getIntersection(
    { type: 'line', start: out_heng_start, end: out_heng_end },
    { type: 'line', start: out_zhe_start, end: out_zhe_end },
  )
  const { corner: out_corner_heng_zhe_down } = FP.getIntersection(
    { type: 'line', start: out_zhe_start, end: in_zhe_end },
    { type: 'line', start: in_heng_start, end: in_heng_end }
  )
  const out_corner_heng_zhe_up = {
    x: out_corner_heng_zhe_down.x,
    y: out_corner_heng_zhe_down.y - weight,
  }

  // 计算横折拐角处内外圆角相关的点与数据
  let in_radius_heng_zhe = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_heng_zhe = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
  // 如果in_radius超出横或折长度，取横或折的最小长度
  const in_radius_min_length_heng_zhe = Math.min(
    getDistance(in_corner_heng_zhe, in_heng_start),
    getDistance(in_corner_heng_zhe, in_zhe_end),
  )
  const out_radius_min_length_heng_zhe = Math.min(
    getDistance(out_zhe_end, out_heng_start),
    getDistance(out_zhe_start, out_zhe_end),
  )
  if (in_radius_heng_zhe >= in_radius_min_length_heng_zhe) {
    in_radius_heng_zhe = in_radius_min_length_heng_zhe
  }
  if (out_radius_heng_zhe >= out_radius_min_length_heng_zhe) {
    out_radius_heng_zhe = out_radius_min_length_heng_zhe
  }
  const in_radius_start_heng_zhe = {
    x: in_corner_heng_zhe.x - in_radius_heng_zhe,
    y: in_corner_heng_zhe.y,
  }
  const in_radius_end_heng_zhe = getRadiusPoint({
    start: in_corner_heng_zhe,
    end: in_zhe_end,
    radius: in_radius_heng_zhe,
  })
  const out_radius_start_heng_zhe = {
    x: out_corner_heng_zhe.x - out_radius_heng_zhe,
    y: out_corner_heng_zhe.y,
  }
  const out_radius_end_heng_zhe = getRadiusPoint({
    start: out_corner_heng_zhe,
    end: out_zhe_end,
    radius: out_radius_heng_zhe,
  })

  let turn_data = {}
  if (turn_style_type === 1) {
    // 计算转角风格1（凸起，圆滑连接）所需要的数据
    const turn_length = 20 * turn_style_value
    const { inner_angle, mid_angle, angle1, angle2 } = FP.getTurnAngles(out_heng_start, out_corner_heng_zhe, out_zhe_end)
    const inner_corner_length = weight
    const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
    const turn_control_1 = {
      x: out_corner_heng_zhe.x - corner_radius,
      y: out_corner_heng_zhe.y,
    }
    const turn_start_1 = {
      x: turn_control_1.x - corner_radius,
      y: turn_control_1.y,
    }
    const turn_end_1 = {
      x: turn_control_1.x + turn_length * Math.cos(mid_angle),
      y: turn_control_1.y - turn_length * Math.sin(mid_angle),
    }
    const turn_control_2 = getRadiusPoint({
      start: out_corner_heng_zhe,
      end: out_zhe_end,
      radius: corner_radius,
    })
    const turn_start_2 = getRadiusPoint({
      start: turn_control_2,
      end: out_zhe_end,
      radius: corner_radius,
    })
    const turn_end_2 = {
      x: turn_control_2.x + turn_length * Math.cos(mid_angle),
      y: turn_control_2.y - turn_length * Math.sin(mid_angle),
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
  const isBendStart = start_style_type === 3
  const isDecorEnd = end_style_type === 1 || end_style_type === 2

  // 横起笔变量（横 out=上，in=下）
  const sx = out_heng_start.x
  const sy_top = out_heng_start.y
  const sy_bottom = in_heng_start.y
  // 折收笔变量：切线（指向收笔端）与 out 法向（in→out）
  const zhe_t = norm(zhe_end.x - zhe_start.x, zhe_end.y - zhe_start.y)
  const zhe_n = norm(out_zhe_end.x - in_zhe_end.x, out_zhe_end.y - in_zhe_end.y)
  const in_pt = { x: in_zhe_end.x, y: in_zhe_end.y }
  const out_pt = { x: out_zhe_end.x, y: out_zhe_end.y }

  // 横起笔切角（复用横.js：下切角/下圆角/棱形）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(sx + cutW, sy_bottom + overshoot)
      pen.quadraticBezierTo(sx + cutW + arcW * 0.5, sy_bottom + overshoot * 0.2, sx + cutW + arcW, sy_bottom)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(sx, sy_top + w * 0.7, sx + cutW * 0.6, sy_bottom + overshoot, sx + cutW, sy_bottom + overshoot)
      pen.quadraticBezierTo(sx + cutW + back * 0.5, sy_bottom + overshoot, sx + cutW + back, sy_bottom)
    } else if (t === 6) {
      const bodyX = sx + w * 2.0
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = { x: sx, y: sy_top - topSlant }
      const F = { x: sx + leftDx, y: sy_bottom + bottomSlant }
      const topDir = norm(bodyX - sx, topSlant)
      const leftDir = norm(leftDx, F.y - C.y)
      const bottomDir = norm(bodyX - F.x, -bottomSlant)
      const A = { x: C.x + leftDir.x * d, y: C.y + leftDir.y * d }
      const B = { x: C.x + topDir.x * d, y: C.y + topDir.y * d }
      const D = { x: F.x - leftDir.x * d, y: F.y - leftDir.y * d }
      const E = { x: F.x + bottomDir.x * d, y: F.y + bottomDir.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(bodyX, sy_bottom)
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

  // 起笔下点（横下边左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return { x: sx + w * 1.7, y: sy_bottom }
    if (start_style_type === 5) return { x: sx + w * 1.8, y: sy_bottom }
    if (start_style_type === 6) return { x: sx + w * 2.0, y: sy_bottom }
    if (isDecorStart) return { x: sx + start_style.decorator_len, y: sy_bottom }
    return { x: sx, y: sy_bottom }
  }
  // 起笔上点（横上边左端），棱形切角起时为主体连接点
  const startTopPoint = () => {
    if (start_style_type === 6) return { x: sx + w * 2.0, y: sy_top }
    return { x: sx, y: sy_top }
  }
  // 收笔右点（折 out 轮廓下端），棱形切角收时为主体连接点
  const endRightPoint = () => {
    if (end_style_type === 6) return { x: out_pt.x - zhe_t.x * w * 2.0, y: out_pt.y - zhe_t.y * w * 2.0 }
    return { x: out_pt.x, y: out_pt.y }
  }

  // 绘制内侧轮廓（横 in 边 → 转角 → 折 in 边）
  const drawInnerToEnd = () => {
    if (bending_degree > 1 && turn_style_type === 0) {
      pen.lineTo(in_radius_start_heng_zhe.x, in_radius_start_heng_zhe.y)
      pen.quadraticBezierTo(in_corner_heng_zhe.x, in_corner_heng_zhe.y, in_radius_end_heng_zhe.x, in_radius_end_heng_zhe.y)
    } else {
      pen.lineTo(in_corner_heng_zhe.x, in_corner_heng_zhe.y)
    }
    pen.lineTo(in_zhe_end.x, in_zhe_end.y)
  }

  // 绘制外侧轮廓（折 out 边 → 转角 → 横 out 边）
  const drawOuterToStart = () => {
    if (bending_degree > 1 && turn_style_type === 0) {
      pen.lineTo(out_radius_end_heng_zhe.x, out_radius_end_heng_zhe.y)
      pen.quadraticBezierTo(out_corner_heng_zhe.x, out_corner_heng_zhe.y, out_radius_start_heng_zhe.x, out_radius_start_heng_zhe.y)
    } else if (turn_style_type === 0) {
      pen.lineTo(out_corner_heng_zhe_down.x, out_corner_heng_zhe_down.y)
      pen.lineTo(out_corner_heng_zhe_up.x, out_corner_heng_zhe_up.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data.turn_start_2.x, turn_data.turn_start_2.y)
      pen.quadraticBezierTo(turn_data.turn_control_2.x, turn_data.turn_control_2.y, turn_data.turn_end_2.x, turn_data.turn_end_2.y)
      pen.lineTo(turn_data.turn_end_1.x, turn_data.turn_end_1.y)
      pen.quadraticBezierTo(turn_data.turn_control_1.x, turn_data.turn_control_1.y, turn_data.turn_start_1.x, turn_data.turn_start_1.y)
    }
  }

  // 起笔内侧装饰（横 in 边，凸笔包裹）
  const drawStartDecorInner = () => {
    pen.moveTo(sx, sy_bottom + start_style.decorator_side)
    pen.lineTo(sx + start_style.decorator_len, sy_bottom + start_style.decorator_side)
    if (start_style_type === 2) pen.quadraticBezierTo(sx + start_style.decorator_len, sy_bottom, sx + start_style.decorator_len + start_style.decorator_radius, sy_bottom)
    else pen.lineTo(sx + start_style.decorator_len, sy_bottom)
  }
  // 起笔外侧装饰（横 out 边，凸笔包裹）
  const drawStartDecorOuter = () => {
    const topInX = start_style_type === 2 ? sx + start_style.decorator_len + start_style.decorator_radius : sx + start_style.decorator_len
    pen.lineTo(topInX, sy_top)
    if (start_style_type === 2) pen.quadraticBezierTo(sx + start_style.decorator_len, sy_top, sx + start_style.decorator_len, sy_top - start_style.decorator_side)
    else pen.lineTo(sx + start_style.decorator_len, sy_top - start_style.decorator_side)
    pen.lineTo(sx, sy_top - start_style.decorator_side)
    pen.lineTo(sx, sy_bottom + start_style.decorator_side)
  }
  // 收笔装饰（折下端，凸笔包裹，沿折切线/法向）
  const drawEndDecor = () => {
    const eL = end_style.decorator_len
    const eS = end_style.decorator_side
    const eR = end_style_type === 2 ? end_style.decorator_radius : 0
    const inStartOffset = end_style_type === 2 ? eL + eR : eL
    const inStart = { x: in_pt.x - zhe_t.x * inStartOffset, y: in_pt.y - zhe_t.y * inStartOffset }
    const inTop = { x: in_pt.x - zhe_n.x * eS - zhe_t.x * eL, y: in_pt.y - zhe_n.y * eS - zhe_t.y * eL }
    const inBottom = { x: in_pt.x - zhe_n.x * eS, y: in_pt.y - zhe_n.y * eS }
    const outBottom = { x: out_pt.x + zhe_n.x * eS, y: out_pt.y + zhe_n.y * eS }
    const outTop = { x: out_pt.x + zhe_n.x * eS - zhe_t.x * eL, y: out_pt.y + zhe_n.y * eS - zhe_t.y * eL }
    const inCtl = { x: in_pt.x - zhe_t.x * eL, y: in_pt.y - zhe_t.y * eL }
    const outCtl = { x: out_pt.x - zhe_t.x * eL, y: out_pt.y - zhe_t.y * eL }
    const outEnd = { x: out_pt.x - zhe_t.x * (eL + eR), y: out_pt.y - zhe_t.y * (eL + eR) }
    pen.lineTo(inStart.x, inStart.y)
    if (end_style_type === 2) {
      pen.quadraticBezierTo(inCtl.x, inCtl.y, inTop.x, inTop.y)
      pen.lineTo(inBottom.x, inBottom.y)
      pen.lineTo(outBottom.x, outBottom.y)
      pen.lineTo(outTop.x, outTop.y)
      pen.quadraticBezierTo(outCtl.x, outCtl.y, outEnd.x, outEnd.y)
    } else {
      pen.lineTo(inTop.x, inTop.y)
      pen.lineTo(inBottom.x, inBottom.y)
      pen.lineTo(outBottom.x, outBottom.y)
      pen.lineTo(outTop.x, outTop.y)
      pen.lineTo(outEnd.x, outEnd.y)
    }
  }

  // 弯笔起笔分支：骨架弯曲 + offsetOutline 描边
  if (isBendStart) {
    const bendParam = (v) => { const dir = v < 0 ? -1 : 1; const mag = Math.abs(v); const bend = Math.min(mag, 1); return { dir, bend } }
    const sP = bendParam(sv)
    const sDy = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const N = 20
    const pts = []
    const junc_s = { x: skelStart.x + sExt, y: skelStart.y }
    const startPt = { x: skelStart.x - w * 0.5, y: skelStart.y + sDy }
    const p0 = startPt
    const p1 = { x: startPt.x + sDy * sP.dir, y: skelStart.y }
    const p2 = { x: junc_s.x - w * 0.3, y: skelStart.y }
    const p3 = junc_s
    for (let i = 0; i <= N; i++) { const t = i / N; const mt = 1 - t; pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y }) }
    const { top, bottom } = offsetOutline(pts, w / 2)
    pen.moveTo(top[0].x, top[0].y)
    for (let i = 1; i < top.length; i++) pen.lineTo(top[i].x, top[i].y)
    drawInnerToEnd()
    if (isCutEnd) drawEndCut()
    else if (isDecorEnd) drawEndDecor()
    else pen.lineTo(out_pt.x, out_pt.y)
    drawOuterToStart()
    pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    for (let i = bottom.length - 2; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)
    pen.closePath()
    return [ pen ]
  }

  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）分支
    if (isDecorStart) {
      drawStartDecorInner()
    } else {
      pen.moveTo(startBottomPoint().x, startBottomPoint().y)
    }
    drawInnerToEnd()
    if (isDecorEnd) {
      drawEndDecor()
    } else if (isCutEnd) {
      drawEndCut()
    } else {
      pen.lineTo(out_pt.x, out_pt.y)
    }
    drawOuterToStart()
    if (isDecorStart) {
      drawStartDecorOuter()
    } else if (isCutStart) {
      const st = startTopPoint()
      pen.lineTo(st.x, st.y)
      drawStartCut()
    } else {
      pen.lineTo(sx, sy_bottom)
    }
  } else {
    // 无凸笔分支（含切角 4/5/6）
    const sb = startBottomPoint()
    const st = startTopPoint()
    const er = endRightPoint()
    pen.moveTo(sb.x, sb.y)
    drawInnerToEnd()
    if (isCutEnd) drawEndCut()
    else pen.lineTo(out_pt.x, out_pt.y)
    drawOuterToStart()
    pen.lineTo(st.x, st.y)
    if (isCutStart) drawStartCut()
    else pen.lineTo(sx, sy_bottom)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)
