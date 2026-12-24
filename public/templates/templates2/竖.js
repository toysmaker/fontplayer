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
  let { draggingJoint, deltaX, deltaY } = data
  const jointsMap = Object.assign({}, glyph.tempData)
  switch (draggingJoint.name) {
    case 'end': {
      const horizontal_span_range = glyph.getParamRange('水平延伸')
      deltaX = range(deltaX, horizontal_span_range)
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
  const { weight } = global_params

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
        x: start_ref.x - weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x - weight / 2,
        y: end_ref.y,
      },
    )
  } else if (skeletonRefPos === 2) {
    // 骨架参考位置为左侧（下侧）
    start = new FP.Joint(
      'start',
      {
        x: start_ref.x + weight / 2,
        y: start_ref.y,
      },
    )
    end = new FP.Joint(
      'end',
      {
        x: end_ref.x + weight / 2,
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

const getComponents = (skeleton, global_params) => {
  // 竖：起笔在上、收笔在下；装饰在起笔右侧、收笔左侧（相对横做90°旋转）
  const { start_style_type, start_style_value, end_style_type, end_style_value, weight } = global_params

  const getDecorStyle = (t, v) => {
    // 竖的凸笔：len 沿笔画方向（竖直），side 垂直方向（左右）
    if (t === 1) return { decorator_len: v * 20, decorator_side: weight * 0.25 }
    else if (t === 2) return { decorator_len: v * 20, decorator_side: weight * 0.25, decorator_radius: 20 }
    return {}
  }

  const start_style = getDecorStyle(start_style_type, start_style_value)
  const end_style = getDecorStyle(end_style_type, end_style_value)

  let { start, end } = skeleton
  const skelStart = FP.clonePoint(start)
  const skelEnd = FP.clonePoint(end)
  start = FP.clonePoint(start)
  end = FP.clonePoint(end)
  start = FP.goStraight(end, start, global_params.originalWeight * 0.5)
  end = FP.goStraight(start, end, global_params.originalWeight * 0.5)

  const { out_shu_start, out_shu_end, in_shu_start, in_shu_end } = FP.getLineContours('shu', { shu_start: start, shu_end: end }, weight, { unticlockwise: true })

  const pen = new FP.PenComponent()
  pen.beginPath()

  const leftX = out_shu_start.x
  const rightX = in_shu_start.x
  const sy_top = out_shu_start.y
  const sy_bottom = out_shu_end.y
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

  const isCutStart = start_style_type === 4 || start_style_type === 5 || start_style_type === 6
  const isCutEnd = end_style_type === 4 || end_style_type === 5 || end_style_type === 6
  const isDecorStart = start_style_type === 1 || start_style_type === 2
  const isDecorEnd = end_style_type === 1 || end_style_type === 2
  const isBendStart = start_style_type === 3
  const isBendEnd = end_style_type === 3

  // 切角起笔（上边缘，左 → 右），装饰在右侧
  const drawStartCut = () => {
    const t = start_style_type
    const v = Math.max(0, sv)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(rightX + overshoot, sy_top + cutW)
      pen.quadraticBezierTo(rightX + overshoot * 0.2, sy_top + cutW + arcW * 0.5, rightX, sy_top + cutW + arcW)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(leftX + w * 0.7, sy_top, rightX + overshoot, sy_top + cutW * 0.6, rightX + overshoot, sy_top + cutW)
      pen.quadraticBezierTo(rightX + overshoot, sy_top + cutW + back * 0.5, rightX, sy_top + cutW + back)
    } else if (t === 6) {
      const bodyY = sy_top + w * 2.0
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: leftX - sideSlant, y: sy_top }
      const F = { x: rightX + sideSlant, y: sy_top + offsetD }
      const dirC2Body = norm(leftX - C.x, bodyY - C.y)
      const dirC2F = norm(F.x - C.x, F.y - C.y)
      const dirF2Body = norm(rightX - F.x, bodyY - F.y)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(rightX, bodyY)
    }
  }

  // 切角收笔（下边缘，右 → 左），装饰在左侧
  const drawEndCut = () => {
    const t = end_style_type
    const v = Math.max(0, ev)
    if (t === 4) {
      const cutW = w * 1.3
      const overshoot = v * w * 0.4
      const arcW = w * 0.4
      pen.lineTo(leftX - overshoot, sy_bottom - cutW)
      pen.quadraticBezierTo(leftX - overshoot * 0.2, sy_bottom - cutW - arcW * 0.5, leftX, sy_bottom - cutW - arcW)
    } else if (t === 5) {
      const cutW = w * 1.3
      const overshoot = w * (0.2 + 0.15 * v)
      const back = w * 0.5
      pen.bezierTo(rightX - w * 0.7, sy_bottom, leftX - overshoot, sy_bottom - cutW * 0.6, leftX - overshoot, sy_bottom - cutW)
      pen.quadraticBezierTo(leftX - overshoot, sy_bottom - cutW - back * 0.5, leftX, sy_bottom - cutW - back)
    } else if (t === 6) {
      const bodyY = sy_bottom - w * 2.0
      const offsetD = w * 0.3
      const sideSlant = w * 0.2 * v
      const d = 10
      const C = { x: rightX + sideSlant, y: sy_bottom }
      const F = { x: leftX - sideSlant, y: sy_bottom - offsetD }
      const dirC2Body = norm(rightX - C.x, bodyY - C.y)
      const dirC2F = norm(F.x - C.x, F.y - C.y)
      const dirF2Body = norm(leftX - F.x, bodyY - F.y)
      const A = { x: C.x + dirC2F.x * d, y: C.y + dirC2F.y * d }
      const B = { x: C.x + dirC2Body.x * d, y: C.y + dirC2Body.y * d }
      const D = { x: F.x - dirC2F.x * d, y: F.y - dirC2F.y * d }
      const E = { x: F.x + dirF2Body.x * d, y: F.y + dirF2Body.y * d }
      pen.lineTo(B.x, B.y)
      pen.lineTo(A.x, A.y)
      pen.lineTo(D.x, D.y)
      pen.lineTo(E.x, E.y)
      pen.lineTo(leftX, bodyY)
    }
  }

  // 起笔左点（左轮廓上端），棱形切角起时为主体连接点
  const startLeftPoint = () => {
    if (start_style_type === 6) return { x: leftX, y: sy_top + w * 2.0 }
    return { x: leftX, y: sy_top }
  }
  // 起笔右点（右轮廓上端），切角起时为切角终点
  const startRightPoint = () => {
    if (start_style_type === 4) return { x: rightX, y: sy_top + w * 1.7 }
    if (start_style_type === 5) return { x: rightX, y: sy_top + w * 1.8 }
    if (start_style_type === 6) return { x: rightX, y: sy_top + w * 2.0 }
    if (isDecorStart) return { x: rightX, y: sy_top + start_style.decorator_len }
    return { x: rightX, y: sy_top }
  }
  // 收笔左点（左轮廓下端），切角收时为切角终点
  const endLeftPoint = () => {
    if (end_style_type === 4) return { x: leftX, y: sy_bottom - w * 1.7 }
    if (end_style_type === 5) return { x: leftX, y: sy_bottom - w * 1.8 }
    if (end_style_type === 6) return { x: leftX, y: sy_bottom - w * 2.0 }
    if (isDecorEnd) return { x: leftX, y: sy_bottom - end_style.decorator_len }
    return { x: leftX, y: sy_bottom }
  }
  // 收笔右点（右轮廓下端），棱形切角收时为主体连接点
  const endRightPoint = () => {
    if (end_style_type === 6) return { x: rightX, y: sy_bottom - w * 2.0 }
    return { x: rightX, y: sy_bottom }
  }

  // 弯笔分支：骨架弯曲（左右弯）+ 描边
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
    const sDx = w * 0.4 * sP.bend * sP.dir
    const sExt = w * 0.8 * sP.bend
    const eDx = w * 0.4 * eP.bend * -eP.dir
    const eExt = w * 0.8 * eP.bend

    const N = 20
    const pts = []
    if (isBendStart) {
      const junc_s = { x: skx, y: sky + sExt }
      const startPt = { x: skx + sDx, y: sky - w * 0.5 }
      const p0 = startPt
      const p1 = { x: skx, y: startPt.y + sDx * sP.dir }
      const p2 = { x: skx, y: junc_s.y - w * 0.3 }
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
      const junc_e = { x: skx, y: skelEnd.y - eExt }
      const endPt = { x: skx + eDx, y: skelEnd.y + w * 0.5 }
      const p0 = junc_e
      const p1 = { x: skx, y: junc_e.y + w * 0.3 }
      const p2 = { x: skx, y: endPt.y + eDx * eP.dir }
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

    if (isCutStart) {
      const sr = startRightPoint()
      pen.moveTo(sr.x, sr.y)
    } else if (isDecorStart) {
      pen.moveTo(rightX + start_style.decorator_side, sy_top)
      pen.lineTo(rightX + start_style.decorator_side, sy_top + start_style.decorator_len)
      if (start_style_type === 2) pen.quadraticBezierTo(rightX, sy_top + start_style.decorator_len, rightX, sy_top + start_style.decorator_len + start_style.decorator_radius)
      else pen.lineTo(rightX, sy_top + start_style.decorator_len)
    } else {
      pen.moveTo(bottom[0].x, bottom[0].y)
    }

    // 右轮廓（bottom 数组 = 右侧）
    if (isDecorEnd) {
      const rightBottomY = end_style_type === 2 ? sy_bottom - end_style.decorator_len - end_style.decorator_radius : sy_bottom - end_style.decorator_len
      for (let i = 1; i < bottom.length - 1; i++) pen.lineTo(bottom[i].x, bottom[i].y)
      pen.lineTo(rightX, rightBottomY)
    } else if (end_style_type === 6) {
      const bodyY = sy_bottom - w * 2.0
      for (let i = 1; i < bottom.length - 1; i++) pen.lineTo(bottom[i].x, bottom[i].y)
      pen.lineTo(rightX, bodyY)
    } else {
      for (let i = 1; i < bottom.length; i++) pen.lineTo(bottom[i].x, bottom[i].y)
    }

    // 收笔（下边缘）
    if (isCutEnd) {
      drawEndCut()
    } else if (isDecorEnd) {
      if (end_style_type === 2) {
        pen.quadraticBezierTo(rightX, sy_bottom - end_style.decorator_len, rightX + end_style.decorator_side, sy_bottom - end_style.decorator_len)
        pen.lineTo(rightX + end_style.decorator_side, sy_bottom)
        pen.lineTo(leftX - end_style.decorator_side, sy_bottom)
        pen.lineTo(leftX - end_style.decorator_side, sy_bottom - end_style.decorator_len)
        pen.quadraticBezierTo(leftX, sy_bottom - end_style.decorator_len, leftX, sy_bottom - end_style.decorator_len - end_style.decorator_radius)
      } else {
        pen.lineTo(rightX + end_style.decorator_side, sy_bottom - end_style.decorator_len)
        pen.lineTo(rightX + end_style.decorator_side, sy_bottom)
        pen.lineTo(leftX - end_style.decorator_side, sy_bottom)
        pen.lineTo(leftX - end_style.decorator_side, sy_bottom - end_style.decorator_len)
        pen.lineTo(leftX, sy_bottom - end_style.decorator_len)
      }
    } else {
      pen.lineTo(top[top.length - 1].x, top[top.length - 1].y)
    }

    // 左轮廓（top 数组 = 左侧）
    if (isDecorStart) {
      const leftTopY = start_style_type === 2 ? sy_top + start_style.decorator_len + start_style.decorator_radius : sy_top + start_style.decorator_len
      for (let i = top.length - 1; i >= 1; i--) pen.lineTo(top[i].x, top[i].y)
      pen.lineTo(leftX, leftTopY)
    } else if (start_style_type === 6) {
      for (let i = top.length - 1; i >= 1; i--) pen.lineTo(top[i].x, top[i].y)
      pen.lineTo(leftX, sy_top + w * 2.0)
    } else if (isDecorEnd || isCutEnd) {
      for (let i = top.length - 2; i >= 0; i--) pen.lineTo(top[i].x, top[i].y)
    } else {
      for (let i = top.length - 1; i >= 0; i--) pen.lineTo(top[i].x, top[i].y)
    }

    // 起笔（上边缘）
    if (isCutStart) {
      drawStartCut()
    } else if (isDecorStart) {
      if (start_style_type === 2) {
        pen.quadraticBezierTo(leftX, sy_top + start_style.decorator_len, leftX - start_style.decorator_side, sy_top + start_style.decorator_len)
        pen.lineTo(leftX - start_style.decorator_side, sy_top)
      } else {
        pen.lineTo(leftX - start_style.decorator_side, sy_top + start_style.decorator_len)
        pen.lineTo(leftX - start_style.decorator_side, sy_top)
      }
    } else {
      pen.lineTo(bottom[0].x, bottom[0].y)
    }

    pen.closePath()
    return [pen]
  }

  // === 非弯笔 ===
  if (isDecorStart || isDecorEnd) {
    // 凸笔（1/2）：装饰包裹上下边缘
    const sL = isDecorStart ? start_style.decorator_len : 0
    const sS = isDecorStart ? start_style.decorator_side : 0
    const sR = (isDecorStart && start_style_type === 2) ? start_style.decorator_radius : 0
    const eL = isDecorEnd ? end_style.decorator_len : 0
    const eS = isDecorEnd ? end_style.decorator_side : 0
    const eR = (isDecorEnd && end_style_type === 2) ? end_style.decorator_radius : 0

    // 起笔（上边缘）：凸笔右侧凸起
    if (isDecorStart) {
      pen.moveTo(rightX + sS, sy_top)
      pen.lineTo(rightX + sS, sy_top + sL)
      if (start_style_type === 2) pen.quadraticBezierTo(rightX, sy_top + sL, rightX, sy_top + sL + sR)
      else pen.lineTo(rightX, sy_top + sL)
    } else {
      const sr = startRightPoint()
      pen.moveTo(sr.x, sr.y)
    }

    // 右轮廓（下到收笔）
    if (isDecorEnd) {
      const rightBottomY = end_style_type === 2 ? sy_bottom - eL - eR : sy_bottom - eL
      pen.lineTo(rightX, rightBottomY)
    } else {
      const er = endRightPoint()
      pen.lineTo(er.x, er.y)
    }

    // 收笔（下边缘）：凸笔左右凸起
    if (isDecorEnd) {
      if (end_style_type === 2) {
        pen.quadraticBezierTo(rightX, sy_bottom - eL, rightX + eS, sy_bottom - eL)
        pen.lineTo(rightX + eS, sy_bottom)
        pen.lineTo(leftX - eS, sy_bottom)
        pen.lineTo(leftX - eS, sy_bottom - eL)
        pen.quadraticBezierTo(leftX, sy_bottom - eL, leftX, sy_bottom - eL - eR)
      } else {
        pen.lineTo(rightX + eS, sy_bottom - eL)
        pen.lineTo(rightX + eS, sy_bottom)
        pen.lineTo(leftX - eS, sy_bottom)
        pen.lineTo(leftX - eS, sy_bottom - eL)
        pen.lineTo(leftX, sy_bottom - eL)
      }
    } else {
      drawEndCut()
    }

    // 左轮廓（上到起笔）
    if (isDecorStart) {
      const leftTopY = start_style_type === 2 ? sy_top + sL + sR : sy_top + sL
      pen.lineTo(leftX, leftTopY)
    } else {
      const sl = startLeftPoint()
      pen.lineTo(sl.x, sl.y)
    }

    // 起笔（上边缘）：凸笔左侧凸起
    if (isDecorStart) {
      if (start_style_type === 2) {
        pen.quadraticBezierTo(leftX, sy_top + sL, leftX - sS, sy_top + sL)
        pen.lineTo(leftX - sS, sy_top)
      } else {
        pen.lineTo(leftX - sS, sy_top + sL)
        pen.lineTo(leftX - sS, sy_top)
      }
    } else {
      drawStartCut()
    }
    pen.closePath()
    return [pen]
  }

  // === 无凸笔：起笔/收笔都是无(0)或切角(4/5/6) ===
  const startRight = startRightPoint()
  const startLeft = startLeftPoint()
  const endRight = endRightPoint()

  pen.moveTo(startRight.x, startRight.y)
  pen.lineTo(endRight.x, endRight.y)
  if (isCutEnd) drawEndCut()
  else pen.lineTo(leftX, sy_bottom)
  pen.lineTo(startLeft.x, startLeft.y)
  if (isCutStart) drawStartCut()
  else pen.lineTo(rightX, sy_top)
  pen.closePath()
  return [pen]
}
updateGlyphByParams(params, global_params)