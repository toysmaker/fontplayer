const ox = 500
const oy = 500
const x0 = 370
const y0 = 245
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
const params = {
  heng_horizontalSpan: glyph.getParam('横-水平延伸'),
  heng_verticalSpan: glyph.getParam('横-竖直延伸'),
  pie_horizontalSpan: glyph.getParam('撇-水平延伸'),
  pie_verticalSpan: glyph.getParam('撇-竖直延伸'),
  wangou_verticalSpan: glyph.getParam('弯钩-竖直延伸'),
  wangou_bendCursor: glyph.getParam('弯钩-弯曲游标'),
  wangou_bendDegree: glyph.getParam('弯钩-弯曲度') + 30 * global_params.bending_degree,
  skeletonRefPos: glyph.getParam('参考位置'),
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
      jointsMap['pie_start'] = {
        x: glyph.tempData['pie_start'].x + deltaX,
        y: glyph.tempData['pie_start'].y + deltaY,
      }
      jointsMap['pie_end'] = {
        x: glyph.tempData['pie_end'].x + deltaX,
        y: glyph.tempData['pie_end'].y + deltaY,
      }
      jointsMap['wangou_start'] = {
        x: glyph.tempData['wangou_start'].x + deltaX,
        y: glyph.tempData['wangou_start'].y + deltaY,
      }
      jointsMap['wangou_bend'] = {
        x: glyph.tempData['wangou_bend'].x + deltaX,
        y: glyph.tempData['wangou_bend'].y + deltaY,
      }
      jointsMap['wangou_end'] = {
        x: glyph.tempData['wangou_end'].x + deltaX,
        y: glyph.tempData['wangou_end'].y + deltaY,
      }
      break
    }
    case 'pie_start': {
      const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
      deltaY = range(deltaY, heng_verticalSpan_range)
      jointsMap['heng_end'] = {
        x: glyph.tempData['heng_end'].x + deltaX,
        y: glyph.tempData['heng_end'].y + deltaY,
      }
      jointsMap['pie_start'] = {
        x: glyph.tempData['pie_start'].x + deltaX,
        y: glyph.tempData['pie_start'].y + deltaY,
      }
      jointsMap['pie_end'] = {
        x: glyph.tempData['pie_end'].x + deltaX,
        y: glyph.tempData['pie_end'].y + deltaY,
      }
      jointsMap['wangou_start'] = {
        x: glyph.tempData['wangou_start'].x + deltaX,
        y: glyph.tempData['wangou_start'].y + deltaY,
      }
      jointsMap['wangou_bend'] = {
        x: glyph.tempData['wangou_bend'].x + deltaX,
        y: glyph.tempData['wangou_bend'].y + deltaY,
      }
      jointsMap['wangou_end'] = {
        x: glyph.tempData['wangou_end'].x + deltaX,
        y: glyph.tempData['wangou_end'].y + deltaY,
      }
      break
    }
    case 'pie_end': {
      jointsMap['pie_end'] = {
        x: glyph.tempData['pie_end'].x + deltaX,
        y: glyph.tempData['pie_end'].y + deltaY,
      }
      jointsMap['wangou_start'] = {
        x: glyph.tempData['wangou_start'].x + deltaX,
        y: glyph.tempData['wangou_start'].y + deltaY,
      }
      jointsMap['wangou_bend'] = {
        x: glyph.tempData['wangou_bend'].x + deltaX,
        y: glyph.tempData['wangou_bend'].y + deltaY,
      }
      jointsMap['wangou_end'] = {
        x: glyph.tempData['wangou_end'].x + deltaX,
        y: glyph.tempData['wangou_end'].y + deltaY,
      }
      break
    }
    case 'wangou_start': {
      jointsMap['pie_end'] = {
        x: glyph.tempData['pie_end'].x + deltaX,
        y: glyph.tempData['pie_end'].y + deltaY,
      }
      jointsMap['wangou_start'] = {
        x: glyph.tempData['wangou_start'].x + deltaX,
        y: glyph.tempData['wangou_start'].y + deltaY,
      }
      jointsMap['wangou_bend'] = {
        x: glyph.tempData['wangou_bend'].x + deltaX,
        y: glyph.tempData['wangou_bend'].y + deltaY,
      }
      jointsMap['wangou_end'] = {
        x: glyph.tempData['wangou_end'].x + deltaX,
        y: glyph.tempData['wangou_end'].y + deltaY,
      }
      break
    }
    case 'wangou_bend': {
      jointsMap['wangou_bend'] = {
        x: glyph.tempData['wangou_bend'].x + deltaX,
        y: glyph.tempData['wangou_bend'].y + deltaY,
      }
      break
    }
    case 'wangou_end': {
      jointsMap['wangou_end'] = {
        x: glyph.tempData['wangou_end'].x,
        y: glyph.tempData['wangou_end'].y + deltaY,
      }
      const newBend = getBend(jointsMap['wangou_start'], jointsMap['wangou_end'])
      jointsMap['wangou_bend'] = {
        x: newBend.x,
        y: newBend.y,
      }
      break
    }
  }
  return jointsMap
}

