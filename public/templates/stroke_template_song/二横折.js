const ox = 500
const oy = 500
const x0 = 250
const y0 = 295
const params = {
  heng1_horizontalSpan: glyph.getParam('横1-水平延伸'),
  heng1_verticalSpan: glyph.getParam('横1-竖直延伸'),
  zhe1_horizontalSpan: glyph.getParam('折1-水平延伸'),
  zhe1_verticalSpan: glyph.getParam('折1-竖直延伸'),
  heng2_horizontalSpan: glyph.getParam('横2-水平延伸'),
  heng2_verticalSpan: glyph.getParam('横2-竖直延伸'),
  zhe2_horizontalSpan: glyph.getParam('折2-水平延伸'),
  zhe2_verticalSpan: glyph.getParam('折2-竖直延伸'),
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
    case 'heng1_end': {
      const heng1_vertical_span_range = glyph.getParamRange('横1-竖直延伸')
      deltaY = range(deltaY, heng1_vertical_span_range)
      jointsMap['heng1_end'] = {
        x: glyph.tempData['heng1_end'].x + deltaX,
        y: glyph.tempData['heng1_end'].y + deltaY,
      }
      jointsMap['zhe1_start'] = {
        x: glyph.tempData['zhe1_start'].x + deltaX,
        y: glyph.tempData['zhe1_start'].y + deltaY,
      }
      jointsMap['zhe1_end'] = {
        x: glyph.tempData['zhe1_end'].x + deltaX,
        y: glyph.tempData['zhe1_end'].y + deltaY,
      }
      jointsMap['heng2_start'] = {
        x: glyph.tempData['heng2_start'].x + deltaX,
        y: glyph.tempData['heng2_start'].y + deltaY,
      }
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'zhe1_start': {
      const heng1_vertical_span_range = glyph.getParamRange('横1-竖直延伸')
      deltaY = range(deltaY, heng1_vertical_span_range)
      jointsMap['heng1_end'] = {
        x: glyph.tempData['heng1_end'].x + deltaX,
        y: glyph.tempData['heng1_end'].y + deltaY,
      }
      jointsMap['zhe1_start'] = {
        x: glyph.tempData['zhe1_start'].x + deltaX,
        y: glyph.tempData['zhe1_start'].y + deltaY,
      }
      jointsMap['zhe1_end'] = {
        x: glyph.tempData['zhe1_end'].x + deltaX,
        y: glyph.tempData['zhe1_end'].y + deltaY,
      }
      jointsMap['heng2_start'] = {
        x: glyph.tempData['heng2_start'].x + deltaX,
        y: glyph.tempData['heng2_start'].y + deltaY,
      }
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'zhe1_end': {
      jointsMap['zhe1_end'] = {
        x: glyph.tempData['zhe1_end'].x + deltaX,
        y: glyph.tempData['zhe1_end'].y + deltaY,
      }
      jointsMap['heng2_start'] = {
        x: glyph.tempData['heng2_start'].x + deltaX,
        y: glyph.tempData['heng2_start'].y + deltaY,
      }
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'heng2_start': {
      jointsMap['zhe1_end'] = {
        x: glyph.tempData['zhe1_end'].x + deltaX,
        y: glyph.tempData['zhe1_end'].y + deltaY,
      }
      jointsMap['heng2_start'] = {
        x: glyph.tempData['heng2_start'].x + deltaX,
        y: glyph.tempData['heng2_start'].y + deltaY,
      }
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'heng2_end': {
      const heng2_vertical_span_range = glyph.getParamRange('横2-竖直延伸')
      deltaY = range(deltaY, heng2_vertical_span_range)
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'zhe2_start': {
      const zhe2_vertical_span_range = glyph.getParamRange('折2-竖直延伸')
      deltaY = range(deltaY, zhe2_vertical_span_range)
      jointsMap['heng2_end'] = {
        x: glyph.tempData['heng2_end'].x + deltaX,
        y: glyph.tempData['heng2_end'].y + deltaY,
      }
      jointsMap['zhe2_start'] = {
        x: glyph.tempData['zhe2_start'].x + deltaX,
        y: glyph.tempData['zhe2_start'].y + deltaY,
      }
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
      }
      break
    }
    case 'zhe2_end': {
      jointsMap['zhe2_end'] = {
        x: glyph.tempData['zhe2_end'].x + deltaX,
        y: glyph.tempData['zhe2_end'].y + deltaY,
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
  glyph.setParam('横1-水平延伸', _params.heng1_horizontalSpan)
  glyph.setParam('横1-竖直延伸', _params.heng1_verticalSpan)
  glyph.setParam('折1-水平延伸', _params.zhe1_horizontalSpan)
  glyph.setParam('折1-竖直延伸', _params.zhe1_verticalSpan)
  glyph.setParam('横2-水平延伸', _params.heng2_horizontalSpan)
  glyph.setParam('横2-竖直延伸', _params.heng2_verticalSpan)
  glyph.setParam('折2-水平延伸', _params.zhe2_horizontalSpan)
  glyph.setParam('折2-竖直延伸', _params.zhe2_verticalSpan)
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
  const { heng1_start, heng1_end, zhe1_start, zhe1_end, heng2_start, heng2_end, zhe2_start, zhe2_end } = jointsMap
  const heng1_horizontal_span_range = glyph.getParamRange('横1-水平延伸')
  const heng1_vertical_span_range = glyph.getParamRange('横1-竖直延伸')
  const zhe1_horizontal_span_range = glyph.getParamRange('折1-水平延伸')
  const zhe1_vertical_span_range = glyph.getParamRange('折1-竖直延伸')
  const heng2_horizontal_span_range = glyph.getParamRange('横2-水平延伸')
  const heng2_vertical_span_range = glyph.getParamRange('横2-竖直延伸')
  const zhe2_horizontal_span_range = glyph.getParamRange('折2-水平延伸')
  const zhe2_vertical_span_range = glyph.getParamRange('折2-竖直延伸')
  const heng1_horizontalSpan = range(heng1_end.x - heng1_start.x, heng1_horizontal_span_range)
  const heng1_verticalSpan = range(heng1_start.y - heng1_end.y, heng1_vertical_span_range)
  const zhe1_horizontalSpan = range(zhe1_start.x - zhe1_end.x, zhe1_horizontal_span_range)
  const zhe1_verticalSpan = range(zhe1_end.y - zhe1_start.y, zhe1_vertical_span_range)
  const heng2_horizontalSpan = range(heng2_end.x - heng2_start.x, heng2_horizontal_span_range)
  const heng2_verticalSpan = range(heng2_start.y - heng2_end.y, heng2_vertical_span_range)
  const zhe2_horizontalSpan = range(zhe2_start.x - zhe2_end.x, zhe2_horizontal_span_range)
  const zhe2_verticalSpan = range(zhe2_end.y - zhe2_start.y, zhe2_vertical_span_range)
  return {
    heng1_horizontalSpan,
    heng1_verticalSpan,
    zhe1_horizontalSpan,
    zhe1_verticalSpan,
    heng2_horizontalSpan,
    heng2_verticalSpan,
    zhe2_horizontalSpan,
    zhe2_verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    heng1_horizontalSpan,
    heng1_verticalSpan,
    zhe1_horizontalSpan,
    zhe1_verticalSpan,
    heng2_horizontalSpan,
    heng2_verticalSpan,
    zhe2_horizontalSpan,
    zhe2_verticalSpan,
    skeletonRefPos,
  } = params
  let { weight } = global_params

  const _weight = weight * 1.0

  // 横1
  let heng1_start, heng1_end
  const heng1_start_ref = new FP.Joint(
    'heng1_start_ref',
    {
      x: x0,
      y: y0 + heng1_verticalSpan / 2,
    },
  )
  const heng1_end_ref = new FP.Joint(
    'heng1_end_ref',
    {
      x: heng1_start_ref.x + heng1_horizontalSpan,
      y: heng1_start_ref.y - heng1_verticalSpan,
    },
  )
  if (skeletonRefPos === 1) {
    // 骨架参考位置为右侧（上侧）
    heng1_start = new FP.Joint(
      'heng1_start',
      {
        x: heng1_start_ref.x,
        y: heng1_start_ref.y + _weight / 2,
      },
    )
    heng1_end = new FP.Joint(
      'heng1_end',
      {
        x: heng1_end_ref.x,
        y: heng1_end_ref.y + _weight / 2,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    heng1_start = new FP.Joint(
      'heng1_start',
      {
        x: heng1_start_ref.x,
        y: heng1_start_ref.y - _weight / 2,
      },
    )
    heng1_end = new FP.Joint(
      'heng1_end',
      {
        x: heng1_end_ref.x,
        y: heng1_end_ref.y - _weight / 2,
      },
    )
  } else {
    // 默认骨架参考位置，即骨架参考位置为中间实际绘制的骨架位置
    heng1_start = new FP.Joint(
      'heng1_start',
      {
        x: heng1_start_ref.x,
        y: heng1_start_ref.y,
      },
    )
    heng1_end = new FP.Joint(
      'heng1_end',
      {
        x: heng1_end_ref.x,
        y: heng1_end_ref.y,
      },
    )
  }
  glyph.addJoint(heng1_start_ref)
  glyph.addJoint(heng1_end_ref)
  glyph.addRefLine(refline(heng1_start_ref, heng1_end_ref, 'ref'))

  // 折1
  const zhe1_start = new FP.Joint(
    'zhe1_start',
    {
      x: heng1_end.x,
      y: heng1_end.y,
    },
  )
  const zhe1_end = new FP.Joint(
    'zhe1_end',
    {
      x: zhe1_start.x - zhe1_horizontalSpan,
      y: zhe1_start.y + zhe1_verticalSpan,
    },
  )

  // 横2
  const heng2_start = new FP.Joint(
    'heng2_start',
    {
      x: zhe1_start.x - zhe1_horizontalSpan,
      y: zhe1_start.y + zhe1_verticalSpan,
    },
  )
  const heng2_end = new FP.Joint(
    'heng2_end',
    {
      x: heng2_start.x + heng2_horizontalSpan,
      y: heng2_start.y - heng2_verticalSpan,
    },
  )

  // 折2
  const zhe2_start = new FP.Joint(
    'zhe2_start',
    {
      x: heng2_end.x,
      y: heng2_end.y,
    },
  )
  const zhe2_end = new FP.Joint(
    'zhe2_end',
    {
      x: zhe2_start.x - zhe2_horizontalSpan,
      y: zhe2_start.y + zhe2_verticalSpan,
    },
  )

  glyph.addJoint(heng1_start)
  glyph.addJoint(heng1_end)
  glyph.addJoint(zhe1_start)
  glyph.addJoint(zhe1_end)
  glyph.addJoint(heng2_start)
  glyph.addJoint(heng2_end)
  glyph.addJoint(zhe2_start)
  glyph.addJoint(zhe2_end)

  const skeleton = {
    heng1_start,
    heng1_end,
    zhe1_start,
    zhe1_end,
    heng2_start,
    heng2_end,
    zhe2_start,
    zhe2_end,
  }

  glyph.addRefLine(refline(heng1_start, heng1_end))
  glyph.addRefLine(refline(zhe1_start, zhe1_end))
  glyph.addRefLine(refline(heng2_start, heng2_end))
  glyph.addRefLine(refline(zhe2_start, zhe2_end))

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

// ===== 衬线几何辅助（圆角衬线 / 梯形衬线 / 圆头起笔）=====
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

const getComponents = (skeleton, global_params) => {
  let {
    weights_variation_power,
    start_style_type,
    start_style_value,
    turn_style_type,
    turn_style_value,
    end_style_type,
    end_style_value,
    bending_degree,
    weight,
    stress_ratio,
  } = global_params

  const getStartStyle = (start_style_type, start_style_value) => {
    if (start_style_type === 1) {
      // 起笔上下凸起长方形
      return {
        start_style_decorator_width: start_style_value * 20,
        start_style_decorator_height: weight * 0.25,
      }
    } else if (start_style_type === 2) {
      // 起笔上下凸起长方形，长方形内侧转角为圆角
      return {
        start_style_decorator_width: start_style_value * 20,
        start_style_decorator_height: weight * 0.25,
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
    heng1_start,
    heng1_end,
    zhe1_start,
    zhe1_end,
    heng2_start,
    heng2_end,
    zhe2_start,
    zhe2_end,
  } = skeleton
  heng1_start = FP.clonePoint(heng1_start)
  zhe2_end = FP.clonePoint(zhe2_end)
  heng1_start = FP.goStraight(heng1_end, heng1_start, global_params.originalWeight * 0.5)
  zhe2_end = FP.goStraight(zhe2_start, zhe2_end, global_params.originalWeight * 0.5)

  // 竖横比，竖的厚度比横的厚度
  const serif_size = 2.0
  const radius = 10
  const _weight = weight / stress_ratio
  const turn_angle_1 = FP.degreeToRadius(10)
  const turn_angle_2 = FP.degreeToRadius(15)
  const end_length = 100

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_heng1_start, out_heng1_end, in_heng1_start, in_heng1_end } = FP.getLineContours('heng1', { heng1_start, heng1_end }, _weight)
  const { out_zhe1_start, out_zhe1_end, in_zhe1_start, in_zhe1_end } = FP.getLineContours('zhe1', { zhe1_start, zhe1_end }, weight)
  const { out_heng2_start, out_heng2_end, in_heng2_start, in_heng2_end } = FP.getLineContours('heng2', { heng2_start, heng2_end }, _weight)
  const { out_zhe2_start, out_zhe2_end, in_zhe2_start, in_zhe2_end } = FP.getLineContours('zhe2', { zhe2_start, zhe2_end }, weight)
  const { corner: in_corner_heng1_zhe1 } = FP.getIntersection(
    { type: 'line', start: in_heng1_start, end: in_heng1_end },
    { type: 'line', start: in_zhe1_start, end: in_zhe1_end },
  )
  const { corner: out_corner_heng1_zhe1 } = FP.getIntersection(
    { type: 'line', start: out_heng1_start, end: out_heng1_end },
    { type: 'line', start: out_zhe1_start, end: out_zhe1_end },
  )
  const { corner: in_corner_zhe1_heng2 } = FP.getIntersection(
    { type: 'line', start: in_zhe1_start, end: in_zhe1_end },
    { type: 'line', start: in_heng2_start, end: in_heng2_end },
  )
  const { corner: out_corner_zhe1_heng2 } = FP.getIntersection(
    { type: 'line', start: out_zhe1_start, end: out_zhe1_end },
    { type: 'line', start: out_heng2_start, end: out_heng2_end },
  )
  const { corner: in_corner_heng2_zhe2 } = FP.getIntersection(
    { type: 'line', start: in_heng2_start, end: in_heng2_end },
    { type: 'line', start: in_zhe2_start, end: in_zhe2_end },
  )
  const { corner: out_corner_heng2_zhe2 } = FP.getIntersection(
    { type: 'line', start: out_heng2_start, end: out_heng2_end },
    { type: 'line', start: out_zhe2_start, end: out_zhe2_end },
  )
  const { corner: out_corner_heng1_zhe1_down } = FP.getIntersection(
    { type: 'line', start: out_zhe1_start, end: in_zhe1_end },
    { type: 'line', start: in_heng1_start, end: in_heng1_end }
  )
  const out_corner_heng1_zhe1_up = {
    x: out_corner_heng1_zhe1_down.x,
    y: out_corner_heng1_zhe1_down.y - weight,
  }
  const { corner: out_corner_heng2_zhe2_down } = FP.getIntersection(
    { type: 'line', start: out_zhe2_start, end: in_zhe2_end },
    { type: 'line', start: in_heng2_start, end: in_heng2_end }
  )
  const out_corner_heng2_zhe2_up = {
    x: out_corner_heng2_zhe2_down.x,
    y: out_corner_heng2_zhe2_down.y - weight,
  }

  // 计算横1折1拐角处内外圆角相关的点与数据
  let in_radius_heng1_zhe1 = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_heng1_zhe1 = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
  // 如果in_radius超出横1或折1长度，取横1或折1的最小长度
  const in_radius_min_length_heng1_zhe1 = Math.min(
    getDistance(in_corner_heng1_zhe1, in_heng1_start),
    getDistance(in_corner_heng1_zhe1, in_zhe1_end),
  )
  const out_radius_min_length_heng1_zhe1 = Math.min(
    getDistance(out_zhe1_end, out_heng1_start),
    getDistance(out_zhe1_start, out_zhe1_end),
  )
  if (in_radius_heng1_zhe1 >= in_radius_min_length_heng1_zhe1) {
    in_radius_heng1_zhe1 = in_radius_min_length_heng1_zhe1
  }
  if (out_radius_heng1_zhe1 >= out_radius_min_length_heng1_zhe1) {
    out_radius_heng1_zhe1 = out_radius_min_length_heng1_zhe1
  }
  const in_radius_start_heng1_zhe1 = {
    x: in_corner_heng1_zhe1.x - in_radius_heng1_zhe1,
    y: in_corner_heng1_zhe1.y,
  }
  const in_radius_end_heng1_zhe1 = getRadiusPoint({
    start: in_corner_heng1_zhe1,
    end: in_zhe1_end,
    radius: in_radius_heng1_zhe1,
  })
  const out_radius_start_heng1_zhe1 = {
    x: out_corner_heng1_zhe1.x - out_radius_heng1_zhe1,
    y: out_corner_heng1_zhe1.y,
  }
  const out_radius_end_heng1_zhe1 = getRadiusPoint({
    start: out_corner_heng1_zhe1,
    end: out_zhe1_end,
    radius: out_radius_heng1_zhe1,
  })

  // 计算横2折2拐角处内外圆角相关的点与数据
  let in_radius_heng2_zhe2 = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_heng2_zhe2 = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
  // 如果in_radius超出横1或折1长度，取横1或折1的最小长度
  const in_radius_min_length_heng2_zhe2 = Math.min(
    getDistance(in_corner_heng2_zhe2, in_heng2_start),
    getDistance(in_corner_heng2_zhe2, in_zhe2_end),
  )
  const out_radius_min_length_heng2_zhe2 = Math.min(
    getDistance(out_zhe2_end, out_heng2_start),
    getDistance(out_zhe2_start, out_zhe2_end),
  )
  if (in_radius_heng2_zhe2 >= in_radius_min_length_heng2_zhe2) {
    in_radius_heng2_zhe2 = in_radius_min_length_heng2_zhe2
  }
  if (out_radius_heng2_zhe2 >= out_radius_min_length_heng2_zhe2) {
    out_radius_heng2_zhe2 = out_radius_min_length_heng2_zhe2
  }
  const in_radius_start_heng2_zhe2 = {
    x: in_corner_heng2_zhe2.x - in_radius_heng2_zhe2,
    y: in_corner_heng2_zhe2.y,
  }
  const in_radius_end_heng2_zhe2 = getRadiusPoint({
    start: in_corner_heng2_zhe2,
    end: in_zhe2_end,
    radius: in_radius_heng2_zhe2,
  })
  const out_radius_start_heng2_zhe2 = {
    x: out_corner_heng2_zhe2.x - out_radius_heng2_zhe2,
    y: out_corner_heng2_zhe2.y,
  }
  const out_radius_end_heng2_zhe2 = getRadiusPoint({
    start: out_corner_heng2_zhe2,
    end: out_zhe2_end,
    radius: out_radius_heng2_zhe2,
  })

  let turn_data_heng1_zhe1 = {}
  let turn_data_heng2_zhe2
  // 计算转角风格1（凸起，圆滑连接）所需要的数据
  {
    const turn_length = 20 * turn_style_value
    const { inner_angle, mid_angle, angle1, angle2 } = FP.getTurnAngles(out_heng1_start, out_corner_heng1_zhe1, out_zhe1_end)
    const inner_corner_length = weight
    const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
    const turn_control_1 = {
      x: out_corner_heng1_zhe1.x - corner_radius,
      y: out_corner_heng1_zhe1.y,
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
      start: out_corner_heng1_zhe1,
      end: out_zhe1_end,
      radius: corner_radius,
    })
    const turn_start_2 = getRadiusPoint({
      start: turn_control_2,
      end: out_zhe1_end,
      radius: corner_radius,
    })
    const turn_end_2 = {
      x: turn_control_2.x + turn_length * Math.cos(mid_angle),
      y: turn_control_2.y - turn_length * Math.sin(mid_angle),
    }
    turn_data_heng1_zhe1 = {
      turn_start_1,
      turn_control_1,
      turn_end_1,
      turn_start_2,
      turn_control_2,
      turn_end_2,
    }
  }
  {
    const turn_length = 20 * turn_style_value
    const { inner_angle, mid_angle, angle1, angle2 } = FP.getTurnAngles(out_heng2_start, out_corner_heng2_zhe2, out_zhe2_end)
    const inner_corner_length = weight
    const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
    const turn_control_1 = {
      x: out_corner_heng2_zhe2.x - corner_radius,
      y: out_corner_heng2_zhe2.y,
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
      start: out_corner_heng2_zhe2,
      end: out_zhe2_end,
      radius: corner_radius,
    })
    const turn_start_2 = getRadiusPoint({
      start: turn_control_2,
      end: out_zhe2_end,
      radius: corner_radius,
    })
    const turn_end_2 = {
      x: turn_control_2.x + turn_length * Math.cos(mid_angle),
      y: turn_control_2.y - turn_length * Math.sin(mid_angle),
    }
    turn_data_heng2_zhe2 = {
      turn_start_1,
      turn_control_1,
      turn_end_1,
      turn_start_2,
      turn_control_2,
      turn_end_2,
    }
  }

  const turn_1_p0 = turn_data_heng1_zhe1.turn_control_2
  const turn_1_p3 = turn_data_heng1_zhe1.turn_control_1
  const turn_1_p1_vector = FP.turnAngleFromStart(turn_1_p0, turn_data_heng1_zhe1.turn_end_2, -turn_angle_2, 100)
  const turn_1_p2_vector = FP.turnAngleFromStart(turn_1_p3, turn_data_heng1_zhe1.turn_end_1, turn_angle_1, 100)
  const { corner: turn_1_p1 } = FP.getIntersection(
    { type: 'line', start: turn_1_p0, end: turn_1_p1_vector },
    { type: 'line', start: turn_data_heng1_zhe1.turn_end_2, end: turn_data_heng1_zhe1.turn_end_1 }
  )
  const { corner: turn_1_p2 } = FP.getIntersection(
    { type: 'line', start: turn_1_p3, end: turn_1_p2_vector },
    { type: 'line', start: turn_data_heng1_zhe1.turn_end_2, end: turn_data_heng1_zhe1.turn_end_1 }
  )
  const turn_1_p1_radius_before = FP.getPointOnLine(turn_1_p1, turn_1_p0, radius)
  const turn_1_p1_radius_after = FP.getPointOnLine(turn_1_p1, turn_1_p2, radius)
  const turn_1_p2_radius_after = FP.getPointOnLine(turn_1_p2, turn_1_p3, radius)
  const turn_1_p2_radius_before = FP.getPointOnLine(turn_1_p2, turn_1_p1, radius)

  const turn_2_p0 = turn_data_heng2_zhe2.turn_control_2
  const turn_2_p3 = turn_data_heng2_zhe2.turn_control_1
  const turn_2_p1_vector = FP.turnAngleFromStart(turn_2_p0, turn_data_heng2_zhe2.turn_end_2, -turn_angle_2, 100)
  const turn_2_p2_vector = FP.turnAngleFromStart(turn_2_p3, turn_data_heng2_zhe2.turn_end_1, turn_angle_1, 100)
  const { corner: turn_2_p1 } = FP.getIntersection(
    { type: 'line', start: turn_2_p0, end: turn_2_p1_vector },
    { type: 'line', start: turn_data_heng2_zhe2.turn_end_2, end: turn_data_heng2_zhe2.turn_end_1 }
  )
  const { corner: turn_2_p2 } = FP.getIntersection(
    { type: 'line', start: turn_2_p3, end: turn_2_p2_vector },
    { type: 'line', start: turn_data_heng2_zhe2.turn_end_2, end: turn_data_heng2_zhe2.turn_end_1 }
  )
  const turn_2_p1_radius_before = FP.getPointOnLine(turn_2_p1, turn_2_p0, radius)
  const turn_2_p1_radius_after = FP.getPointOnLine(turn_2_p1, turn_2_p2, radius)
  const turn_2_p2_radius_after = FP.getPointOnLine(turn_2_p2, turn_2_p3, radius)
  const turn_2_p2_radius_before = FP.getPointOnLine(turn_2_p2, turn_2_p1, radius)

  const a = _weight * 3 * end_style_value

  const end_p0 = FP.getPointOnLine(in_zhe2_end, in_zhe2_start, end_length)
  const end_p1 = FP.getPointOnLine(in_zhe2_end, in_zhe2_start, end_length * 0.5)
  const end_p5 = FP.getPointOnLine(out_zhe2_end, out_zhe2_start, end_length)
  const end_p4 = FP.getPointOnLine(out_zhe2_end, out_zhe2_start, end_length * 0.5)
  const end_right_vector_end = FP.turnAngleFromEnd(end_p5, end_p4, FP.degreeToRadius(10), end_length)
  const end_left_vector_end = FP.turnAngleFromEnd(end_p0, end_p1, FP.degreeToRadius(-10), end_length)
  const end_top_vector_end = FP.turnAngleFromStart(zhe2_end, out_zhe2_end, FP.degreeToRadius(15), end_length)
  const { corner: end_p2 } = FP.getIntersection(
    { type: 'line', start: end_p1, end: end_left_vector_end },
    { type: 'line', start: zhe2_end, end: end_top_vector_end },
  )
  const { corner: end_p3 } = FP.getIntersection(
    { type: 'line', start: end_p4, end: end_right_vector_end },
    { type: 'line', start: zhe2_end, end: end_top_vector_end },
  )
  const end_p2_radius_before = FP.getPointOnLine(end_p2, end_p1, radius)
  const end_p2_radius_after = FP.getPointOnLine(end_p2, end_p3, radius)
  const end_p3_radius_before = FP.getPointOnLine(end_p3, end_p2, radius)
  const end_p3_radius_after = FP.getPointOnLine(end_p3, end_p4, radius)

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  // 按逆时针方向绘制轮廓
  // 绘制内侧轮廓
  pen.moveTo(in_heng1_start.x, in_heng1_start.y)
  pen.lineTo(in_corner_heng1_zhe1.x, in_corner_heng1_zhe1.y)
  pen.lineTo(in_corner_zhe1_heng2.x, in_corner_zhe1_heng2.y)
  pen.lineTo(in_corner_heng2_zhe2.x, in_corner_heng2_zhe2.y)

  if (end_style_type === 1) {
    // 三角衬线（现有）
    pen.lineTo(end_p0.x, end_p0.y)
    pen.quadraticBezierTo(end_p1.x, end_p1.y, end_p2_radius_before.x, end_p2_radius_before.y)
    pen.quadraticBezierTo(end_p2.x, end_p2.y, end_p2_radius_after.x, end_p2_radius_after.y)
    pen.lineTo(end_p3_radius_before.x, end_p3_radius_before.y)
    pen.quadraticBezierTo(end_p3.x, end_p3.y, end_p3_radius_after.x, end_p3_radius_after.y)
    pen.quadraticBezierTo(end_p4.x, end_p4.y, end_p5.x, end_p5.y)
  } else if (end_style_type === 2) {
    // 圆角衬线：半圆（弦 = 下边 p1 → p4，向顶部凸出弦长/2），保留下边缘 p0→p1 与 p4→p5
    const end_mid = _vecMul(_vecAdd(end_p1, end_p4), 0.5)
    const end_up = _vecNorm(_vecSub(_vecMul(_vecAdd(end_p2, end_p3), 0.5), end_mid))
    const end_h = _vecLen(_vecSub(end_p1, end_p4)) / 2
    const end_arc = _arcBulge(end_p1, end_p4, end_up, end_h, 0, 0)
    const end_p1_radius_before = FP.getPointOnLine(end_p1, end_p0, radius)
    const end_p1_radius_after = FP.getPointOnLine(end_p1, end_arc.startPoint, radius)
    const end_p4_radius_before = FP.getPointOnLine(end_p4, end_arc.endPoint, radius)
    const end_p4_radius_after = FP.getPointOnLine(end_p4, end_p5, radius)
    pen.lineTo(end_p0.x, end_p0.y)
    pen.lineTo(end_p1_radius_before.x, end_p1_radius_before.y)
    pen.quadraticBezierTo(end_p1.x, end_p1.y, end_p1_radius_after.x, end_p1_radius_after.y)
    pen.lineTo(end_arc.startPoint.x, end_arc.startPoint.y)
    for (let i = 0; i < end_arc.curves.length; i++) {
      const c = end_arc.curves[i]
      pen.bezierTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
    }
    pen.lineTo(end_p4_radius_before.x, end_p4_radius_before.y)
    pen.quadraticBezierTo(end_p4.x, end_p4.y, end_p4_radius_after.x, end_p4_radius_after.y)
    pen.lineTo(end_p5.x, end_p5.y)
  } else if (end_style_type === 3) {
    // 梯形衬线：三角两个腰（p1→p2、p4→p3）截一道线形成平顶，顶点加圆角
    const end_u1 = _vecNorm(_vecSub(end_p1, end_p2))
    const end_u2 = _vecNorm(_vecSub(end_p4, end_p3))
    const end_cut = a * 0.35
    const end_p2p = _vecAdd(end_p2, _vecMul(end_u1, end_cut))
    const end_p3p = _vecAdd(end_p3, _vecMul(end_u2, end_cut))
    const end_p1_rb = FP.getPointOnLine(end_p1, end_p0, radius)
    const end_p1_ra = FP.getPointOnLine(end_p1, end_p2p, radius)
    const end_p2p_rb = FP.getPointOnLine(end_p2p, end_p1, radius)
    const end_p2p_ra = FP.getPointOnLine(end_p2p, end_p3p, radius)
    const end_p3p_rb = FP.getPointOnLine(end_p3p, end_p2p, radius)
    const end_p3p_ra = FP.getPointOnLine(end_p3p, end_p4, radius)
    const end_p4_rb = FP.getPointOnLine(end_p4, end_p3p, radius)
    const end_p4_ra = FP.getPointOnLine(end_p4, end_p5, radius)
    pen.lineTo(end_p0.x, end_p0.y)
    pen.lineTo(end_p1_rb.x, end_p1_rb.y)
    pen.quadraticBezierTo(end_p1.x, end_p1.y, end_p1_ra.x, end_p1_ra.y)
    pen.lineTo(end_p2p_rb.x, end_p2p_rb.y)
    pen.quadraticBezierTo(end_p2p.x, end_p2p.y, end_p2p_ra.x, end_p2p_ra.y)
    pen.lineTo(end_p3p_rb.x, end_p3p_rb.y)
    pen.quadraticBezierTo(end_p3p.x, end_p3p.y, end_p3p_ra.x, end_p3p_ra.y)
    pen.lineTo(end_p4_rb.x, end_p4_rb.y)
    pen.quadraticBezierTo(end_p4.x, end_p4.y, end_p4_ra.x, end_p4_ra.y)
    pen.lineTo(end_p5.x, end_p5.y)
  } else if (end_style_type === 0) {
    pen.lineTo(in_zhe2_end.x, in_zhe2_end.y)
    pen.lineTo(out_zhe2_end.x, out_zhe2_end.y)
  }

  // 绘制外侧轮廓
  // 绘制转2角衬线
  pen.lineTo(turn_2_p0.x, turn_2_p0.y)
  pen.lineTo(turn_2_p1_radius_before.x, turn_2_p1_radius_before.y)
  pen.quadraticBezierTo(turn_2_p1.x, turn_2_p1.y, turn_2_p1_radius_after.x, turn_2_p1_radius_after.y)
  pen.lineTo(turn_2_p2_radius_before.x, turn_2_p2_radius_before.y)
  pen.quadraticBezierTo(turn_2_p2.x, turn_2_p2.y, turn_2_p2_radius_after.x, turn_2_p2_radius_after.y)
  pen.lineTo(turn_2_p3.x, turn_2_p3.y)

  pen.lineTo(out_corner_zhe1_heng2.x, out_corner_zhe1_heng2.y)

  // 绘制转1角衬线
  pen.lineTo(turn_1_p0.x, turn_1_p0.y)
  pen.lineTo(turn_1_p1_radius_before.x, turn_1_p1_radius_before.y)
  pen.quadraticBezierTo(turn_1_p1.x, turn_1_p1.y, turn_1_p1_radius_after.x, turn_1_p1_radius_after.y)
  pen.lineTo(turn_1_p2_radius_before.x, turn_1_p2_radius_before.y)
  pen.quadraticBezierTo(turn_1_p2.x, turn_1_p2.y, turn_1_p2_radius_after.x, turn_1_p2_radius_after.y)
  pen.lineTo(turn_1_p3.x, turn_1_p3.y)

  pen.lineTo(out_heng1_start.x, out_heng1_start.y)

  // 起笔样式（方头/斜切/圆切/圆头）
  if (start_style_type === 2) {
    // 斜切：起笔左上角斜切
    const value = start_style_value * _weight * 0.5
    pen.lineTo(out_heng1_start.x - value, out_heng1_start.y)
    pen.lineTo(in_heng1_start.x - value * 0.1, in_heng1_start.y)
    pen.lineTo(in_heng1_start.x, in_heng1_start.y)
  } else if (start_style_type === 3) {
    // 圆切：起笔左上角圆切（圆弧）
    const value = start_style_value * _weight * 0.5
    pen.lineTo(out_heng1_start.x - value, out_heng1_start.y)
    pen.bezierTo(out_heng1_start.x - value, out_heng1_start.y + _weight * 0.75, in_heng1_start.x - value * 0.1, in_heng1_start.y, in_heng1_start.x, in_heng1_start.y)
  } else if (start_style_type === 4) {
    // 圆头：起笔端半圆（弦=横厚度，向左凸出，长度不变）
    const start_arc = _arcBulge(out_heng1_start, in_heng1_start, { x: -1, y: 0 }, _vecLen(_vecSub(out_heng1_start, in_heng1_start)) / 2, 0, 0)
    pen.lineTo(start_arc.startPoint.x, start_arc.startPoint.y)
    for (let i = 0; i < start_arc.curves.length; i++) {
      const c = start_arc.curves[i]
      pen.bezierTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
    }
    pen.lineTo(in_heng1_start.x, in_heng1_start.y)
  } else {
    // 方头（默认）
    pen.lineTo(in_heng1_start.x, in_heng1_start.y)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)