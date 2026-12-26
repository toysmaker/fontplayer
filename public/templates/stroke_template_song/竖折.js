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
  stress_ratio: glyph.getParam('竖横比'),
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
  let { weight } = global_params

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

// ===== 衬线几何辅助（圆角衬线 / 梯形衬线）=====
const _vecSub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y })
const _vecAdd = (a, b) => ({ x: a.x + b.x, y: a.y + b.y })
const _vecMul = (a, s) => ({ x: a.x * s, y: a.y * s })
const _vecLen = (a) => Math.sqrt(a.x * a.x + a.y * a.y)
const _vecNorm = (a) => { const l = _vecLen(a) || 1; return { x: a.x / l, y: a.y / l } }

// 圆弧衬线：从 p0 到 p1，向 d 方向（单位向量）凸出 h（类半圆，R=(w²+4h²)/(8h)，center=apex-d·R）。
// 可选 trim0/trim1 沿弧长裁切两端（用于圆角连接）。返回 { curves, startPoint, endPoint }。
const _arcBulge = (p0, p1, d, h, trim0, trim1) => {
  trim0 = trim0 || 0
  trim1 = trim1 || 0
  const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
  const apex = { x: mid.x + d.x * h, y: mid.y + d.y * h }
  const w = Math.sqrt((p1.x - p0.x) * (p1.x - p0.x) + (p1.y - p0.y) * (p1.y - p0.y))
  const R = (w * w + 4 * h * h) / (8 * h)
  const center = { x: apex.x - d.x * R, y: apex.y - d.y * R }
  const a0 = Math.atan2(p0.y - center.y, p0.x - center.x)
  const a1 = Math.atan2(p1.y - center.y, p1.x - center.x)
  const aApex = Math.atan2(apex.y - center.y, apex.x - center.x)
  let sweep = a1 - a0
  while (sweep > Math.PI) sweep -= 2 * Math.PI
  while (sweep <= -Math.PI) sweep += 2 * Math.PI
  let apexOffset = aApex - a0
  while (apexOffset > Math.PI) apexOffset -= 2 * Math.PI
  while (apexOffset <= -Math.PI) apexOffset += 2 * Math.PI
  if (sweep >= 0 && apexOffset < 0) sweep -= 2 * Math.PI
  else if (sweep <= 0 && apexOffset > 0) sweep += 2 * Math.PI
  const sign = sweep >= 0 ? 1 : -1
  const aStart = a0 + sign * (trim0 / R)
  const aEnd = a0 + sweep - sign * (trim1 / R)
  const total = aEnd - aStart
  const segments = Math.max(1, Math.ceil(Math.abs(total) / (Math.PI / 2)))
  const curves = []
  for (let i = 0; i < segments; i++) {
    const s = aStart + (total / segments) * i
    const e = aStart + (total / segments) * (i + 1)
    const q0 = { x: center.x + R * Math.cos(s), y: center.y + R * Math.sin(s) }
    const q1 = { x: center.x + R * Math.cos(e), y: center.y + R * Math.sin(e) }
    const half = (e - s) / 2
    const k = (4 / 3) * Math.tan(half / 2)
    const c1 = { x: q0.x + k * R * -Math.sin(s), y: q0.y + k * R * Math.cos(s) }
    const c2 = { x: q1.x - k * R * -Math.sin(e), y: q1.y - k * R * Math.cos(e) }
    curves.push({ start: q0, control1: c1, control2: c2, end: q1 })
  }
  return {
    curves,
    startPoint: { x: center.x + R * Math.cos(aStart), y: center.y + R * Math.sin(aStart) },
    endPoint: { x: center.x + R * Math.cos(aEnd), y: center.y + R * Math.sin(aEnd) },
  }
}

