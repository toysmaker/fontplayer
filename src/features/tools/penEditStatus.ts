/**
 * 钢笔路径编辑状态（响应式）
 * 供 BottomBar 的「钢笔路径编辑提示」显示判断：
 * 钢笔创建工具（PenTool）或钢笔路径编辑（PenSelectTool，含骨架轮廓自由编辑）激活时为 true
 */

import { ref } from 'vue'

export const penPathEditingActive = ref(false)

export function setPenPathEditingActive(active: boolean): void {
  penPathEditingActive.value = active
}

/**
 * 钢笔锚点右键菜单状态（响应式）。
 * PenSelectTool 捕获 canvas 的 contextmenu 后设置此状态，
 * PenContextMenu 浮层组件据此在鼠标位置显示「平滑锚点」菜单。
 */
export interface PenContextMenuState {
  visible: boolean
  /** 屏幕坐标（clientX / clientY） */
  x: number
  y: number
}

export const penContextMenuState = ref<PenContextMenuState>({
  visible: false,
  x: 0,
  y: 0,
})

export function showPenContextMenu(x: number, y: number): void {
  penContextMenuState.value = { visible: true, x, y }
}

export function hidePenContextMenu(): void {
  penContextMenuState.value = { visible: false, x: 0, y: 0 }
}
