const ox = 500
const oy = 500
const x0 = 325
const y0 = 255
const params = {
  heng_horizontalSpan: glyph.getParam('横-水平延伸'),
  heng_verticalSpan: glyph.getParam('横-竖直延伸'),
  zhe1_horizontalSpan: glyph.getParam('折1-水平延伸'),
  zhe1_verticalSpan: glyph.getParam('折1-竖直延伸'),
  zhe2_horizontalSpan: glyph.getParam('折2-水平延伸'),
  zhe2_verticalSpan: glyph.getParam('折2-竖直延伸'),
  wan_horizontalSpan: glyph.getParam('弯-水平延伸'),
  wan_verticalSpan: glyph.getParam('弯-竖直延伸'),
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
      jointsMap['heng_end'] = { x: glyph.tempData['heng_end'].x + deltaX, y: glyph.tempData['heng_end'].y + deltaY }
      jointsMap['zhe1_start'] = { x: glyph.tempData['zhe1_start'].x + deltaX, y: glyph.tempData['zhe1_start'].y + deltaY }
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'zhe1_start': {
      const heng_verticalSpan_range = glyph.getParamRange('横-竖直延伸')
      deltaY = range(deltaY, heng_verticalSpan_range)
      jointsMap['heng_end'] = { x: glyph.tempData['heng_end'].x + deltaX, y: glyph.tempData['heng_end'].y + deltaY }
      jointsMap['zhe1_start'] = { x: glyph.tempData['zhe1_start'].x + deltaX, y: glyph.tempData['zhe1_start'].y + deltaY }
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'zhe1_end': {
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'zhe2_start': {
      jointsMap['zhe1_end'] = { x: glyph.tempData['zhe1_end'].x + deltaX, y: glyph.tempData['zhe1_end'].y + deltaY }
      jointsMap['zhe2_start'] = { x: glyph.tempData['zhe2_start'].x + deltaX, y: glyph.tempData['zhe2_start'].y + deltaY }
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'zhe2_end': {
      const zhe2_verticalSpan_range = glyph.getParamRange('折2-竖直延伸')
      deltaY = range(deltaY, zhe2_verticalSpan_range)
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'wan_start': {
      const zhe2_verticalSpan_range = glyph.getParamRange('折2-竖直延伸')
      deltaY = range(deltaY, zhe2_verticalSpan_range)
      jointsMap['zhe2_end'] = { x: glyph.tempData['zhe2_end'].x + deltaX, y: glyph.tempData['zhe2_end'].y + deltaY }
      jointsMap['wan_start'] = { x: glyph.tempData['wan_start'].x + deltaX, y: glyph.tempData['wan_start'].y + deltaY }
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'wan_end': {
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'gou_start': {
      jointsMap['wan_end'] = { x: glyph.tempData['wan_end'].x + deltaX, y: glyph.tempData['wan_end'].y + deltaY }
      jointsMap['gou_start'] = { x: glyph.tempData['gou_start'].x + deltaX, y: glyph.tempData['gou_start'].y + deltaY }
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
    case 'gou_end': {
      jointsMap['gou_end'] = { x: glyph.tempData['gou_end'].x + deltaX, y: glyph.tempData['gou_end'].y + deltaY }
      break
    }
  }
  return jointsMap
}

glyph.onSkeletonDragStart = (data) => {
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
  glyph.setParam('横-水平延伸', _params.heng_horizontalSpan)
  glyph.setParam('横-竖直延伸', _params.heng_verticalSpan)
  glyph.setParam('折1-水平延伸', _params.zhe1_horizontalSpan)
  glyph.setParam('折1-竖直延伸', _params.zhe1_verticalSpan)
  glyph.setParam('折2-水平延伸', _params.zhe2_horizontalSpan)
  glyph.setParam('折2-竖直延伸', _params.zhe2_verticalSpan)
  glyph.setParam('弯-水平延伸', _params.wan_horizontalSpan)
  glyph.setParam('弯-竖直延伸', _params.wan_verticalSpan)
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
  const { heng_start, heng_end, zhe1_start, zhe1_end, zhe2_start, zhe2_end, wan_start, wan_end, gou_start, gou_end } = jointsMap
  const heng_horizontal_span_range = glyph.getParamRange('横-水平延伸')
  const heng_vertical_span_range = glyph.getParamRange('横-竖直延伸')
  const zhe1_horizontal_span_range = glyph.getParamRange('折1-水平延伸')
  const zhe1_vertical_span_range = glyph.getParamRange('折1-竖直延伸')
  const zhe2_horizontal_span_range = glyph.getParamRange('折2-水平延伸')
  const zhe2_vertical_span_range = glyph.getParamRange('折2-竖直延伸')
  const wan_horizontal_span_range = glyph.getParamRange('弯-水平延伸')
  const wan_vertical_span_range = glyph.getParamRange('弯-竖直延伸')
  const gou_horizontal_span_range = glyph.getParamRange('钩-水平延伸')
  const gou_vertical_span_range = glyph.getParamRange('钩-竖直延伸')
  const heng_horizontalSpan = range(heng_end.x - heng_start.x, heng_horizontal_span_range)
  const heng_verticalSpan = range(heng_start.y - heng_end.y, heng_vertical_span_range)
  const zhe1_horizontalSpan = range(zhe1_start.x - zhe1_end.x, zhe1_horizontal_span_range)
  const zhe1_verticalSpan = range(zhe1_end.y - zhe1_start.y, zhe1_vertical_span_range)
  const zhe2_horizontalSpan = range(zhe2_end.x - zhe2_start.x, zhe2_horizontal_span_range)
  const zhe2_verticalSpan = range(zhe2_start.y - zhe2_end.y, zhe2_vertical_span_range)
  const wan_horizontalSpan = range(wan_start.x - wan_end.x, wan_horizontal_span_range)
  const wan_verticalSpan = range(wan_end.y - wan_start.y, wan_vertical_span_range)
  const gou_horizontalSpan = range(gou_start.x - gou_end.x, gou_horizontal_span_range)
  const gou_verticalSpan = range(gou_end.y - gou_start.y, gou_vertical_span_range)
  return {
    heng_horizontalSpan,
    heng_verticalSpan,
    zhe1_horizontalSpan,
    zhe1_verticalSpan,
    zhe2_horizontalSpan,
    zhe2_verticalSpan,
    wan_horizontalSpan,
    wan_verticalSpan,
    gou_horizontalSpan,
    gou_verticalSpan,
    skeletonRefPos: glyph.getParam('参考位置'),
  }
}

const updateGlyphByParams = (params, global_params) => {
  const {
    heng_horizontalSpan,
    heng_verticalSpan,
    zhe1_horizontalSpan,
    zhe1_verticalSpan,
    zhe2_horizontalSpan,
    zhe2_verticalSpan,
    wan_horizontalSpan,
    wan_verticalSpan,
    gou_horizontalSpan,
    gou_verticalSpan,
    skeletonRefPos,
  } = params
  const { weight } = global_params

  // 横
  let heng_start, heng_end
  const heng_start_ref = new FP.Joint(
    'heng_start_ref',
    { x: x0, y: y0 + heng_verticalSpan / 2 },
  )
  const heng_end_ref = new FP.Joint(
    'heng_end_ref',
    { x: heng_start_ref.x + heng_horizontalSpan, y: heng_start_ref.y - heng_verticalSpan },
  )
  if (skeletonRefPos === 1) {
    heng_start = new FP.Joint('heng_start', { x: heng_start_ref.x, y: heng_start_ref.y + weight / 2 })
    heng_end = new FP.Joint('heng_end', { x: heng_end_ref.x, y: heng_end_ref.y + weight / 2 })
  } else if (skeletonRefPos === 2) {
    heng_start = new FP.Joint('heng_start', { x: heng_start_ref.x, y: heng_start_ref.y - weight / 2 })
    heng_end = new FP.Joint('heng_end', { x: heng_end_ref.x, y: heng_end_ref.y - weight / 2 })
  } else {
    heng_start = new FP.Joint('heng_start', { x: heng_start_ref.x, y: heng_start_ref.y })
    heng_end = new FP.Joint('heng_end', { x: heng_end_ref.x, y: heng_end_ref.y })
  }
  glyph.addJoint(heng_start_ref)
  glyph.addJoint(heng_end_ref)
  glyph.addRefLine(refline(heng_start_ref, heng_end_ref, 'ref'))

  // 折1
  const zhe1_start = new FP.Joint('zhe1_start', { x: heng_end.x, y: heng_end.y })
  const zhe1_end = new FP.Joint('zhe1_end', { x: zhe1_start.x - zhe1_horizontalSpan, y: zhe1_start.y + zhe1_verticalSpan })

  // 折2
  const zhe2_start = new FP.Joint('zhe2_start', { x: zhe1_start.x - zhe1_horizontalSpan, y: zhe1_start.y + zhe1_verticalSpan })
  const zhe2_end = new FP.Joint('zhe2_end', { x: zhe2_start.x + zhe2_horizontalSpan, y: zhe2_start.y - zhe2_verticalSpan })

  // 弯
  const wan_start = new FP.Joint('wan_start', { x: zhe2_end.x, y: zhe2_end.y })
  const wan_end = new FP.Joint('wan_end', { x: wan_start.x - wan_horizontalSpan, y: wan_start.y + wan_verticalSpan })

  // 钩
  const gou_start = new FP.Joint('gou_start', { x: wan_start.x - wan_horizontalSpan, y: wan_start.y + wan_verticalSpan })
  const gou_end = new FP.Joint('gou_end', { x: gou_start.x - gou_horizontalSpan, y: gou_start.y + gou_verticalSpan })

  glyph.addJoint(heng_start)
  glyph.addJoint(heng_end)
  glyph.addJoint(zhe1_start)
  glyph.addJoint(zhe1_end)
  glyph.addJoint(zhe2_start)
  glyph.addJoint(zhe2_end)
  glyph.addJoint(wan_start)
  glyph.addJoint(wan_end)
  glyph.addJoint(gou_start)
  glyph.addJoint(gou_end)

  const skeleton = {
    heng_start,
    heng_end,
    zhe1_start,
    zhe1_end,
    zhe2_start,
    zhe2_end,
    wan_start,
    wan_end,
    gou_start,
    gou_end,
  }

  glyph.addRefLine(refline(heng_start, heng_end))
  glyph.addRefLine(refline(zhe1_start, zhe1_end))
  glyph.addRefLine(refline(zhe2_start, zhe2_end))
  glyph.addRefLine(refline(wan_start, wan_end))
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
    heng_start,
    heng_end,
    zhe1_start,
    zhe1_end,
    zhe2_start,
    zhe2_end,
    wan_start,
    wan_end,
    gou_start,
    gou_end,
  } = skeleton

  const skelStart = FP.clonePoint(heng_start)
  heng_start = FP.clonePoint(heng_start)
  gou_end = FP.clonePoint(gou_end)
  heng_start = FP.goStraight(heng_end, heng_start, global_params.originalWeight * 0.5)
  gou_end = FP.goStraight(gou_start, gou_end, global_params.originalWeight * 0.5)

  // out指右侧（外侧）轮廓线
  // in指左侧（内侧）轮廓线
  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start, heng_end }, weight)
  const { out_zhe1_start, out_zhe1_end, in_zhe1_start, in_zhe1_end } = FP.getLineContours('zhe1', { zhe1_start, zhe1_end }, weight)
  const { out_zhe2_start, out_zhe2_end, in_zhe2_start, in_zhe2_end } = FP.getLineContours('zhe2', { zhe2_start, zhe2_end }, weight)
  const { out_wan_start, out_wan_end, in_wan_start, in_wan_end } = FP.getLineContours('wan', { wan_start, wan_end }, weight)
  const { out_gou_start, out_gou_end, in_gou_start, in_gou_end } = FP.getLineContours('gou', { gou_start, gou_end }, weight)
  const { corner: in_corner_heng_zhe1 } = FP.getIntersection(
    { type: 'line', start: in_heng_start, end: in_heng_end },
    { type: 'line', start: in_zhe1_start, end: in_zhe1_end },
  )
  const { corner: out_corner_heng_zhe1 } = FP.getIntersection(
    { type: 'line', start: out_heng_start, end: out_heng_end },
    { type: 'line', start: out_zhe1_start, end: out_zhe1_end },
  )
  const { corner: in_corner_zhe1_zhe2 } = FP.getIntersection(
    { type: 'line', start: in_zhe1_start, end: in_zhe1_end },
    { type: 'line', start: in_zhe2_start, end: in_zhe2_end },
  )
  const { corner: out_corner_zhe1_zhe2 } = FP.getIntersection(
    { type: 'line', start: out_zhe1_start, end: out_zhe1_end },
    { type: 'line', start: out_zhe2_start, end: out_zhe2_end },
  )
  const { corner: in_corner_zhe2_wan } = FP.getIntersection(
    { type: 'line', start: in_zhe2_start, end: in_zhe2_end },
    { type: 'line', start: in_wan_start, end: in_wan_end },
  )
  const { corner: out_corner_zhe2_wan } = FP.getIntersection(
    { type: 'line', start: out_zhe2_start, end: out_zhe2_end },
    { type: 'line', start: out_wan_start, end: out_wan_end },
  )
  const { corner: in_corner_wan_gou } = FP.getIntersection(
    { type: 'line', start: in_wan_start, end: in_wan_end },
    { type: 'line', start: in_gou_start, end: in_gou_end },
  )
  const { corner: out_corner_wan_gou } = FP.getIntersection(
    { type: 'line', start: out_wan_start, end: out_wan_end },
    { type: 'line', start: out_gou_start, end: out_gou_end },
  )
  const { corner: out_corner_heng_zhe1_down } = FP.getIntersection(
    { type: 'line', start: out_zhe1_start, end: in_zhe1_end },
    { type: 'line', start: in_heng_start, end: in_heng_end }
  )
  const out_corner_heng_zhe1_up = {
    x: out_corner_heng_zhe1_down.x,
    y: out_corner_heng_zhe1_down.y - weight,
  }

  // 计算横折1拐角处内外圆角相关的点与数据
  let in_radius_heng_zhe1 = bending_degree > 1 ? 60 * (bending_degree - 1) : 0
  let out_radius_heng_zhe1 = bending_degree > 1 ? 80 * (bending_degree - 1) : 0
  const in_radius_min_length_heng_zhe1 = Math.min(
    getDistance(in_corner_heng_zhe1, in_heng_start),
    getDistance(in_corner_heng_zhe1, in_zhe1_end),
  )
  const out_radius_min_length_heng_zhe1 = Math.min(
    getDistance(out_zhe1_end, out_heng_start),
    getDistance(out_zhe1_start, out_corner_zhe1_zhe2),
  )
  if (in_radius_heng_zhe1 >= in_radius_min_length_heng_zhe1) {
    in_radius_heng_zhe1 = in_radius_min_length_heng_zhe1
  }
  if (out_radius_heng_zhe1 >= out_radius_min_length_heng_zhe1) {
    out_radius_heng_zhe1 = out_radius_min_length_heng_zhe1
  }
  const in_radius_start_heng_zhe1 = getRadiusPoint({ start: in_corner_heng_zhe1, end: in_heng_start, radius: in_radius_heng_zhe1 })
  const in_radius_end_heng_zhe1 = getRadiusPoint({
    start: in_corner_heng_zhe1,
    end: in_corner_zhe1_zhe2,
    radius: in_radius_heng_zhe1,
  })
  const out_radius_start_heng_zhe1 = getRadiusPoint({ start: out_corner_heng_zhe1, end: out_heng_start, radius: out_radius_heng_zhe1 })
  const out_radius_end_heng_zhe1 = getRadiusPoint({
    start: out_corner_heng_zhe1,
    end: out_corner_zhe1_zhe2,
    radius: out_radius_heng_zhe1,
  })

  // 计算折2弯拐角处内外圆角相关的点与数据
  let in_radius_zhe2_wan = 60 * bending_degree
  let out_radius_zhe2_wan = 80 * bending_degree
  const in_radius_min_length_zhe2_wan = Math.min(
    getDistance(in_corner_zhe2_wan, in_zhe2_start),
    getDistance(in_corner_zhe2_wan, in_corner_wan_gou),
  )
  const out_radius_min_length_zhe2_wan = Math.min(
    getDistance(out_zhe2_end, out_corner_zhe1_zhe2),
    getDistance(out_corner_zhe2_wan, out_wan_end),
  )
  if (in_radius_zhe2_wan >= in_radius_min_length_zhe2_wan) {
    in_radius_zhe2_wan = in_radius_min_length_zhe2_wan
  }
  if (out_radius_zhe2_wan >= out_radius_min_length_zhe2_wan) {
    out_radius_zhe2_wan = out_radius_min_length_zhe2_wan
  }
  const in_radius_start_zhe2_wan = getRadiusPoint({ start: in_corner_zhe2_wan, end: in_zhe2_start, radius: in_radius_zhe2_wan })
  const in_radius_end_zhe2_wan = getRadiusPoint({
    start: in_corner_zhe2_wan,
    end: in_corner_wan_gou,
    radius: in_radius_zhe2_wan,
  })
  const out_radius_start_zhe2_wan = getRadiusPoint({ start: out_corner_zhe2_wan, end: out_zhe2_start, radius: out_radius_zhe2_wan })
  const out_radius_end_zhe2_wan = getRadiusPoint({
    start: out_corner_zhe2_wan,
    end: out_corner_wan_gou,
    radius: out_radius_zhe2_wan,
  })

  // 计算弯钩拐角处内外圆角相关的点与数据
  let in_radius_wan_gou = 30 * bending_degree
  let out_radius_wan_gou = 30 * bending_degree
  const in_radius_min_length_wan_gou = Math.min(
    getDistance(in_corner_wan_gou, in_gou_end),
    getDistance(in_corner_wan_gou, in_radius_end_zhe2_wan),
  )
  const out_radius_min_length_wan_gou = Math.min(
    getDistance(gou_start, gou_end),
    getDistance(out_zhe2_end, out_radius_end_zhe2_wan),
  )
  if (in_radius_wan_gou >= in_radius_min_length_wan_gou) {
    in_radius_wan_gou = in_radius_min_length_wan_gou
  }
  if (out_radius_wan_gou >= out_radius_min_length_wan_gou) {
    out_radius_wan_gou = out_radius_min_length_wan_gou
  }
  const in_radius_start_wan_gou = getRadiusPoint({
    start: in_corner_wan_gou,
    end: in_corner_zhe2_wan,
    radius: in_radius_wan_gou,
  })
  const in_radius_end_wan_gou = getRadiusPoint({
    start: in_corner_wan_gou,
    end: in_gou_end,
    radius: in_radius_wan_gou,
  })
  const out_radius_start_wan_gou = getRadiusPoint({
    start: out_wan_end,
    end: out_radius_end_zhe2_wan,
    radius: out_radius_wan_gou,
  })
  const out_radius_end_wan_gou = getRadiusPoint({
    start: out_gou_start,
    end: out_gou_end,
    radius: out_radius_wan_gou,
  })

  let turn_data_heng_zhe1 = {}
  let turn_data_zhe2_wan = {}
  if (turn_style_type === 1) {
    // 计算转角风格1（凸起，圆滑连接）所需要的数据
    {
      const turn_length = 20 * turn_style_value
      const { inner_angle, mid_angle } = FP.getTurnAngles(out_heng_start, out_corner_heng_zhe1, out_zhe1_end)
      const inner_corner_length = weight
      const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
      const turn_control_1 = getRadiusPoint({ start: out_corner_heng_zhe1, end: out_heng_start, radius: corner_radius })
      const turn_start_1 = getRadiusPoint({ start: turn_control_1, end: out_heng_start, radius: corner_radius })
      const turn_end_1 = { x: turn_control_1.x + turn_length * Math.cos(mid_angle), y: turn_control_1.y - turn_length * Math.sin(mid_angle) }
      const turn_control_2 = getRadiusPoint({ start: out_corner_heng_zhe1, end: out_zhe1_end, radius: corner_radius })
      const turn_start_2 = getRadiusPoint({ start: turn_control_2, end: out_zhe1_end, radius: corner_radius })
      const turn_end_2 = { x: turn_control_2.x + turn_length * Math.cos(mid_angle), y: turn_control_2.y - turn_length * Math.sin(mid_angle) }
      turn_data_heng_zhe1 = {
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
      const { inner_angle, mid_angle } = FP.getTurnAngles(out_zhe2_start, out_corner_zhe2_wan, out_wan_end)
      const inner_corner_length = weight
      const corner_radius = (inner_corner_length / 2) / Math.sin(inner_angle / 2)
      const turn_control_1 = getRadiusPoint({ start: out_corner_zhe2_wan, end: out_zhe2_start, radius: corner_radius })
      const turn_start_1 = getRadiusPoint({ start: turn_control_1, end: out_zhe2_start, radius: corner_radius })
      const turn_end_1 = { x: turn_control_1.x + turn_length * Math.cos(mid_angle), y: turn_control_1.y - turn_length * Math.sin(mid_angle) }
      const turn_control_2 = getRadiusPoint({ start: out_corner_zhe2_wan, end: out_wan_end, radius: corner_radius })
      const turn_start_2 = getRadiusPoint({ start: turn_control_2, end: out_wan_end, radius: corner_radius })
      const turn_end_2 = { x: turn_control_2.x + turn_length * Math.cos(mid_angle), y: turn_control_2.y - turn_length * Math.sin(mid_angle) }
      turn_data_zhe2_wan = {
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

  // 横起笔切线（向右）与法向（向上，out=上、in=下）
  const heng_t = norm(heng_end.x - skelStart.x, heng_end.y - skelStart.y)
  const heng_n = norm(out_heng_start.x - in_heng_start.x, out_heng_start.y - in_heng_start.y)
  // 把「沿 +x 偏移 dx」「沿 +y(向下) 偏移 dy」映射为沿切线/法向的向量偏移
  const hoff = (base, dx, dy) => ({
    x: base.x + heng_t.x * dx - heng_n.x * dy,
    y: base.y + heng_t.y * dx - heng_n.y * dy,
  })
  // 把「方向 (dx, dy)」（dx 向右、dy 向下）旋转到切线/法向坐标系
  const hdir = (dx, dy) => norm(heng_t.x * dx - heng_n.x * dy, heng_t.y * dx - heng_n.y * dy)
  // hoff 的展开数组形式（用于 pen.lineTo/quadraticBezierTo/bezierTo 参数展开）
  const hp = (base, dx, dy) => { const p = hoff(base, dx, dy); return [p.x, p.y] }

  const isCutStart = start_style_type === 4 || start_style_type === 5 || start_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isBendStart = start_style_type === 3
  // 切角(7)/圆形(8) 起笔样式（起笔为横，照横.js 起笔几何；收笔为钩，不加切角/圆形收笔）
  const isQjStart = start_style_type === 7
  const isCircleStart = start_style_type === 8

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

  // 切角方形(7)：起笔中心在骨架起点，照横.js 起笔几何，四角沿切向+法向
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

  // 圆形部件（独立月牙组件，圆心在骨架起点）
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
  // 圆形部件整体旋转到切线方向（横起笔豁口朝 +heng_t，水平时 rot=0 与原来一致）
  const hengAngle = Math.atan2(heng_t.y, heng_t.x) * 180 / Math.PI
  const rot = -hengAngle
  // 起笔圆形（横）：圆心在骨架起点，角度+切线角 rot；数值0 = 上方出锋
  if (isCircleStart) {
    pushCircle(skelStart.x, skelStart.y, Math.max(30, 130 - 100 * Math.min(2, Math.max(0, sv))) + rot, 330 - 100 * Math.max(0, Math.min(2, Math.max(0, sv)) - 1) + rot)
  }

  const finalizePen = (p) => {
    const all = [p, ...qjPens, ...circlePens]
    if (all.length === 1) return [p]
    const smooth = FP.roundJunctionCorners(all, 15)
    return smooth ? [smooth] : all
  }

  // 横起笔切角（复用横.js：下切角/下圆角/棱形，沿切线/法向）
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(...hp(in_heng_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng_start, cutW + arcW * 0.5, overshoot * 0.2), ...hp(in_heng_start, cutW + arcW, 0))
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(...hp(out_heng_start, 0, w * 0.7), ...hp(in_heng_start, cutW * 0.6, overshoot), ...hp(in_heng_start, cutW, overshoot))
      pen.quadraticBezierTo(...hp(in_heng_start, cutW + back * 0.5, overshoot), ...hp(in_heng_start, cutW + back, 0))
    } else if (t === 6) {
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = hoff(out_heng_start, 0, -topSlant)
      const F = hoff(in_heng_start, leftDx, bottomSlant)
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
      pen.lineTo(...hp(in_heng_start, w * 2.0, 0))
    }
  }

  // 起笔下点（横下边左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return hoff(in_heng_start, w * 1.7, 0)
    if (start_style_type === 5) return hoff(in_heng_start, w * 1.8, 0)
    if (start_style_type === 6) return hoff(in_heng_start, w * 2.0, 0)
    if (isDecorStart) return hoff(in_heng_start, start_style.decorator_len, 0)
    return { x: in_heng_start.x, y: in_heng_start.y }
  }
  // 起笔上点（横上边左端），棱形切角起时为主体连接点
  const startTopPoint = () => {
    if (start_style_type === 6) return hoff(out_heng_start, w * 2.0, 0)
    return { x: out_heng_start.x, y: out_heng_start.y }
  }

  // 绘制内侧轮廓（横 in → 折1 → 折2 → 弯 → 钩 in）
  const drawInnerToEnd = () => {
    pen.lineTo(in_radius_start_heng_zhe1.x, in_radius_start_heng_zhe1.y)
    pen.quadraticBezierTo(in_corner_heng_zhe1.x, in_corner_heng_zhe1.y, in_radius_end_heng_zhe1.x, in_radius_end_heng_zhe1.y)
    pen.lineTo(in_corner_zhe1_zhe2.x, in_corner_zhe1_zhe2.y)
    pen.lineTo(in_radius_start_zhe2_wan.x, in_radius_start_zhe2_wan.y)
    pen.quadraticBezierTo(in_corner_zhe2_wan.x, in_corner_zhe2_wan.y, in_radius_end_zhe2_wan.x, in_radius_end_zhe2_wan.y)
    pen.lineTo(in_radius_start_wan_gou.x, in_radius_start_wan_gou.y)
    pen.quadraticBezierTo(in_corner_wan_gou.x, in_corner_wan_gou.y, in_radius_end_wan_gou.x, in_radius_end_wan_gou.y)
    pen.lineTo(in_gou_end.x, in_gou_end.y)
  }

  // 绘制外侧轮廓（钩 out → 弯 → 折2 → 折1 → 横 out）
  const drawOuterToStart = () => {
    pen.lineTo(out_radius_end_wan_gou.x, out_radius_end_wan_gou.y)
    pen.quadraticBezierTo(out_corner_wan_gou.x, out_corner_wan_gou.y, out_radius_start_wan_gou.x, out_radius_start_wan_gou.y)
    if (turn_style_type === 0) {
      pen.lineTo(out_radius_end_zhe2_wan.x, out_radius_end_zhe2_wan.y)
      pen.quadraticBezierTo(out_corner_zhe2_wan.x, out_corner_zhe2_wan.y, out_radius_start_zhe2_wan.x, out_radius_start_zhe2_wan.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data_zhe2_wan.turn_start_2.x, turn_data_zhe2_wan.turn_start_2.y)
      pen.quadraticBezierTo(turn_data_zhe2_wan.turn_control_2.x, turn_data_zhe2_wan.turn_control_2.y, turn_data_zhe2_wan.turn_end_2.x, turn_data_zhe2_wan.turn_end_2.y)
      pen.lineTo(turn_data_zhe2_wan.turn_end_1.x, turn_data_zhe2_wan.turn_end_1.y)
      pen.quadraticBezierTo(turn_data_zhe2_wan.turn_control_1.x, turn_data_zhe2_wan.turn_control_1.y, turn_data_zhe2_wan.turn_start_1.x, turn_data_zhe2_wan.turn_start_1.y)
    }
    pen.lineTo(out_corner_zhe1_zhe2.x, out_corner_zhe1_zhe2.y)
    if (bending_degree > 1 && turn_style_type === 0) {
      pen.lineTo(out_radius_end_heng_zhe1.x, out_radius_end_heng_zhe1.y)
      pen.quadraticBezierTo(out_corner_heng_zhe1.x, out_corner_heng_zhe1.y, out_radius_start_heng_zhe1.x, out_radius_start_heng_zhe1.y)
    } else if (turn_style_type === 0) {
      pen.lineTo(out_corner_heng_zhe1_down.x, out_corner_heng_zhe1_down.y)
      pen.lineTo(out_corner_heng_zhe1_up.x, out_corner_heng_zhe1_up.y)
    } else if (turn_style_type === 1) {
      pen.lineTo(turn_data_heng_zhe1.turn_start_2.x, turn_data_heng_zhe1.turn_start_2.y)
      pen.quadraticBezierTo(turn_data_heng_zhe1.turn_control_2.x, turn_data_heng_zhe1.turn_control_2.y, turn_data_heng_zhe1.turn_end_2.x, turn_data_heng_zhe1.turn_end_2.y)
      pen.lineTo(turn_data_heng_zhe1.turn_end_1.x, turn_data_heng_zhe1.turn_end_1.y)
      pen.quadraticBezierTo(turn_data_heng_zhe1.turn_control_1.x, turn_data_heng_zhe1.turn_control_1.y, turn_data_heng_zhe1.turn_start_1.x, turn_data_heng_zhe1.turn_start_1.y)
    }
  }

  // 起笔内侧装饰（横 in 边，凸笔包裹，沿切线/法向）
  const drawStartDecorInner = () => {
    pen.moveTo(...hp(in_heng_start, 0, start_style.decorator_side))
    pen.lineTo(...hp(in_heng_start, start_style.decorator_len, start_style.decorator_side))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(in_heng_start, start_style.decorator_len, 0), ...hp(in_heng_start, start_style.decorator_len + start_style.decorator_radius, 0))
    else pen.lineTo(...hp(in_heng_start, start_style.decorator_len, 0))
  }
  // 起笔外侧装饰（横 out 边，凸笔包裹，沿切线/法向）
  const drawStartDecorOuter = () => {
    const topInX = start_style_type === 2 ? start_style.decorator_len + start_style.decorator_radius : start_style.decorator_len
    pen.lineTo(...hp(out_heng_start, topInX, 0))
    if (start_style_type === 2) pen.quadraticBezierTo(...hp(out_heng_start, start_style.decorator_len, 0), ...hp(out_heng_start, start_style.decorator_len, -start_style.decorator_side))
    else pen.lineTo(...hp(out_heng_start, start_style.decorator_len, -start_style.decorator_side))
    pen.lineTo(...hp(out_heng_start, 0, -start_style.decorator_side))
    pen.lineTo(...hp(in_heng_start, 0, start_style.decorator_side))
  }

  // 钩为尖头收笔，保持原样（不应用横/竖收笔样式）
  // 弯笔起笔分支：骨架弯曲 + offsetOutline 描边（沿切线/法向）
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
    drawOuterToStart()
    pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    for (let i = bottom.length - 2; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)
    pen.closePath()
    return finalizePen(pen)
  }

  if (isDecorStart) {
    drawStartDecorInner()
  } else {
    pen.moveTo(startBottomPoint().x, startBottomPoint().y)
  }
  drawInnerToEnd()
  // 收笔连接线（钩尖头）
  pen.lineTo(out_gou_end.x, out_gou_end.y)
  drawOuterToStart()
  if (isDecorStart) {
    drawStartDecorOuter()
  } else {
    const st = startTopPoint()
    pen.lineTo(st.x, st.y)
    if (isCutStart) drawStartCut()
    else pen.lineTo(...hp(in_heng_start, 0, 0))
  }

  pen.closePath()
  return finalizePen(pen)
}

updateGlyphByParams(params, global_params)