const getComponents = (skeleton) => {
  let {
    weights_variation_power,
    start_style_type,
    start_style_value,
    turn_style_type,
    turn_style_value,
    bending_degree,
    weight,
    end_style_type,
    end_style_value,
    stress_ratio,
  } = global_params

  const getStartStyle = (start_style_type, start_style_value) => {
    if (start_style_type === 1) {
      // 起笔上下凸起长方形
      return {
        start_style_decorator_height: start_style_value * 20,
        start_style_decorator_width: weight * 0.25,
      }
    } else if (start_style_type === 2) {
      // 起笔上下凸起长方形，长方形内侧转角为圆角
      return {
        start_style_decorator_height: start_style_value * 20,
        start_style_decorator_width: weight * 0.25,
        start_style_decorator_radius: 20,
      }
    }
    return {}
  }
  
  const start_style = getStartStyle(start_style_type, start_style_value)
  
  const getDistance = (p1, p2) => {
    if(!p1 || !p2) return 0
    return Math.sqrt((p1.x - p2.x) * (p1.x - p2.x) + (p1.y - p2.y) * (p1.y - p2.y))
  }
  
  const getRadiusPoint = (options) => {
    let { start, end, radius } = options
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
  shu_start = FP.clonePoint(shu_start)
  zhe_end = FP.clonePoint(zhe_end)
  shu_start = FP.goStraight(shu_end, shu_start, global_params.originalWeight * 0.5)
  zhe_end = FP.goStraight(zhe_start, zhe_end, global_params.originalWeight * 0.5)

  // 竖横比，竖的厚度比横的厚度
  const serif_size = 2.0
  const radius = 10
  const _weight = weight / stress_ratio
  const turn_angle_1 = FP.degreeToRadius(10)
  const turn_angle_2 = FP.degreeToRadius(15)
  const start_length = 30
  const end_length = 100

  // out指左侧（外侧）轮廓线
  // in指右侧（内侧）轮廓线
  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start, shu_end }, weight, {
    unticlockwise: true,
  })
  const { out_zhe_start, out_zhe_end, in_zhe_start, in_zhe_end } = FP.getLineContours('zhe', { zhe_start, zhe_end }, _weight, {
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
  {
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

  let start_data = {}
  {
    // 计算起笔样式1或2需要的数据
    const angle = Math.atan2(shu_end.x - shu_start.x, shu_end.y - shu_start.x)
    const left_up = {
      x: out_shu_start.x - start_style.start_style_decorator_width * Math.cos(angle),
      y: out_shu_start.y + start_style.start_style_decorator_width * Math.sin(angle),
    }
    const right_up = {
      x: in_shu_start.x + start_style.start_style_decorator_width * Math.cos(angle),
      y: in_shu_start.y - start_style.start_style_decorator_width * Math.sin(angle),
    }
    const left_down = {
      x: left_up.x + start_style.start_style_decorator_height * Math.sin(angle),
      y: left_up.y + start_style.start_style_decorator_height * Math.cos(angle),
    }
    const right_down = {
      x: right_up.x + start_style.start_style_decorator_height * Math.sin(angle),
      y: right_up.y + start_style.start_style_decorator_height * Math.cos(angle),
    }
    const left_control = getRadiusPoint({
      start: out_shu_start,
      end: out_shu_end,
      radius: start_style.start_style_decorator_height,
    })
    const right_control = getRadiusPoint({
      start: in_shu_start,
      end: in_shu_end,
      radius: start_style.start_style_decorator_height,
    })
    const left_end = getRadiusPoint({
      start: out_shu_start,
      end: out_shu_end,
      radius: start_style.start_style_decorator_height + start_style.start_style_decorator_radius,
    })
    const right_end = getRadiusPoint({
      start: in_shu_start,
      end: in_shu_end,
      radius: start_style.start_style_decorator_height + start_style.start_style_decorator_radius,
    })
    start_data = {
      left_up,
      left_down,
      right_up,
      right_down,
      left_control,
      right_control,
      left_end,
      right_end,
    }
  }

  const start_p0 = FP.getPointOnLine(in_shu_start, in_shu_end, start_length * start_style_value)
  const start_p3 = FP.getPointOnLine(out_shu_start, out_shu_end, start_length * start_style_value * 0.5)
  const start_right_vector_end = FP.turnAngleFromEnd(in_shu_end, start_p0, FP.degreeToRadius(-(15 + 30 * start_style_value * 0.5)), start_length)
  const start_left_vector_end = FP.turnAngleFromEnd(out_shu_end, start_p3, FP.degreeToRadius(10), start_length)
  const start_top_vector_end = FP.turnAngleFromStart(shu_start, in_shu_start, FP.degreeToRadius(-15), start_length)
  const { corner: start_p1 } = FP.getIntersection(
    { type: 'line', start: start_p0, end: start_right_vector_end },
    { type: 'line', start: shu_start, end: start_top_vector_end },
  )
  const { corner: start_p2 } = FP.getIntersection(
    { type: 'line', start: start_p3, end: start_left_vector_end },
    { type: 'line', start: shu_start, end: start_top_vector_end },
  )
  const start_p1_radius_before = FP.getPointOnLine(start_p1, start_p0, radius)
  const start_p1_radius_after = FP.getPointOnLine(start_p1, start_p2, radius)
  const start_p2_radius_before = FP.getPointOnLine(start_p2, start_p1, radius)
  const start_p2_radius_after = FP.getPointOnLine(start_p2, start_p3, radius)

  const turn_p0 = turn_data.turn_control_2
  const turn_p3 = turn_data.turn_control_1
  const turn_p1_vector = FP.turnAngleFromStart(turn_p0, turn_data.turn_end_2, turn_angle_2, 100)
  const turn_p2_vector = FP.turnAngleFromStart(turn_p3, turn_data.turn_end_1, -turn_angle_1, 100)
  const { corner: turn_p1 } = FP.getIntersection(
    { type: 'line', start: turn_p0, end: turn_p1_vector },
    { type: 'line', start: turn_data.turn_end_2, end: turn_data.turn_end_1 }
  )
  const { corner: turn_p2 } = FP.getIntersection(
    { type: 'line', start: turn_p3, end: turn_p2_vector },
    { type: 'line', start: turn_data.turn_end_2, end: turn_data.turn_end_1 }
  )
  const turn_p1_radius_before = FP.getPointOnLine(turn_p1, turn_p0, radius)
  const turn_p1_radius_after = FP.getPointOnLine(turn_p1, turn_p2, radius)
  const turn_p2_radius_after = FP.getPointOnLine(turn_p2, turn_p3, radius)
  const turn_p2_radius_before = FP.getPointOnLine(turn_p2, turn_p1, radius)

  const a = _weight * 3 * end_style_value
  const b = a * Math.cos(FP.degreeToRadius(50)) * 2
  const end_p0 = FP.getPointOnLine(out_zhe_end, out_zhe_start, b)
  const end_p1 = out_zhe_end
  const end_p2 = FP.turnAngleFromEnd(end_p0, end_p1, FP.degreeToRadius(130), a)
  const { corner: end_p3 } = FP.getIntersection(
    { type: 'line', start: end_p2, end: end_p0 },
    { type: 'line', start: in_zhe_start, end: in_zhe_end },
  )
  const end_p1_radius_before = FP.getPointOnLine(end_p1, end_p0, radius)
  const end_p1_radius_after = FP.getPointOnLine(end_p1, end_p2, radius)
  const end_p2_radius_before = FP.getPointOnLine(end_p2, end_p1, radius)
  const end_p2_radius_after = FP.getPointOnLine(end_p2, end_p3, radius)

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  // 按逆时针方向绘制轮廓
  if (start_style_type === 1) {
    // 绘制起笔衬线（三角衬线，现有）
    pen.moveTo(start_p0.x, start_p0.y)
    pen.lineTo(start_p1_radius_before.x, start_p1_radius_before.y)
    pen.quadraticBezierTo(start_p1.x, start_p1.y, start_p1_radius_after.x, start_p1_radius_after.y)
    pen.lineTo(start_p2_radius_before.x, start_p2_radius_before.y)
    pen.quadraticBezierTo(start_p2.x, start_p2.y, start_p2_radius_after.x, start_p2_radius_after.y)
    pen.lineTo(start_p3.x, start_p3.y)
  } else if (start_style_type === 2) {
    // 圆角衬线：半圆（凸起右侧），凸出方向水平向右，凸出高度固定使 in_shu_start 处切线与 in_shu_start→p2 一致
    const shu_right = _vecNorm(_vecSub(in_shu_start, out_shu_start))
    const s_cord = _vecLen(_vecSub(start_p0, in_shu_start))
    const s_tan = _vecSub(start_p2, in_shu_start)
    const tytx = s_tan.y / (s_tan.x || 1e-9)
    const s_A = 4, s_B = 4 * s_cord * tytx, s_C = -s_cord * s_cord
    const s_hbase = (-s_B + Math.sqrt(s_B * s_B - 4 * s_A * s_C)) / (2 * s_A)
    const sh = s_hbase * (start_style_value / 2)
    if (sh <= 1e-6) {
      // 数值 0：无凸出，右边缘直接与主干右边缘重合（一条直线，无双影）
      pen.moveTo(start_p0.x, start_p0.y)
      pen.lineTo(in_shu_start.x, in_shu_start.y)
      pen.lineTo(start_p2.x, start_p2.y)
      pen.lineTo(start_p3.x, start_p3.y)
    } else {
      const start_arc = _arcBulge(start_p0, in_shu_start, shu_right, sh, 0, 0)
      pen.moveTo(start_p0.x, start_p0.y)
      pen.lineTo(start_arc.startPoint.x, start_arc.startPoint.y)
      for (let i = 0; i < start_arc.curves.length; i++) {
        const c = start_arc.curves[i]
        pen.bezierTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
      }
      pen.lineTo(in_shu_start.x, in_shu_start.y)
      pen.lineTo(start_p2.x, start_p2.y)
      pen.lineTo(start_p3.x, start_p3.y)
    }
  } else if (start_style_type === 3) {
    // 梯形衬线：右侧斜边（沿三角右腰）向右凸出，顶边连到竖上端，左侧切角 in_shu_start→p2→p3 保留
    const s_ru = _vecNorm(_vecSub(start_p1, start_p0))
    const s_cord = _vecLen(_vecSub(start_p0, in_shu_start))
    const s_h = s_cord * 0.3 * (start_style_value / 2)
    if (s_h <= 1e-6) {
      // 数值 0：无凸出，右边缘直接与主干右边缘重合（只一条直线，无双影）
      pen.moveTo(start_p0.x, start_p0.y)
      pen.lineTo(in_shu_start.x, in_shu_start.y)
      pen.lineTo(start_p2.x, start_p2.y)
      pen.lineTo(start_p3.x, start_p3.y)
    } else {
      const s_L = s_h / (s_ru.x || 1e-9)
      const st1 = _vecAdd(start_p0, _vecMul(s_ru, s_L))
      const st1_rb = FP.getPointOnLine(st1, start_p0, radius)
      const st1_ra = FP.getPointOnLine(st1, in_shu_start, radius)
      pen.moveTo(start_p0.x, start_p0.y)
      pen.lineTo(st1_rb.x, st1_rb.y)
      pen.quadraticBezierTo(st1.x, st1.y, st1_ra.x, st1_ra.y)
      pen.lineTo(in_shu_start.x, in_shu_start.y)
      pen.lineTo(start_p2.x, start_p2.y)
      pen.lineTo(start_p3.x, start_p3.y)
    }
  } else if (start_style_type === 0) {
    pen.moveTo(in_shu_start.x, in_shu_start.y)
    pen.lineTo(out_shu_start.x, out_shu_start.y)
  }

  // 绘制转角样式
  pen.lineTo(turn_p3.x, turn_p3.y)
  pen.lineTo(turn_p2_radius_after.x, turn_p2_radius_after.y)
  pen.quadraticBezierTo(turn_p2.x, turn_p2.y, turn_p2_radius_before.x, turn_p2_radius_before.y)
  pen.lineTo(turn_p1_radius_after.x, turn_p1_radius_after.y)
  pen.quadraticBezierTo(turn_p1.x, turn_p1.y, turn_p1_radius_before.x, turn_p1_radius_before.y)
  pen.lineTo(turn_p0.x, turn_p0.y)

  if (end_style_type === 1) {
    // 绘制衬线（三角衬线，现有）
    pen.lineTo(end_p0.x, end_p0.y)
    pen.lineTo(end_p1_radius_before.x, end_p1_radius_before.y)
    pen.quadraticBezierTo(end_p1.x, end_p1.y, end_p1_radius_after.x, end_p1_radius_after.y)
    pen.lineTo(end_p2_radius_before.x, end_p2_radius_before.y)
    pen.quadraticBezierTo(end_p2.x, end_p2.y, end_p2_radius_after.x, end_p2_radius_after.y)
    pen.lineTo(end_p3.x, end_p3.y)
  } else if (end_style_type === 2) {
    // 圆角衬线：半圆（弦 = 下边右端 p1 → 上边交点 p3，向上凸出弦长/2），保留下边缘 p0→p1
    const end_mid = _vecMul(_vecAdd(end_p1, end_p3), 0.5)
    const end_up = _vecNorm(_vecSub(end_p2, end_mid))
    const end_h = _vecLen(_vecSub(end_p1, end_p3)) / 2
    const end_arc = _arcBulge(end_p1, end_p3, end_up, end_h, 0, 0)
    pen.lineTo(end_p0.x, end_p0.y)
    pen.lineTo(end_p1.x, end_p1.y)
    pen.lineTo(end_arc.startPoint.x, end_arc.startPoint.y)
    for (let i = 0; i < end_arc.curves.length; i++) {
      const c = end_arc.curves[i]
      pen.bezierTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
    }
    pen.lineTo(end_p3.x, end_p3.y)
  } else if (end_style_type === 3) {
    // 梯形衬线：三角两个腰（p1→p2、p2→p3）截一道线形成平顶，顶点加圆角
    const end_u1 = _vecNorm(_vecSub(end_p1, end_p2))
    const end_u2 = _vecNorm(_vecSub(end_p3, end_p2))
    const end_cut = a * 0.35
    const end_p2p = _vecAdd(end_p2, _vecMul(end_u1, end_cut))
    const end_p3p = _vecAdd(end_p2, _vecMul(end_u2, end_cut))
    const end_p1_rb = FP.getPointOnLine(end_p1, end_p0, radius)
    const end_p1_ra = FP.getPointOnLine(end_p1, end_p2p, radius)
    const end_p2p_rb = FP.getPointOnLine(end_p2p, end_p1, radius)
    const end_p2p_ra = FP.getPointOnLine(end_p2p, end_p3p, radius)
    const end_p3p_rb = FP.getPointOnLine(end_p3p, end_p2p, radius)
    const end_p3p_ra = FP.getPointOnLine(end_p3p, end_p3, radius)
    pen.lineTo(end_p0.x, end_p0.y)
    pen.lineTo(end_p1_rb.x, end_p1_rb.y)
    pen.quadraticBezierTo(end_p1.x, end_p1.y, end_p1_ra.x, end_p1_ra.y)
    pen.lineTo(end_p2p_rb.x, end_p2p_rb.y)
    pen.quadraticBezierTo(end_p2p.x, end_p2p.y, end_p2p_ra.x, end_p2p_ra.y)
    pen.lineTo(end_p3p_rb.x, end_p3p_rb.y)
    pen.quadraticBezierTo(end_p3p.x, end_p3p.y, end_p3p_ra.x, end_p3p_ra.y)
    pen.lineTo(end_p3.x, end_p3.y)
  } else {
    pen.lineTo(out_zhe_end.x, out_zhe_end.y)
    pen.lineTo(in_zhe_end.x, in_zhe_end.y)
  }

  // 绘制右侧（内侧）轮廓
  pen.lineTo(in_radius_end_shu_zhe.x, in_radius_end_shu_zhe.y)
  pen.quadraticBezierTo(in_corner_shu_zhe.x, in_corner_shu_zhe.y, in_radius_start_shu_zhe.x, in_radius_start_shu_zhe.y)

  if (start_style_type >= 1) {
    // 绘制右侧（内侧）轮廓
    pen.lineTo(start_p0.x, start_p0.y)
  } else {
    pen.lineTo(in_shu_start.x, in_shu_start.y)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)