const getBend = (start, end) => {
  const bendCursor = glyph.getParam('弯钩-弯曲游标')
  const bendDegree = glyph.getParam('弯钩-弯曲度') + 30 * glyph.getParam('弯曲程度')
  const verticalSpan = end.y - start.y
  const wangou_cursor_x = start.x
  const wangou_cursor_y = start.y + bendCursor * verticalSpan

  const bend = {
    x: wangou_cursor_x + bendDegree,
    y: wangou_cursor_y,
  }

  return bend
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
  glyph.setParam('撇-水平延伸', _params.pie_horizontalSpan)
  glyph.setParam('撇-竖直延伸', _params.pie_verticalSpan)
  glyph.setParam('弯钩-竖直延伸', _params.wangou_verticalSpan)
  glyph.setParam('弯钩-弯曲游标', _params.wangou_bendCursor)
  glyph.setParam('弯钩-弯曲度', _params.wangou_bendDegree - 30 * global_params.bending_degree)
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
  const { heng_start, heng_end, pie_start, pie_end, wangou_start, wangou_bend, wangou_end } = jointsMap
  const heng_horizontalSpan_range = glyph.getParamRange('横-水平延伸')
  const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
  const pie_horizontal_span_range = glyph.getParamRange('撇-水平延伸')
  const pie_vertical_span_range = glyph.getParamRange('撇-竖直延伸')
  const wangou_vertical_span_range = glyph.getParamRange('弯钩-竖直延伸')
  const wangou_bend_cursor_range = glyph.getParamRange('弯钩-弯曲游标')
  const wangou_bend_degree_range = glyph.getParamRange('弯钩-弯曲度')
  const heng_horizontalSpan = range(heng_end.x - heng_start.x, heng_horizontalSpan_range)
  const heng_verticalSpan = range(heng_start.y - heng_end.y, heng_verticalSpan_range)
  const pie_horizontalSpan = range(pie_start.x - pie_end.x, pie_horizontal_span_range)
  const pie_verticalSpan = range(pie_end.y - pie_start.y, pie_vertical_span_range)
  const wangou_verticalSpan = range(wangou_end.y - wangou_start.y, wangou_vertical_span_range)
  const wangou_bendCursor = range((wangou_bend.y - wangou_start.y) / wangou_verticalSpan, wangou_bend_cursor_range)
  const wangou_bendDegree = range(wangou_bend.x - wangou_start.x, wangou_bend_degree_range)
  return {
    heng_horizontalSpan,
    heng_verticalSpan,
    pie_horizontalSpan,
    pie_verticalSpan,
    wangou_verticalSpan,
    wangou_bendCursor,
    wangou_bendDegree,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    heng_horizontalSpan,
    heng_verticalSpan,
    pie_horizontalSpan,
    pie_verticalSpan,
    wangou_verticalSpan,
    wangou_bendCursor,
    wangou_bendDegree,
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

  // 撇
  const pie_start = new FP.Joint(
    'pie_start',
    {
      x: heng_end.x,
      y: heng_end.y,
    },
  )
  const pie_end = new FP.Joint(
    'pie_end',
    {
      x: pie_start.x - pie_horizontalSpan,
      y: pie_start.y + pie_verticalSpan,
    },
  )

  // 弯钩
  const wangou_start = new FP.Joint(
    'wangou_start',
    {
      x: pie_start.x - pie_horizontalSpan,
      y: pie_start.y + pie_verticalSpan,
    },
  )
  const wangou_end = new FP.Joint(
    'wangou_end',
    {
      x: wangou_start.x,
      y: wangou_start.y + wangou_verticalSpan,
    },
  )

  const wangou_length = distance(wangou_start, wangou_end)
  const wangou_cursor_x = wangou_start.x
  const wangou_cursor_y = wangou_start.y + wangou_bendCursor * wangou_verticalSpan

  const wangou_bend = new FP.Joint(
    'wangou_bend',
    {
      x: wangou_cursor_x + wangou_bendDegree,
      y: wangou_cursor_y,
    },
  )

  glyph.addJoint(heng_start)
  glyph.addJoint(heng_end)
  glyph.addJoint(pie_start)
  glyph.addJoint(pie_end)
  glyph.addJoint(wangou_start)
  glyph.addJoint(wangou_bend)
  glyph.addJoint(wangou_end)

  const skeleton = {
    heng_start,
    heng_end,
    pie_start,
    pie_end,
    wangou_start,
    wangou_bend,
    wangou_end,
  }

  glyph.addRefLine(refline(heng_start, heng_end))
  glyph.addRefLine(refline(pie_start, pie_end))
  glyph.addRefLine(refline(wangou_start, wangou_bend))
  glyph.addRefLine(refline(wangou_bend, wangou_end))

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
    pie_start,
    pie_end,
    wangou_start,
    wangou_bend,
    wangou_end,
  } = skeleton

  const skelStart = FP.clonePoint(heng_start)
  heng_start = FP.clonePoint(heng_start)
  wangou_end = FP.clonePoint(wangou_end)
  heng_start = FP.goStraight(heng_end, heng_start, global_params.originalWeight * 0.5)
  wangou_end = FP.goStraight(wangou_bend, wangou_end, global_params.originalWeight * 0.5)

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start, heng_end }, weight)
  const { out_pie_start, out_pie_end, in_pie_start, in_pie_end } = FP.getLineContours('pie', { pie_start, pie_end }, weight)
  const { out_wangou_curves, out_wangou_points, in_wangou_curves, in_wangou_points } = FP.getCurveContours('wangou', { wangou_start, wangou_bend, wangou_end }, weight)
  const { corner: in_corner_heng_pie } = FP.getIntersection(
    { type: 'line', start: in_pie_start, end: in_pie_end },
    { type: 'line', start: in_heng_start, end: in_heng_end }
  )
  const { corner: out_corner_heng_pie } = FP.getIntersection(
    { type: 'line', start: out_pie_start, end: in_pie_end },
    { type: 'line', start: out_heng_start, end: out_heng_end }
  )
  const { corner: in_corner_pie_wangou } = FP.getIntersection(
    { type: 'line', start: in_pie_start, end: in_pie_end },
    { type: 'line', start: in_wangou_curves[0].start, end: in_wangou_curves[0].control1 }
  )
  const { corner: out_corner_pie_wangou, corner_index: out_corner_index_pie_wangou } = FP.getIntersection(
    { type: 'line', start: out_pie_start, end: out_pie_end },
    { type: 'curve', points: out_wangou_points }
  )
  const { curves: out_wangou_curves_final } = FP.fitCurvesByPoints(out_wangou_points.slice(out_corner_index_pie_wangou))
  const { corner: out_corner_heng_pie_down } = FP.getIntersection(
    { type: 'line', start: out_pie_start, end: in_pie_end },
    { type: 'line', start: in_heng_start, end: in_heng_end }
  )
  const out_corner_heng_pie_up = {
    x: out_corner_heng_pie_down.x,
    y: out_corner_heng_pie_down.y - weight,
  }

  let turn_data = {}
  if (turn_style_type === 1) {
    // 计算转角风格1（凸起，圆滑连接）所需要的数据
    const turn_length = 20 * turn_style_value
    const { inner_angle, mid_angle, angle1, angle2 } = FP.getTurnAngles(out_heng_start, out_corner_heng_pie, out_pie_end)
    const inner_corner_length = weight
    const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
    const turn_control_1 = {
      x: out_corner_heng_pie.x - corner_radius,
      y: out_corner_heng_pie.y,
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
      start: out_corner_heng_pie,
      end: out_corner_pie_wangou,
      radius: corner_radius,
    })
    const turn_start_2 = getRadiusPoint({
      start: turn_control_2,
      end: out_corner_pie_wangou,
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
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isBendStart = start_style_type === 3

  // 横起笔变量（横 out=上，in=下）
  const sx = out_heng_start.x
  const sy_top = out_heng_start.y
  const sy_bottom = in_heng_start.y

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

  // 起笔下点（横 in 边左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return { x: sx + w * 1.7, y: sy_bottom }
    if (start_style_type === 5) return { x: sx + w * 1.8, y: sy_bottom }
    if (start_style_type === 6) return { x: sx + w * 2.0, y: sy_bottom }
    if (isDecorStart) return { x: sx + start_style.decorator_len, y: sy_bottom }
    return { x: sx, y: sy_bottom }
  }
  // 起笔上点（横 out 边左端），棱形切角起时为主体连接点
  const startTopPoint = () => {
    if (start_style_type === 6) return { x: sx + w * 2.0, y: sy_top }
    return { x: sx, y: sy_top }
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

  // 中间轮廓（横 in 边 → 横撇 → 撇弯钩 → 弯钩 in 曲线）
  const drawInnerToEnd = () => {
    pen.lineTo(in_corner_heng_pie.x, in_corner_heng_pie.y)
    pen.lineTo(in_corner_pie_wangou.x, in_corner_pie_wangou.y)
    for (let i = 0; i < in_wangou_curves.length; i++) {
      const curve = in_wangou_curves[i]
      pen.bezierTo(curve.control1.x, curve.control1.y, curve.control2.x, curve.control2.y, curve.end.x, curve.end.y)
    }
  }
  // 中间轮廓（弯钩 out 曲线 → 撇弯钩 → 转角 → 横 out 边）
  const drawOuterToStart = () => {
    pen.lineTo(out_wangou_curves_final[out_wangou_curves_final.length - 1].end.x, out_wangou_curves_final[out_wangou_curves_final.length - 1].end.y)
    for (let i = out_wangou_curves_final.length - 1; i >= 0; i--) {
      const curve = out_wangou_curves_final[i]
      pen.bezierTo(curve.control2.x, curve.control2.y, curve.control1.x, curve.control1.y, curve.start.x, curve.start.y)
    }
    pen.lineTo(out_corner_pie_wangou.x, out_corner_pie_wangou.y)
    if (turn_style_type === 0) {
      pen.lineTo(out_corner_heng_pie_down.x, out_corner_heng_pie_down.y)
      pen.lineTo(out_corner_heng_pie_up.x, out_corner_heng_pie_up.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data.turn_start_2.x, turn_data.turn_start_2.y)
      pen.quadraticBezierTo(turn_data.turn_control_2.x, turn_data.turn_control_2.y, turn_data.turn_end_2.x, turn_data.turn_end_2.y)
      pen.lineTo(turn_data.turn_end_1.x, turn_data.turn_end_1.y)
      pen.quadraticBezierTo(turn_data.turn_control_1.x, turn_data.turn_control_1.y, turn_data.turn_start_1.x, turn_data.turn_start_1.y)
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
    const sb = startBottomPoint()
    const st = startTopPoint()
    pen.moveTo(sb.x, sb.y)
    drawInnerToEnd()
    drawOuterToStart()
    pen.lineTo(st.x, st.y)
    if (isCutStart) drawStartCut()
    else pen.lineTo(sx, sy_bottom)
  }

  pen.closePath()
  return [ pen ]
}

updateGlyphByParams(params, global_params)
