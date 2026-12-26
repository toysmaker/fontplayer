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
      jointsMap['heng1_end'] = { x: glyph.tempData['heng1_end'].x + deltaX, y: glyph.tempData['heng1_end'].y + deltaY }
      jointsMap['zhe1_start'] = { x: glyph.tempData['zhe1_start'].x + deltaX, y: glyph.tempData['zhe1_start'].y + deltaY }
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['heng2_start'] = { x: glyph.tempData['heng2_start'].x + deltaX, y: glyph.tempData['heng2_start'].y + deltaY }
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'zhe1_start': {
      const zhe1_vertical_span_range = glyph.getParamRange('折1-竖直延伸')
      deltaY = range(deltaY, zhe1_vertical_span_range)
      jointsMap['heng1_end'] = { x: glyph.tempData['heng1_end'].x + deltaX, y: glyph.tempData['heng1_end'].y + deltaY }
      jointsMap['zhe1_start'] = { x: glyph.tempData['zhe1_start'].x + deltaX, y: glyph.tempData['zhe1_start'].y + deltaY }
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['heng2_start'] = { x: glyph.tempData['heng2_start'].x + deltaX, y: glyph.tempData['heng2_start'].y + deltaY }
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'zhe1_end': {
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['heng2_start'] = { x: glyph.tempData['heng2_start'].x + deltaX, y: glyph.tempData['heng2_start'].y + deltaY }
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'heng2_start': {
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['heng2_start'] = { x: glyph.tempData['heng2_start'].x + deltaX, y: glyph.tempData['heng2_start'].y + deltaY }
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'heng2_end': {
      const heng2_vertical_span_range = glyph.getParamRange('横2-竖直延伸')
      deltaY = range(deltaY, heng2_vertical_span_range)
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'zhe2_start': {
      const zhe2_vertical_span_range = glyph.getParamRange('折2-竖直延伸')
      deltaY = range(deltaY, zhe2_vertical_span_range)
      jointsMap['heng2_end'] = { x: glyph.tempData['heng2_end'].x + deltaX, y: glyph.tempData['heng2_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
    case 'zhe2_end': {
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      break
    }
  }
  return jointsMap
}

glyph.onSkeletonDragStart = (data) => {
  const { draggingJoint } = data
  glyph.tempData = {}
  glyph.getJoints().map((joint) => {
    glyph.tempData[joint.name] = { name: joint.name, x: joint.x, y: joint.y }
  })
}

glyph.onSkeletonDrag = (data) => {
  if (!glyph.tempData) return
  glyph.clear()
  const jointsMap = getJointsMap(data)
  const _params = computeParamsByJoints(jointsMap)
  updateGlyphByParams(_params, global_params)
}

glyph.onSkeletonDragEnd = (data) => {
  if (!glyph.tempData) return
  glyph.clear()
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
  const { weight } = global_params

  const _weight = weight * 1.0

  // 横1
  let heng1_start, heng1_end
  const heng1_start_ref = new FP.Joint(
    'heng1_start_ref',
    { x: x0, y: y0 + heng1_verticalSpan / 2 },
  )
  const heng1_end_ref = new FP.Joint(
    'heng1_end_ref',
    { x: heng1_start_ref.x + heng1_horizontalSpan, y: heng1_start_ref.y - heng1_verticalSpan },
  )
  if (skeletonRefPos === 1) {
    heng1_start = new FP.Joint('heng1_start', { x: heng1_start_ref.x, y: heng1_start_ref.y + _weight / 2 })
    heng1_end = new FP.Joint('heng1_end', { x: heng1_end_ref.x, y: heng1_end_ref.y + _weight / 2 })
  } else if (skeletonRefPos === 2) {
    heng1_start = new FP.Joint('heng1_start', { x: heng1_start_ref.x, y: heng1_start_ref.y - _weight / 2 })
    heng1_end = new FP.Joint('heng1_end', { x: heng1_end_ref.x, y: heng1_end_ref.y - _weight / 2 })
  } else {
    heng1_start = new FP.Joint('heng1_start', { x: heng1_start_ref.x, y: heng1_start_ref.y })
    heng1_end = new FP.Joint('heng1_end', { x: heng1_end_ref.x, y: heng1_end_ref.y })
  }
  glyph.addJoint(heng1_start_ref)
  glyph.addJoint(heng1_end_ref)
  glyph.addRefLine(refline(heng1_start_ref, heng1_end_ref, 'ref'))

  // 折1
  const zhe1_start = new FP.Joint('zhe1_start', { x: heng1_end.x, y: heng1_end.y })
  const zhe1_end = new FP.Joint('zhe1_end', { x: zhe1_start.x - zhe1_horizontalSpan, y: zhe1_start.y + zhe1_verticalSpan })

  // 横2
  const heng2_start = new FP.Joint('heng2_start', { x: zhe1_start.x - zhe1_horizontalSpan, y: zhe1_start.y + zhe1_verticalSpan })
  const heng2_end = new FP.Joint('heng2_end', { x: heng2_start.x + heng2_horizontalSpan, y: heng2_start.y - heng2_verticalSpan })

  // 折2
  const zhe2_start = new FP.Joint('zhe2_start', { x: heng2_end.x, y: heng2_end.y })
  const zhe2_end = new FP.Joint('zhe2_end', { x: zhe2_start.x - zhe2_horizontalSpan, y: zhe2_start.y + zhe2_verticalSpan })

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
    heng1_start,
    heng1_end,
    zhe1_start,
    zhe1_end,
    heng2_start,
    heng2_end,
    zhe2_start,
    zhe2_end,
  } = skeleton

  const skelStart = FP.clonePoint(heng1_start)
  const skelEnd = FP.clonePoint(zhe2_end)
  heng1_start = FP.clonePoint(heng1_start)
  zhe2_end = FP.clonePoint(zhe2_end)
  heng1_start = FP.goStraight(heng1_end, heng1_start, global_params.originalWeight * 0.5)
  zhe2_end = FP.goStraight(zhe2_start, zhe2_end, global_params.originalWeight * 0.5)

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_heng1_start, out_heng1_end, in_heng1_start, in_heng1_end } = FP.getLineContours('heng1', { heng1_start, heng1_end }, weight)
  const { out_zhe1_start, out_zhe1_end, in_zhe1_start, in_zhe1_end } = FP.getLineContours('zhe1', { zhe1_start, zhe1_end }, weight)
  const { out_heng2_start, out_heng2_end, in_heng2_start, in_heng2_end } = FP.getLineContours('heng2', { heng2_start, heng2_end }, weight)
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
  const in_radius_start_heng1_zhe1 = getRadiusPoint({
    start: in_corner_heng1_zhe1,
    end: in_heng1_start,
    radius: in_radius_heng1_zhe1,
  })
  const in_radius_end_heng1_zhe1 = getRadiusPoint({
    start: in_corner_heng1_zhe1,
    end: in_zhe1_end,
    radius: in_radius_heng1_zhe1,
  })
  const out_radius_start_heng1_zhe1 = getRadiusPoint({
    start: out_corner_heng1_zhe1,
    end: out_heng1_start,
    radius: out_radius_heng1_zhe1,
  })
  const out_radius_end_heng1_zhe1 = getRadiusPoint({
    start: out_corner_heng1_zhe1,
    end: out_zhe1_end,
    radius: out_radius_heng1_zhe1,
  })

  // 计算横2折2拐角处内外圆角相关的点与数据
  let in_radius_heng2_zhe2 = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_heng2_zhe2 = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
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
  const in_radius_start_heng2_zhe2 = getRadiusPoint({
    start: in_corner_heng2_zhe2,
    end: in_heng2_start,
    radius: in_radius_heng2_zhe2,
  })
  const in_radius_end_heng2_zhe2 = getRadiusPoint({
    start: in_corner_heng2_zhe2,
    end: in_zhe2_end,
    radius: in_radius_heng2_zhe2,
  })
  const out_radius_start_heng2_zhe2 = getRadiusPoint({
    start: out_corner_heng2_zhe2,
    end: out_heng2_start,
    radius: out_radius_heng2_zhe2,
  })
  const out_radius_end_heng2_zhe2 = getRadiusPoint({
    start: out_corner_heng2_zhe2,
    end: out_zhe2_end,
    radius: out_radius_heng2_zhe2,
  })

  let turn_data_heng1_zhe1 = {}
  let turn_data_heng2_zhe2
  if (turn_style_type === 1) {
    // 计算转角风格1（凸起，圆滑连接）所需要的数据
    {
      const turn_length = 20 * turn_style_value
      const { inner_angle, mid_angle } = FP.getTurnAngles(out_heng1_start, out_corner_heng1_zhe1, out_zhe1_end)
      const inner_corner_length = weight
      const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
      const turn_control_1 = getRadiusPoint({ start: out_corner_heng1_zhe1, end: out_heng1_start, radius: corner_radius })
      const turn_start_1 = getRadiusPoint({ start: turn_control_1, end: out_heng1_start, radius: corner_radius })
      const turn_end_1 = { x: turn_control_1.x + turn_length * Math.cos(mid_angle), y: turn_control_1.y - turn_length * Math.sin(mid_angle) }
      const turn_control_2 = getRadiusPoint({ start: out_corner_heng1_zhe1, end: out_zhe1_end, radius: corner_radius })
      const turn_start_2 = getRadiusPoint({ start: turn_control_2, end: out_zhe1_end, radius: corner_radius })
      const turn_end_2 = { x: turn_control_2.x + turn_length * Math.cos(mid_angle), y: turn_control_2.y - turn_length * Math.sin(mid_angle) }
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
      const { inner_angle, mid_angle } = FP.getTurnAngles(out_heng2_start, out_corner_heng2_zhe2, out_zhe2_end)
      const inner_corner_length = weight
      const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
      const turn_control_1 = getRadiusPoint({ start: out_corner_heng2_zhe2, end: out_heng2_start, radius: corner_radius })
      const turn_start_1 = getRadiusPoint({ start: turn_control_1, end: out_heng2_start, radius: corner_radius })
      const turn_end_1 = { x: turn_control_1.x + turn_length * Math.cos(mid_angle), y: turn_control_1.y - turn_length * Math.sin(mid_angle) }
      const turn_control_2 = getRadiusPoint({ start: out_corner_heng2_zhe2, end: out_zhe2_end, radius: corner_radius })
      const turn_start_2 = getRadiusPoint({ start: turn_control_2, end: out_zhe2_end, radius: corner_radius })
      const turn_end_2 = { x: turn_control_2.x + turn_length * Math.cos(mid_angle), y: turn_control_2.y - turn_length * Math.sin(mid_angle) }
      turn_data_heng2_zhe2 = {
        turn_start_1,
        turn_control_1,
        turn_end_1,
        turn_start_2,
        turn_control_2,
        turn_end_2,
      }
    }
  }

  // 创建钢笔组件
  const pen = new FP.PenComponent()
  pen.beginPath()

  const w = weight
  const sv = start_style_value
  const ev = end_style_value
  const norm = (x, y) => { const l = Math.sqrt(x * x + y * y) || 1; return { x: x / l, y: y / l } }
  // 折2收笔变量：切线（指向收笔端）与 out 法向（in→out）
  const zhe2_t = norm(zhe2_end.x - zhe2_start.x, zhe2_end.y - zhe2_start.y)
  const zhe2_n = norm(out_zhe2_end.x - in_zhe2_end.x, out_zhe2_end.y - in_zhe2_end.y)
  // 横1起笔变量：切线（指向横1终点）与 out 法向（in→out，out=上、in=下）
  const heng_t = norm(heng1_end.x - skelStart.x, heng1_end.y - skelStart.y)
  const heng_n = norm(out_heng1_start.x - in_heng1_start.x, out_heng1_start.y - in_heng1_start.y)
  // 把「沿 +x 偏移 dx」「沿 +y(向下) 偏移 dy」映射为沿切线/法向的向量偏移（横起笔）
  const hoff = (base, dx, dy) => ({
    x: base.x + heng_t.x * dx - heng_n.x * dy,
    y: base.y + heng_t.y * dx - heng_n.y * dy,
  })
  // 把「方向 (dx, dy)」（dx 向右、dy 向下）旋转到切线/法向坐标系
  const hdir = (dx, dy) => norm(heng_t.x * dx - heng_n.x * dy, heng_t.y * dx - heng_n.y * dy)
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
  const isBendStart = start_style_type === 3
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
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

  // 切角方形起笔：起笔是横（heng1），照横.js 起笔几何，中心 = skelStart
  let qj = null
  if (isQjStart) {
    const side = w
    const vv = Math.max(0, sv)
    const topSlant = -22 * vv, bottomSlant = 13 * vv
    const topDX = -40 * vv, topDY = 0, bottomDX = 0, bottomDY = 15 * vv
    const topCurve = -0.36 * vv, leftCurve = 0.43 * vv, bottomCurve = -0.35 * vv
    const tr = hoff(skelStart, side / 2, -side / 2)
    const br = hoff(skelStart, side / 2, side / 2)
    const tl = hoff(skelStart, -side / 2 + topDX, -side / 2 + side * Math.tan(qjRad(topSlant)) + topDY)
    const bl = hoff(skelStart, -side / 2 + bottomDX, side / 2 + side * Math.tan(qjRad(bottomSlant)) + bottomDY)
    const center = { x: (tl.x + tr.x + br.x + bl.x) / 4, y: (tl.y + tr.y + br.y + bl.y) / 4 }
    const topBend = qjBend(tl, tr, topCurve, center, side)
    const bottomBend = qjBend(br, bl, bottomCurve, center, side)
    const leftBend = qjBend(bl, tl, leftCurve, center, side)
    qj = { tl, bl, tr, br, topBend, leftBend, bottomBend }
  }

  // 切角方形收笔：收笔是竖（zhe2 折的下端），照竖.js 收笔几何，沿折2切线/法向旋转
  let qjEnd = null
  if (isQjEnd) {
    const side2 = w
    const ee = Math.max(0, ev)
    const topSlant2 = -22 * ee, bottomSlant2 = 13 * ee
    const topDX2 = 40 * ee, topDY2 = 0, bottomDX2 = 0, bottomDY2 = 15 * ee
    const topCurve2 = -0.36 * ee, rightCurve2 = 0.43 * ee, bottomCurve2 = -0.35 * ee
    const p2 = (dx, dy) => ({ x: skelEnd.x + zhe2_n.x * dx + zhe2_t.x * dy, y: skelEnd.y + zhe2_n.y * dx + zhe2_t.y * dy })
    const tl2 = p2(side2 / 2, -side2 / 2)
    const bl2 = p2(-side2 / 2, -side2 / 2)
    const tr2 = p2(side2 / 2 - side2 * Math.tan(qjRad(topSlant2)) - topDY2, side2 / 2 + bottomDX2)
    const br2 = p2(-side2 / 2 - side2 * Math.tan(qjRad(bottomSlant2)) - bottomDY2, side2 / 2 + topDX2)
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
  // 起笔是横（heng1）：照横.js 圆形起笔角度，圆心=骨架起点，整体旋转到横切线方向
  // 收笔是竖（zhe2 折的下端）：照竖.js 圆形收笔角度，圆心=骨架终点，整体旋转到折切线方向
  const hengAngle = Math.atan2(heng_t.y, heng_t.x) * 180 / Math.PI
  const hengRot = -hengAngle
  if (isCircleStart) {
    pushCircle(skelStart.x, skelStart.y, Math.max(30, 130 - 100 * Math.min(2, Math.max(0, sv))) + hengRot, 330 - 100 * Math.max(0, Math.min(2, Math.max(0, sv)) - 1) + hengRot)
  }
  if (isCircleEnd) {
    const zheAngle = Math.atan2(zhe2_t.y, zhe2_t.x) * 180 / Math.PI
    const rot = -zheAngle
    pushCircle(skelEnd.x, skelEnd.y, (210 + 100 * Math.max(0, Math.min(2, Math.max(0, ev)) - 1)) + rot, (50 + 100 * Math.min(Math.min(2, Math.max(0, ev)), 1)) + rot)
  }

  const finalizePen = (p) => {
    const all = [p, ...qjPens, ...circlePens]
    if (all.length === 1) return [p]
    const smooth = FP.roundJunctionCorners(all, 15)
    return smooth ? [smooth] : all
  }

  // 折2收笔轮廓端点（in/out）
  const in_pt = { x: in_zhe2_end.x, y: in_zhe2_end.y }
  const out_pt = { x: out_zhe2_end.x, y: out_zhe2_end.y }

  // 横1起笔切角（复用横.js：下切角/下圆角/棱形，沿切线/法向）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(in_heng1_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng1_start, cutW + arcW * 0.5, overshoot * 0.2), ...hp(in_heng1_start, cutW + arcW, 0))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(out_heng1_start, 0, w * 0.7), ...hp(in_heng1_start, cutW * 0.6, overshoot), ...hp(in_heng1_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng1_start, cutW + back * 0.5, overshoot), ...hp(in_heng1_start, cutW + back, 0))
    } else if (t === 6) {
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = hoff(out_heng1_start, 0, -topSlant)
      const F = hoff(in_heng1_start, leftDx, bottomSlant)
      const topDir = hdir(w * 2.0, topSlant)
      const leftDir = hdir(leftDx, w + 2 * topSlant)
      const bottomDir = hdir(w * 2.0 - leftDx, -bottomSlant)
      const A = { x: C.x + leftDir.x * d, y: C.y + leftDir.y * d }
      const B = { x: C.x + topDir.x * d, y: C.y + topDir.y * d }
      const D = { x: F.x - leftDir.x * d, y: F.y - leftDir.y * d }
      const E = { x: F.x + bottomDir.x * d, y: F.y + bottomDir.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(...hp(in_heng1_start, w * 2.0, 0))
    }
  }

  // 折2收笔切角（沿折2切线/法向，棱形尖朝 in）
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(out_pt.x + zhe2_n.x * overshoot - zhe2_t.x * cutW, out_pt.y + zhe2_n.y * overshoot - zhe2_t.y * cutW)
      pen.quadraticBezierTo(out_pt.x + zhe2_n.x * (overshoot * 0.2) - zhe2_t.x * (cutW + arcW * 0.5), out_pt.y + zhe2_n.y * (overshoot * 0.2) - zhe2_t.y * (cutW + arcW * 0.5), out_pt.x - zhe2_t.x * (cutW + arcW), out_pt.y - zhe2_t.y * (cutW + arcW))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(in_pt.x + zhe2_n.x * (w * 0.7), in_pt.y + zhe2_n.y * (w * 0.7), out_pt.x + zhe2_n.x * overshoot - zhe2_t.x * (cutW * 0.6), out_pt.y + zhe2_n.y * overshoot - zhe2_t.y * (cutW * 0.6), out_pt.x + zhe2_n.x * overshoot - zhe2_t.x * cutW, out_pt.y + zhe2_n.y * overshoot - zhe2_t.y * cutW)
      pen.quadraticBezierTo(out_pt.x + zhe2_n.x * overshoot - zhe2_t.x * (cutW + back * 0.5), out_pt.y + zhe2_n.y * overshoot - zhe2_t.y * (cutW + back * 0.5), out_pt.x - zhe2_t.x * (cutW + back), out_pt.y - zhe2_t.y * (cutW + back))
    } else if (t === 6) {
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: in_pt.x - zhe2_n.x * sideSlant, y: in_pt.y - zhe2_n.y * sideSlant }
      const F = { x: out_pt.x + zhe2_n.x * sideSlant - zhe2_t.x * offsetD, y: out_pt.y + zhe2_n.y * sideSlant - zhe2_t.y * offsetD }
      const dirC2Body = norm(zhe2_n.x * sideSlant - zhe2_t.x * (w * 2.0), zhe2_n.y * sideSlant - zhe2_t.y * (w * 2.0))
      const dirC2F = norm(zhe2_n.x * (w + 2 * sideSlant) - zhe2_t.x * offsetD, zhe2_n.y * (w + 2 * sideSlant) - zhe2_t.y * offsetD)
      const dirF2Body = norm(-zhe2_n.x * sideSlant - zhe2_t.x * (w * 2.0 - offsetD), -zhe2_n.y * sideSlant - zhe2_t.y * (w * 2.0 - offsetD))
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(out_pt.x - zhe2_t.x * (w * 2.0), out_pt.y - zhe2_t.y * (w * 2.0))
    }
  }

  // 起笔下点（横1下边左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return hoff(in_heng1_start, w * 1.7, 0)
    if (start_style_type === 5) return hoff(in_heng1_start, w * 1.8, 0)
    if (start_style_type === 6) return hoff(in_heng1_start, w * 2.0, 0)
    if (isDecorStart) return hoff(in_heng1_start, start_style.decorator_len, 0)
    return { x: in_heng1_start.x, y: in_heng1_start.y }
  }
  // 起笔上点（横1上边左端），棱形切角起时为主体连接点
  const startTopPoint = () => {
    if (start_style_type === 6) return hoff(out_heng1_start, w * 2.0, 0)
    return { x: out_heng1_start.x, y: out_heng1_start.y }
  }
  // 收笔右点（折2 out 轮廓下端），棱形切角收时为主体连接点
  const endRightPoint = () => {
    if (end_style_type === 6) return { x: out_pt.x - zhe2_t.x * w * 2.0, y: out_pt.y - zhe2_t.y * w * 2.0 }
    return { x: out_pt.x, y: out_pt.y }
  }

  // 绘制内侧轮廓（横1 in 边 → 转角 → 折1 → 转角 → 横2 → 转角 → 折2 in 边）
  const drawInnerToEnd = () => {
    pen.lineTo(in_radius_start_heng1_zhe1.x, in_radius_start_heng1_zhe1.y)
    pen.quadraticBezierTo(in_corner_heng1_zhe1.x, in_corner_heng1_zhe1.y, in_radius_end_heng1_zhe1.x, in_radius_end_heng1_zhe1.y)
    pen.lineTo(in_corner_zhe1_heng2.x, in_corner_zhe1_heng2.y)
    pen.lineTo(in_radius_start_heng2_zhe2.x, in_radius_start_heng2_zhe2.y)
    pen.quadraticBezierTo(in_corner_heng2_zhe2.x, in_corner_heng2_zhe2.y, in_radius_end_heng2_zhe2.x, in_radius_end_heng2_zhe2.y)
    if (end_style_type === 6) {
      pen.lineTo(in_zhe2_end.x - zhe2_t.x * (w * 2.0), in_zhe2_end.y - zhe2_t.y * (w * 2.0))
    } else {
      pen.lineTo(in_zhe2_end.x, in_zhe2_end.y)
    }
  }

  // 绘制外侧轮廓（折2 out 边 → 转角 → 横2 → 转角 → 折1 → 转角 → 横1 out 边）
  const drawOuterToStart = () => {
    if (bending_degree > 1 && turn_style_type === 0) {
      pen.lineTo(out_radius_end_heng2_zhe2.x, out_radius_end_heng2_zhe2.y)
      pen.quadraticBezierTo(out_corner_heng2_zhe2.x, out_corner_heng2_zhe2.y, out_radius_start_heng2_zhe2.x, out_radius_start_heng2_zhe2.y)
      pen.lineTo(out_corner_zhe1_heng2.x, out_corner_zhe1_heng2.y)
      pen.lineTo(out_radius_end_heng1_zhe1.x, out_radius_end_heng1_zhe1.y)
      pen.quadraticBezierTo(out_corner_heng1_zhe1.x, out_corner_heng1_zhe1.y, out_radius_start_heng1_zhe1.x, out_radius_start_heng1_zhe1.y)
    } else if (turn_style_type === 0) {
      pen.lineTo(out_corner_heng2_zhe2_down.x, out_corner_heng2_zhe2_down.y)
      pen.lineTo(out_corner_heng2_zhe2_up.x, out_corner_heng2_zhe2_up.y)
      pen.lineTo(out_corner_zhe1_heng2.x, out_corner_zhe1_heng2.y)
      pen.lineTo(out_corner_heng1_zhe1_down.x, out_corner_heng1_zhe1_down.y)
      pen.lineTo(out_corner_heng1_zhe1_up.x, out_corner_heng1_zhe1_up.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data_heng2_zhe2.turn_start_2.x, turn_data_heng2_zhe2.turn_start_2.y)
      pen.quadraticBezierTo(turn_data_heng2_zhe2.turn_control_2.x, turn_data_heng2_zhe2.turn_control_2.y, turn_data_heng2_zhe2.turn_end_2.x, turn_data_heng2_zhe2.turn_end_2.y)
      pen.lineTo(turn_data_heng2_zhe2.turn_end_1.x, turn_data_heng2_zhe2.turn_end_1.y)
      pen.quadraticBezierTo(turn_data_heng2_zhe2.turn_control_1.x, turn_data_heng2_zhe2.turn_control_1.y, turn_data_heng2_zhe2.turn_start_1.x, turn_data_heng2_zhe2.turn_start_1.y)
      pen.lineTo(out_corner_zhe1_heng2.x, out_corner_zhe1_heng2.y)
      pen.lineTo(turn_data_heng1_zhe1.turn_start_2.x, turn_data_heng1_zhe1.turn_start_2.y)
      pen.quadraticBezierTo(turn_data_heng1_zhe1.turn_control_2.x, turn_data_heng1_zhe1.turn_control_2.y, turn_data_heng1_zhe1.turn_end_2.x, turn_data_heng1_zhe1.turn_end_2.y)
      pen.lineTo(turn_data_heng1_zhe1.turn_end_1.x, turn_data_heng1_zhe1.turn_end_1.y)
      pen.quadraticBezierTo(turn_data_heng1_zhe1.turn_control_1.x, turn_data_heng1_zhe1.turn_control_1.y, turn_data_heng1_zhe1.turn_start_1.x, turn_data_heng1_zhe1.turn_start_1.y)
    }
  }

  // 起笔内侧装饰（横1 in 边，凸笔包裹）
  const drawStartDecorInner = () => {
    pen.moveTo(...hp(in_heng1_start, 0, start_style.decorator_side))
    pen.lineTo(...hp(in_heng1_start, start_style.decorator_len, start_style.decorator_side))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_heng1_start, start_style.decorator_len, 0), ...hp(in_heng1_start, start_style.decorator_len + start_style.decorator_radius, 0))
    else pen.lineTo(...hp(in_heng1_start, start_style.decorator_len, 0))
  }
  // 起笔外侧装饰（横1 out 边，凸笔包裹）
  const drawStartDecorOuter = () => {
    const topInX = start_style_type === 2 ? start_style.decorator_len + start_style.decorator_radius : start_style.decorator_len
    pen.lineTo(...hp(out_heng1_start, topInX, 0))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_heng1_start, start_style.decorator_len, 0), ...hp(out_heng1_start, start_style.decorator_len, -start_style.decorator_side))
    else pen.lineTo(...hp(out_heng1_start, start_style.decorator_len, -start_style.decorator_side))
    pen.lineTo(...hp(out_heng1_start, 0, -start_style.decorator_side))
    pen.lineTo(...hp(in_heng1_start, 0, start_style.decorator_side))
  }
  // 收笔装饰（折2下端，凸笔包裹，沿折2切线/法向）
  const drawEndDecor = () => {
    const eL = end_style.decorator_len
    const eS = end_style.decorator_side
    const eR = end_style_type === 2 ? end_style.decorator_radius : 0
    const inStartOffset = end_style_type === 2 ? eL + eR : eL
    const inStart = { x: in_pt.x - zhe2_t.x * inStartOffset, y: in_pt.y - zhe2_t.y * inStartOffset }
    const inTop = { x: in_pt.x - zhe2_n.x * eS - zhe2_t.x * eL, y: in_pt.y - zhe2_n.y * eS - zhe2_t.y * eL }
    const inBottom = { x: in_pt.x - zhe2_n.x * eS, y: in_pt.y - zhe2_n.y * eS }
    const outBottom = { x: out_pt.x + zhe2_n.x * eS, y: out_pt.y + zhe2_n.y * eS }
    const outTop = { x: out_pt.x + zhe2_n.x * eS - zhe2_t.x * eL, y: out_pt.y + zhe2_n.y * eS - zhe2_t.y * eL }
    const inCtl = { x: in_pt.x - zhe2_t.x * eL, y: in_pt.y - zhe2_t.y * eL }
    const outCtl = { x: out_pt.x - zhe2_t.x * eL, y: out_pt.y - zhe2_t.y * eL }
    const outEnd = { x: out_pt.x - zhe2_t.x * (eL + eR), y: out_pt.y - zhe2_t.y * (eL + eR) }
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
    const junc_s = hoff(skelStart, sExt, 0)
    const startPt = hoff(skelStart, -w * 0.5, sDy)
    const p0 = startPt
    const p1 = hoff(skelStart, -w * 0.5 + sDy * sP.dir, 0)
    const p2 = hoff(skelStart, sExt - w * 0.3, 0)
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
    return finalizePen(pen)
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
      pen.lineTo(...hp(in_heng1_start, 0, 0))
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
    else pen.lineTo(...hp(in_heng1_start, 0, 0))
  }

  pen.closePath()
  return finalizePen(pen)
}

updateGlyphByParams(params, global_params)
