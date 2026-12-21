/**
 * 字形工具函数
 * 从原代码迁移的字形相关工具函数
 */

import type { ICustomGlyph, IComponent } from '../types'
import { ParameterType } from '../types'

/**
 * 字形参数：扁平数组或 `{ parameters: [...] }`（与 CustomGlyph 构造函数一致）
 */
export function parameterRowsForGlyph(
  g: ICustomGlyph,
): Array<{ type: ParameterType; name: string; value: unknown }> | undefined {
  const raw = g.parameters as unknown
  if (!raw) return undefined
  if (Array.isArray(raw)) return raw as Array<{ type: ParameterType; name: string; value: unknown }>
  const inner = (raw as { parameters?: unknown }).parameters
  if (Array.isArray(inner)) return inner as Array<{ type: ParameterType; name: string; value: unknown }>
  return undefined
}

/**
 * 获取字形的有序组件列表（包含组件本身）
 * 根据 orderedList 从 components 或 groups 中查找对应的组件
 */
export function orderedListWithItemsForGlyph(glyph: ICustomGlyph): IComponent[] {
  if (!glyph.orderedList || !Array.isArray(glyph.orderedList)) {
    return glyph.components || []
  }

  // 先建 UUID -> 组件/组 的 Map，避免 orderedList.map 里对每个 uuid 线性查找（O(n²)）
  const compMap = new Map<string, any>((glyph.components || []).map((c: any) => [c.uuid, c]))
  const groupMap = new Map<string, any>((glyph.groups || []).map((g: any) => [g.uuid, g]))

  return glyph.orderedList.map((item: { type: string; uuid: string }) => {
    if (item.type === 'group') {
      return groupMap.get(item.uuid) || null
    }
    return compMap.get(item.uuid) || null
  }).filter((item): item is IComponent => item !== null)
}
