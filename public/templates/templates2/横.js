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
      const verticalSpan_range = glyph.getParamRange('竖直延伸')
      deltaY = range(deltaY, verticalSpan_range)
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
  const { weight } = global_params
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

const getComponents = (skeleton, global_params) => {
  // 获取骨架以外的全局风格变量
  const { start_style_type, start_style_value, end_style_type, end_style_value, weight } = global_params

  const getDecorStyle = (t, v) => {
    if (t === 1) return { decorator_width: v * 20, decorator_height: weight * 0.25 }
    else if (t === 2) return { decorator_width: v * 20, decorator_height: weight * 0.25, decorator_radius: 20 }
    return {}
  }

  const start_style = getDecorStyle(start_style_type, start_style_value)
  const end_style = getDecorStyle(end_style_type, end_style_value)

  // 根据骨架计算轮廓关键点
  let { start, end } = skeleton
  const skelStart = FP.clonePoint(start)
  const skelEnd = FP.clonePoint(end)
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  const { out_heng_start, out_heng_end, in_heng_start, in_heng_end } = FP.getLineContours('heng', { heng_start: start, heng_end: end }, weight)

  const pen = new FP.PenComponent()
  pen.beginPath()

  const sx = out_heng_start.x
  const ex = out_heng_end.x
  const sy_top = out_heng_start.y
  const sy_bottom = in_heng_start.y
  const w = weight
  const sv = start_style_value
  const ev = end_style_value
  const skx = skelStart.x
  const sky = skelStart.y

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

  const norm = (x, y) => {
    const len = Math.sqrt(x * x + y * y) || 1
    return { x: x / len, y: y / len }
  }

  // 起笔/收笔是否为切角（4/5/6）、凸笔（1/2）、弯笔（3）
  const isCutStart = start_style_type === 4 || start_style_type === 5 || start_style_type === 6
  const isCutEnd = end_style_type === 4 || end_style_type === 5 || end_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
  const isBendStart = start_style_type === 3
  const isBendEnd = end_style_type === 3

  // 切角起笔（左边缘，上 → 下），从 (sx, sy_top) 到切角终点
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

  // 切角收笔（右边缘，下 → 上），从 (ex, sy_bottom) 到切角终点
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(ex - cutW, sy_top - overshoot)
      pen.quadraticBezierTo(ex - cutW - arcW * 0.5, sy_top - overshoot * 0.2, ex - cutW - arcW, sy_top)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(ex, sy_bottom - w * 0.7, ex - cutW * 0.6, sy_top - overshoot, ex - cutW, sy_top - overshoot)
      pen.quadraticBezierTo(ex - cutW - back * 0.5, sy_top - overshoot, ex - cutW - back, sy_top)
    } else if (t === 6) {
      const bodyX = ex - w * 2.0
      const leftDx = w * 0.3
      const topSlant = w * 0.2 * v
      const bottomSlant = topSlant
      const d = 10
      const C = { x: ex, y: sy_bottom + topSlant }
      const F = { x: ex - leftDx, y: sy_top - bottomSlant }
      const dirCB = norm(bodyX - C.x, sy_bottom - C.y)
      const leftDir = norm(F.x - C.x, F.y - C.y)
      const dirFB = norm(bodyX - F.x, sy_top - F.y)
      const A = { x: C.x + leftDir.x * d, y: C.y + leftDir.y * d }
      const B = { x: C.x + dirCB.x * d, y: C.y + dirCB.y * d }
      const D = { x: F.x - leftDir.x * d, y: F.y - leftDir.y * d }
      const E = { x: F.x + dirFB.x * d, y: F.y + dirFB.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(bodyX, sy_top)
    }
  }

  // 起笔下点（下轮廓左端），切角起时为切角终点
  const startBottomPoint = () => {
    if (start_style_type === 4) return { x: sx + w * 1.7, y: sy_bottom }
    if (start_style_type === 5) return { x: sx + w * 1.8, y: sy_bottom }
    if (start_style_type === 6) return { x: sx + w * 2.0, y: sy_bottom }
    if (isDecorStart) return { x: sx + start_style.decorator_width, y: sy_bottom }
    return { x: sx, y: sy_bottom }
  }
  // 收笔上点（上轮廓右端），切角收时为切角终点
  const endTopPoint = () => {
    if (end_style_type === 4) return { x: ex - w * 1.7, y: sy_top }
    if (end_style_type === 5) return { x: ex - w * 1.8, y: sy_top }
    if (end_style_type === 6) return { x: ex - w * 2.0, y: sy_top }
    if (isDecorEnd) return { x: ex - end_style.decorator_width, y: sy_top }
    return { x: ex, y: sy_top }
  }
  // 收笔下点（下轮廓右端），棱形切角收时为主体连接点
  const endBottomPoint = () => {
    if (end_style_type === 6) return { x: ex - w * 2.0, y: sy_bottom }
    return { x: ex, y: sy_bottom }
  }

  // 弯笔分支：骨架弯曲 + 描边，非弯笔端应用切角/凸笔
  if (isBendStart || isBendEnd) {
    const bendParam = (v) => {
      const dir = v < 0 ? -1 : 1
      const mag = Math.abs(v)
      const bend = Math.min(mag, 1)
      const thicken = Math.max(0, Math.min(mag, 2) - 1)
      return { dir, bend, thicken }
    }
    const sP = bendParam(sv)
    const eP = bendParam(ev)
    const sDy = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const eDy = w * 0.4 * eP.bend * -eP.dir
    const eExt = w * 0.8 * eP.bend

    const N = 20
    const pts = []
    if (isBendStart) {
      const junc_s = { x: skx + sExt, y: sky }
      const startPt = { x: skx - w * 0.5, y: sky + sDy }
      const p0 = startPt
      const p1 = { x: startPt.x + sDy * sP.dir, y: sky }
      const p2 = { x: junc_s.x - w * 0.3, y: sky }
      const p3 = junc_s
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const mt = 1 - t
        pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y })
      }
    } else {
      pts.push({ x: start.x, y: start.y })
    }
    if (isBendEnd) {
      const junc_e = { x: skelEnd.x - eExt, y: sky }
      const endPt = { x: skelEnd.x + w * 0.5, y: sky + eDy }
      const p0 = junc_e
      const p1 = { x: junc_e.x + w * 0.3, y: sky }
      const p2 = { x: endPt.x + eDy * eP.dir, y: sky }
      const p3 = endPt
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const mt = 1 - t
        pts.push({ x: mt*mt*mt*p0.x + 3*mt*mt*t*p1.x + 3*mt*t*t*p2.x + t*t*t*p3.x, y: mt*mt*mt*p0.y + 3*mt*mt*t*p1.y + 3*mt*t*t*p2.y + t*t*t*p3.y })
      }
    } else {
      pts.push({ x: end.x, y: end.y })
    }

    const total = pts.length - 1
    const halfWAt = (i) => {
      const t = i / total
      const sThick = isBendStart ? w * 0.3 * sP.thicken : 0
      const eThick = isBendEnd ? w * 0.3 * eP.thicken : 0
      const sm = t * t * (3 - 2 * t)
      const sTaper = isBendStart ? (1 - sm) : 0
      const eTaper = isBendEnd ? sm : 0
      return w / 2 + (sThick / 2) * sTaper + (eThick / 2) * eTaper
    }

    const { top, bottom } = offsetOutline(pts, halfWAt)

    // 绘制轮廓：下轮廓 → 收笔 → 上轮廓 → 起笔
    // moveTo 起笔下（切角起时用切角终点，否则 offset 端点）
    if (isCutStart) {
      const sb = startBottomPoint()
      pen.moveTo(sb.x, sb.y)
    } else if (isDecorStart) {
      pen.moveTo(sx, sy_bottom + start_style.decorator_height)
      pen.lineTo(sx + start_style.decorator_width, sy_bottom + start_style.decorator_height)
      if (start_style_type === 2) pen.quadraticBezierTo(sx + start_style.decorator_width, sy_bottom, sx + start_style.decorator_width + start_style.decorator_radius, sy_bottom)
      else pen.lineTo(sx + start_style.decorator_width, sy_bottom)
    } else {
      pen.moveTo(top[0].x, top[0].y)
    }

    // 下轮廓
    // 下轮廓（棱形切角收时停到主体连接点，避免主干下轮廓来回交叉）
    const topEndIdx = end_style_type === 6 ? top.length - 2 : top.length - 1
    for (let i = 1; i <= topEndIdx; i++) pen.lineTo(top[i].x, top[i].y)
    if (end_style_type === 6) pen.lineTo(ex - w * 2.0, sy_bottom)

    // 收笔（右边缘）
    if (isCutEnd) {
      drawEndCut()
    } else if (isDecorEnd) {
      pen.lineTo(ex - end_style.decorator_width, sy_bottom + end_style.decorator_height)
      pen.lineTo(ex, sy_bottom + end_style.decorator_height)
      pen.lineTo(ex, sy_top - end_style.decorator_height)
      pen.lineTo(ex - end_style.decorator_width, sy_top - end_style.decorator_height)
      if (end_style_type === 2) pen.quadraticBezierTo(ex - end_style.decorator_width, sy_top, ex - end_style.decorator_width - end_style.decorator_radius, sy_top)
      else pen.lineTo(ex - end_style.decorator_width, sy_top)
    } else {
      pen.lineTo(bottom[bottom.length - 1].x, bottom[bottom.length - 1].y)
    }

    // 上轮廓（切角收时跳过 bottom 最后一个点，因为 drawEndCut 已画到切角终点）
    const bottomEndIdx = (isCutEnd || isDecorEnd) ? bottom.length - 2 : bottom.length - 1
    for (let i = bottomEndIdx; i >= 0; i--) pen.lineTo(bottom[i].x, bottom[i].y)

    // 起笔（左边缘）
    if (isCutStart) {
      drawStartCut()
    } else if (isDecorStart) {
      const topInX = (start_style_type === 2) ? sx + start_style.decorator_width + start_style.decorator_radius : sx + start_style.decorator_width
      pen.lineTo(topInX, sy_top)
      if (start_style_type === 2) pen.quadraticBezierTo(sx + start_style.decorator_width, sy_top, sx + start_style.decorator_width, sy_top - start_style.decorator_height)
      else pen.lineTo(sx + start_style.decorator_width, sy_top - start_style.decorator_height)
      pen.lineTo(sx, sy_top - start_style.decorator_height)
    } else {
      pen.lineTo(top[0].x, top[0].y)
    }

    pen.closePath()
    return [pen]
  }

  // === 非弯笔 ===
  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）：装饰包裹左右边缘
    const sH = isDecorStart ? start_style.decorator_height : 0
    const sW = isDecorStart ? start_style.decorator_width : 0
    const sR = (isDecorStart && start_style_type === 2) ? start_style.decorator_radius : 0
    const eH = isDecorEnd ? end_style.decorator_height : 0
    const eW = isDecorEnd ? end_style.decorator_width : 0
    const eR = (isDecorEnd && end_style_type === 2) ? end_style.decorator_radius : 0

    if (isDecorStart) {
      pen.moveTo(sx, sy_bottom + sH)
      pen.lineTo(sx + sW, sy_bottom + sH)
      if (start_style_type === 2) pen.quadraticBezierTo(sx + sW, sy_bottom, sx + sW + sR, sy_bottom)
      else pen.lineTo(sx + sW, sy_bottom)
    } else {
      const sb = startBottomPoint()
      pen.moveTo(sb.x, sb.y)
    }

    const eb = isDecorEnd ? { x: ex - eW - (end_style_type === 2 ? eR : 0), y: sy_bottom } : endBottomPoint()
    pen.lineTo(eb.x, eb.y)

    if (isDecorEnd) {
      if (end_style_type === 2) pen.quadraticBezierTo(ex - eW, sy_bottom, ex - eW, sy_bottom + eH)
      else pen.lineTo(ex - eW, sy_bottom + eH)
      pen.lineTo(ex, sy_bottom + eH)
      pen.lineTo(ex, sy_top - eH)
      pen.lineTo(ex - eW, sy_top - eH)
      if (end_style_type === 2) pen.quadraticBezierTo(ex - eW, sy_top, ex - eW - eR, sy_top)
      else pen.lineTo(ex - eW, sy_top)
    } else {
      drawEndCut()
    }

    if (isDecorStart) {
      const topInX = (start_style_type === 2) ? sx + sW + sR : sx + sW
      pen.lineTo(topInX, sy_top)
      if (start_style_type === 2) pen.quadraticBezierTo(sx + sW, sy_top, sx + sW, sy_top - sH)
      else pen.lineTo(sx + sW, sy_top - sH)
      pen.lineTo(sx, sy_top - sH)
    } else {
      const st = start_style_type === 6 ? { x: sx + w * 2.0, y: sy_top } : { x: sx, y: sy_top }
      pen.lineTo(st.x, st.y)
      drawStartCut()
    }
    pen.closePath()
    return [pen]
  }

  // === 无凸笔：起笔/收笔都是无(0)或切角(4/5/6) ===
  const startTop = start_style_type === 6 ? { x: sx + w * 2.0, y: sy_top } : { x: sx, y: sy_top }
  const startBottom = startBottomPoint()
  const endTop = endTopPoint()
  const endBottom = endBottomPoint()

  pen.moveTo(startBottom.x, startBottom.y)
  pen.lineTo(endBottom.x, endBottom.y)
  if (isCutEnd) drawEndCut()
  else pen.lineTo(ex, sy_top)
  pen.lineTo(startTop.x, startTop.y)
  if (isCutStart) drawStartCut()
  else pen.lineTo(sx, sy_bottom)
  pen.closePath()
  return [pen]
}
updateGlyphByParams(params, global_params)