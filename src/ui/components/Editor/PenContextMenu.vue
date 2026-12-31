<script setup lang="ts">
/**
 * 钢笔锚点右键菜单（浮层）
 * 由 PenSelectTool 捕获 canvas contextmenu 后通过 penContextMenuState 驱动，
 * 显示在鼠标位置；提供「平滑（切线连续）」与「对称平滑」两个操作。
 */
import { onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { penContextMenuState, hidePenContextMenu } from '@/features/tools/penEditStatus'
import { PenSelectTool } from '@/features/tools/select/PenSelectTool'

const { t } = useI18n()

function handleSmooth(symmetric: boolean): void {
  hidePenContextMenu()
  try {
    PenSelectTool.getInstance().smoothSelectedAnchor(symmetric)
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[PenContextMenu] smooth failed:', err)
    }
  }
}

function handleAlign(axis: 'horizontal' | 'vertical'): void {
  hidePenContextMenu()
  try {
    PenSelectTool.getInstance().alignSelectedPoints(axis)
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[PenContextMenu] align failed:', err)
    }
  }
}

function handleGlobalMouseDown(): void {
  if (penContextMenuState.value.visible) {
    hidePenContextMenu()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleGlobalMouseDown)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleGlobalMouseDown)
})
</script>

<template>
  <div
    v-if="penContextMenuState.visible"
    class="pen-context-menu"
    :style="{ left: penContextMenuState.x + 'px', top: penContextMenuState.y + 'px' }"
    @mousedown.stop
  >
    <div class="pen-context-menu-item" @click="handleSmooth(false)">
      {{ t('panels.paramsPanel.penContextMenu.smooth') }}
    </div>
    <div class="pen-context-menu-item" @click="handleSmooth(true)">
      {{ t('panels.paramsPanel.penContextMenu.symmetric') }}
    </div>
    <div class="pen-context-menu-divider"></div>
    <div class="pen-context-menu-item" @click="handleAlign('horizontal')">
      {{ t('panels.paramsPanel.penContextMenu.alignHorizontal') }}
    </div>
    <div class="pen-context-menu-item" @click="handleAlign('vertical')">
      {{ t('panels.paramsPanel.penContextMenu.alignVertical') }}
    </div>
  </div>
</template>

<style scoped>
.pen-context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 160px;
  padding: 4px;
  background: var(--dark-3, #2a2f3a);
  border: 1px solid var(--dark-4, #1f232b);
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
}

.pen-context-menu-item {
  padding: 6px 12px;
  font-size: 13px;
  color: var(--light-1, #e6e6e6);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}

.pen-context-menu-item:hover {
  background: var(--primary-color, #3b82f6);
  color: #fff;
}

.pen-context-menu-divider {
  height: 1px;
  margin: 4px 6px;
  background: var(--dark-4, #1f232b);
}
</style>
