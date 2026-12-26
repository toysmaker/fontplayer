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
  stress_ratio: glyph.getParam('竖横比'),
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
      const vertical_span_range = glyph.getParamRange('竖直延伸')
      deltaY = range(deltaY, vertical_span_range)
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
  let { weight } = global_params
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

const getComponents = (skeleton, global_params) => {
  // 获取骨架以外的全局风格变量
  let {
    start_style_type,
    start_style_value,
    end_style_type,
    end_style_value,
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

  // 根据骨架计算轮廓关键点
  let { start, end } = skeleton
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  // 竖横比，竖的厚度比横的厚度
  const serif_size = 2.0
  const radius = 10
  const _weight = weight / stress_ratio
  const a = _weight * 3 * end_style_value//serif_size
  const b = a * Math.cos(FP.degreeToRadius(50)) * 2

  // out指上侧（外侧）轮廓线
  // in指下侧（内侧）轮廓线
  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start: start, heng_end: end }, _weight)

  // 切线（向右，沿横切线方向）
  const end_t = _vecNorm(_vecSub(in_heng_end, in_heng_start))

  const end_p0 = FP.getPointOnLine(in_heng_end, in_heng_start, b)
  const end_p1 = in_heng_end
  const end_p2 = FP.turnAngleFromEnd(end_p0, end_p1, FP.degreeToRadius(130), a)
  const { corner: end_p3 } = FP.getIntersection(
    { type: 'line', start: end_p2, end: end_p0 },
    { type: 'line', start: out_heng_start, end: out_heng_end },
  )
  const end_p1_radius_before = FP.getPointOnLine(end_p1, end_p0, radius)
  const end_p1_radius_after = FP.getPointOnLine(end_p1, end_p2, radius)
  const end_p2_radius_before = FP.getPointOnLine(end_p2, end_p1, radius)
  const end_p2_radius_after = FP.getPointOnLine(end_p2, end_p3, radius)

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  // 按逆时针方向绘制轮廓
  // 绘制横的下侧轮廓
  pen.moveTo(in_heng_start.x, in_heng_start.y)

  if (end_style_type === 1) {
    // 三角衬线（现有）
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
    pen.lineTo(in_heng_end.x, in_heng_end.y)
    pen.lineTo(out_heng_end.x, out_heng_end.y)
  }

  // 绘制横的上侧轮廓
  pen.lineTo(out_heng_start.x, out_heng_start.y)

  // 起笔样式（方头/斜切/圆切/圆头）
  if (start_style_type === 2) {
    // 斜切：起笔左上角斜切
    const value = start_style_value * _weight * 0.5
    pen.lineTo(out_heng_start.x - value, out_heng_start.y)
    pen.lineTo(in_heng_start.x - value * 0.1, in_heng_start.y)
    pen.lineTo(in_heng_start.x, in_heng_start.y)
  } else if (start_style_type === 3) {
    // 圆切：起笔左上角圆切（圆弧）
    const value = start_style_value * _weight * 0.5
    pen.lineTo(out_heng_start.x - value, out_heng_start.y)
    pen.bezierTo(out_heng_start.x - value, out_heng_start.y + _weight * 0.75, in_heng_start.x - value * 0.1, in_heng_start.y, in_heng_start.x, in_heng_start.y)
  } else if (start_style_type === 4) {
    // 圆头：起笔端半圆（弦=横厚度，向左凸出，长度不变）
    const start_arc = _arcBulge(out_heng_start, in_heng_start, { x: -1, y: 0 }, _vecLen(_vecSub(out_heng_start, in_heng_start)) / 2, 0, 0)
    pen.lineTo(start_arc.startPoint.x, start_arc.startPoint.y)
    for (let i = 0; i < start_arc.curves.length; i++) {
      const c = start_arc.curves[i]
      pen.bezierTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
    }
    pen.lineTo(in_heng_start.x, in_heng_start.y)
  } else {
    // 方头（默认）
    pen.lineTo(in_heng_start.x, in_heng_start.y)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)