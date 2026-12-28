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
  const { draggingJoint, deltaX, deltaY } = data
  const jointsMap = Object.assign({}, glyph.tempData)
  switch (draggingJoint.name) {
    case 'end': {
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
  let { weight } = global_params
  const _weight = weight * 1.0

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
        x: start_ref.x - _weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x - _weight / 2,
        y: end_ref.y,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x + _weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x + _weight / 2,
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

const getComponents = (skeleton) => {
  let {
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

  // 根据骨架计算轮廓关键点
  let { start, end } = skeleton
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  const _weight = weight * 1.0

  // out指左侧（外侧）轮廓线
  // in指右侧（内侧）轮廓线
  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start: start, shu_end: end }, _weight, {
    unticlockwise: true,
  })

  const radius = 15
  const startRightAngle = FP.degreeToRadius(-(10 + 5 * start_style_value))
  const startLeftAngle = FP.degreeToRadius(15 + 5 * start_style_value)
  const stratTopAngle = FP.degreeToRadius(-20)
  const start_length = Math.min(50, FP.distance(start, end) * 0.3)
  const endRightAngle = FP.degreeToRadius(10 + 5 * end_style_value)
  const endLeftAngle = FP.degreeToRadius(-(15 + 5 * end_style_value))
  const endBottomAngle = FP.degreeToRadius(-20)
  const end_length = Math.min(60, FP.distance(start, end) * 0.3)
  const d = 6 + 3 * weights_variation_power
  const l = FP.distance(start, end)
  const control_length = Math.min(l * 0.5 - start_length, l * 0.5 - end_length, 45)

  const p0 = FP.getPointOnLine(in_shu_start, in_shu_end, start_length)
  const p3 = FP.getPointOnLine(out_shu_start, out_shu_end, start_length)
  const p0_p1_vector = FP.turnAngleFromEnd(in_shu_end, p0, startRightAngle, 100)
  const p3_p2_vector = FP.turnAngleFromEnd(out_shu_end, p3, startLeftAngle, 100)
  const p1_p2_vector = FP.turnAngleFromStart(start, in_shu_start, stratTopAngle, 100)
  const { corner: p1 } = FP.getIntersection(
    { type: 'line', start: p0, end: p0_p1_vector },
    { type: 'line', start: start, end: p1_p2_vector }
  )
  const { corner: p2 } = FP.getIntersection(
    { type: 'line', start: p3, end: p3_p2_vector },
    { type: 'line', start: start, end: p1_p2_vector }
  )

  const p14 = FP.turnLeft(in_shu_end, FP.getPointOnLine(in_shu_end, in_shu_start, l * 0.5 - control_length), d)
  const p15 = FP.turnLeft(in_shu_end, FP.getPointOnLine(in_shu_end, in_shu_start, l * 0.5), d)
  const p16 = FP.turnLeft(in_shu_end, FP.getPointOnLine(in_shu_end, in_shu_start, l * 0.5 + control_length), d)
  const p7 = FP.turnRight(out_shu_end, FP.getPointOnLine(out_shu_end, out_shu_start, l * 0.5 - control_length), d)
  const p6 = FP.turnRight(out_shu_end, FP.getPointOnLine(out_shu_end, out_shu_start, l * 0.5), d)
  const p5 = FP.turnRight(out_shu_end, FP.getPointOnLine(out_shu_end, out_shu_start, l * 0.5 + control_length), d)

  const p12 = FP.getPointOnLine(in_shu_end, in_shu_start, end_length)
  const p9 = FP.getPointOnLine(out_shu_end, out_shu_start, end_length)
  const p11_p10_vector = FP.turnAngleFromStart(end, in_shu_end, endBottomAngle, 100)
  const p12_p11_vector = FP.turnAngleFromEnd(in_shu_start, p12, endRightAngle, 100)
  const p9_p10_vector = FP.turnAngleFromEnd(out_shu_start, p9, endLeftAngle, 100)
  const { corner: p11 } = FP.getIntersection(
    { type: 'line', start: p12, end: p12_p11_vector },
    { type: 'line', start: end, end: p11_p10_vector },
  )
  const { corner: p10 } = FP.getIntersection(
    { type: 'line', start: p9, end: p9_p10_vector },
    { type: 'line', start: end, end: p11_p10_vector },
  )

  const p17 = FP.getPointOnLine(p0, p16, FP.distance(p0, p16) * 0.5)
  const p4 = FP.getPointOnLine(p3, p5, FP.distance(p3, p5) * 0.5)
  const p13 = FP.getPointOnLine(p12, p14, FP.distance(p12, p14) * 0.5)
  const p8 = FP.getPointOnLine(p9, p7, FP.distance(p9, p7) * 0.5)

  const p1_radius_before = FP.getPointOnLine(p1, p0, radius)
  const p1_radius_after = FP.getPointOnLine(p1, p2, radius)
  const p2_radius_before = FP.getPointOnLine(p2, p1, radius)
  const p2_radius_after = FP.getPointOnLine(p2, p3, radius)
  const p11_radius_before = FP.getPointOnLine(p11, p10, radius)
  const p11_radius_after = FP.getPointOnLine(p11, p12, radius)
  const p10_radius_before = FP.getPointOnLine(p10, p9, radius)
  const p10_radius_after = FP.getPointOnLine(p10, p11, radius)

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  const _knorm = (x, y) => { const l = Math.sqrt(x * x + y * y) || 1; return { x: x / l, y: y / l } }

  // 起笔右切角(4)：右上尖角 p1 沿顿笔斜边(p2→p1 向右下)作长 d 得 D，D 相对竖切线向左下30°交 in(右侧)于 E
  const shu_t = _knorm(end.x - start.x, end.y - start.y)
  const shu_n = { x: -shu_t.y, y: shu_t.x }
  const drawStartCut = () => {
    const v = Math.max(0, start_style_value)
    if (start_style_type === 4) {
      const edgeDir = _knorm(p1.x - p2.x, p1.y - p2.y)
      const d_len = _weight + v * _weight * 0.6
      const D = { x: p1.x + edgeDir.x * d_len, y: p1.y + edgeDir.y * d_len }
      const downDir = { x: shu_n.x * Math.cos(FP.degreeToRadius(30)) + shu_t.x * Math.sin(FP.degreeToRadius(30)), y: shu_n.y * Math.cos(FP.degreeToRadius(30)) + shu_t.y * Math.sin(FP.degreeToRadius(30)) }
      const E = FP.getIntersection(
        { type: 'line', start: D, end: { x: D.x + downDir.x * 300, y: D.y + downDir.y * 300 } },
        { type: 'curve', points: [in_shu_start, p0, p17, p15, p12, in_shu_end] },
      ).corner
      pen.lineTo(E.x, E.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(p1_radius_after.x, p1_radius_after.y)
    }
  }

  // 收笔左切角(4)：右下尖角 p11 沿左边缘(向左下)作长 d 得 D，D 向右下30°交 out(左侧)于 E
  const drawEndCut = () => {
    const v = Math.max(0, end_style_value)
    if (end_style_type === 4) {
      // 左下尖角 p10 沿左边缘(向左下)作长 d 得 D（向左凸出）
      const edgeDir = _knorm(p10.x - p11.x, p10.y - p11.y)
      const edgeLen = FP.distance(p10, p11)
      const d_len = edgeLen + v * _weight * 0.6
      const deltaX = d_len * 0.342
      const D = { x: p10.x - deltaX, y: p10.y + edgeDir.y * (deltaX / Math.abs(edgeDir.x)) }
      const downDir = { x: -Math.cos(FP.degreeToRadius(30)), y: Math.sin(FP.degreeToRadius(30)) }
      const E = FP.getIntersection(
        { type: 'line', start: D, end: { x: D.x + downDir.x * 300, y: D.y + downDir.y * 300 } },
        { type: 'line', start: out_shu_start, end: out_shu_end },
      ).corner
      const DE_len = FP.distance(D, E)
      // E → D 平滑拐角（控制点 = E 向下 DE*0.5），D → p10_radius_after 直线
      pen.quadraticBezierTo(E.x, E.y + DE_len * 0.5, D.x, D.y)
      pen.lineTo(p10_radius_after.x, p10_radius_after.y)
    }
  }

  // 按逆时针方向绘制轮廓
  if (start_style_type === 4) {
    pen.moveTo(p1_radius_after.x, p1_radius_after.y)
    pen.lineTo(p2_radius_before.x, p2_radius_before.y)
    pen.quadraticBezierTo(p2.x, p2.y, p2_radius_after.x, p2_radius_after.y)
    pen.quadraticBezierTo(p3.x, p3.y, p4.x, p4.y)
  } else {
    pen.moveTo(p1_radius_before.x, p1_radius_before.y)
    pen.quadraticBezierTo(p1.x, p1.y, p1_radius_after.x, p1_radius_after.y)
    pen.lineTo(p2_radius_before.x, p2_radius_before.y)
    pen.quadraticBezierTo(p2.x, p2.y, p2_radius_after.x, p2_radius_after.y)
    pen.quadraticBezierTo(p3.x, p3.y, p4.x, p4.y)
  }
  pen.quadraticBezierTo(p5.x, p5.y, p6.x, p6.y)
  pen.quadraticBezierTo(p7.x, p7.y, p8.x, p8.y)
  if (end_style_type === 4) {
    pen.lineTo(p10.x, p10.y)
    drawEndCut()
    pen.quadraticBezierTo(p11.x, p11.y, p12.x, p12.y)
  } else {
    pen.quadraticBezierTo(p9.x, p9.y, p10_radius_before.x, p10_radius_before.y)
    pen.quadraticBezierTo(p10.x, p10.y, p10_radius_after.x, p10_radius_after.y)
    pen.lineTo(p11_radius_before.x, p11_radius_before.y)
    pen.quadraticBezierTo(p11.x, p11.y, p11_radius_after.x, p11_radius_after.y)
    pen.quadraticBezierTo(p12.x, p12.y, p13.x, p13.y)
  }
  pen.quadraticBezierTo(p14.x, p14.y, p15.x, p15.y)
  pen.quadraticBezierTo(p16.x, p16.y, p17.x, p17.y)
  if (start_style_type === 4) {
    drawStartCut()
  } else {
    pen.quadraticBezierTo(p0.x, p0.y, p1_radius_before.x, p1_radius_before.y)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)