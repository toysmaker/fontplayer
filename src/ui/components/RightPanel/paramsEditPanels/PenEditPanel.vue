<script setup lang="ts">
/**
 * 钢笔组件参数编辑面板
 * 支持字符和字形两种编辑模式
 */

import { computed } from 'vue'
import { NInputNumber, NForm, NFormItem, NSwitch, NInput, NColorPicker, NButton, NTooltip } from 'naive-ui'
import { useI18n } from 'vue-i18n'
import { useComponentEditor } from '../composables/useComponentEditor'
import { EditStatus, IPenComponent } from '@/core/types'
import { editModeFixedBounds } from '@/features/tools/select/PenSelectTool'
import { getBound } from '@/core/utils/math'
import { roundToPrecision } from '@/utils/number'
import { toolManager } from '@/features/tools'

const { t } = useI18n()

const { selectedComponent, selectedComponentUUID, modifyComponent, editStatus } = useComponentEditor()

const handleChangeX = (x: number | null) => {
  if (x === null) return
  bakeSelectedPen({ x })
}

const handleChangeY = (y: number | null) => {
  if (y === null) return
  bakeSelectedPen({ y })
}

/**
 * 钢笔仅保留位移：改 x/y 时把所有 points 平移（dx/dy），盒 = getBound(points)。
 * 不做包围盒缩放/旋转烘焙（w/h/rotation 已移除）。
 */
const bakeSelectedPen = (overrides: { x?: number; y?: number } = {}) => {
  const comp = selectedComponent.value as any
  if (!comp || comp.type !== 'pen') {
    modifyComponent(overrides as any)
    return
  }
  const penValue = comp.value as IPenComponent
  const points = penValue?.points
  if (!Array.isArray(points) || points.length === 0) {
    modifyComponent(overrides as any)
    return
  }
  const dx = overrides.x != null ? overrides.x - (comp.x ?? 0) : 0
  const dy = overrides.y != null ? overrides.y - (comp.y ?? 0) : 0
  const nextPoints = points.map((p: any) => ({
    ...p,
    x: roundToPrecision((p.x ?? 0) + dx, 2),
    y: roundToPrecision((p.y ?? 0) + dy, 2),
  }))
  const b = getBound(nextPoints)
  modifyComponent({
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    rotation: 0,
    flipX: false,
    flipY: false,
    value: { ...penValue, points: nextPoints, contour: undefined, preview: undefined },
  } as any)
}

const handleChangeName = (name: string) => {
  modifyComponent({ name })
}

const handleChangeEditMode = (editMode: boolean) => {
  if (!selectedComponent.value?.value) return
  const currentValue = selectedComponent.value.value as IPenComponent
  const updates: Record<string, any> = {
    value: {
      ...currentValue,
      editMode,
    },
  }

  // 钢笔 points 是字形绝对坐标：退出编辑模式不再做包围盒归一化（w/h 无缩放语义）
  if (!editMode) {
    editModeFixedBounds.delete(selectedComponent.value.uuid)
  }

  modifyComponent(updates)

  // 开启编辑模式时自动切换到选择工具，使钢笔路径编辑（锚点增删、键盘编辑）立即生效
  if (editMode) {
    void toolManager.switchTool('select')
  }
}

const penFillColorDisplay = computed(() => {
  const v = (selectedComponent.value?.value as IPenComponent | undefined)?.fillColor
  return v && String(v).trim() ? v : null
})

const handleChangeFillColor = (color: string | null) => {
  if (!selectedComponent.value?.value) return
  const currentValue = selectedComponent.value.value as IPenComponent
  const trimmed = color?.trim()
  modifyComponent({
    value: {
      ...currentValue,
      fillColor: trimmed ? trimmed : undefined,
    },
  })
}

const clearPenFillColor = () => handleChangeFillColor(null)
</script>

<template>
  <div class="pen-edit-panel">
    <template v-if="selectedComponent">
      <!-- 组件名称 -->
      <div class="name-wrap">
        <div class="section-title">{{ t('panels.paramsPanel.componentName.title') }}</div>
        <n-form label-placement="left" label-width="80px">
          <n-form-item :label="t('panels.paramsPanel.componentName.label')">
            <n-input
              :value="selectedComponent.name"
              @update:value="handleChangeName"
            />
          </n-form-item>
        </n-form>
      </div>
      
      <!-- 变换（钢笔仅位移：x/y 直接平移进 points，无 w/h 缩放、无旋转） -->
      <div class="transform-wrap">
        <div class="section-title">{{ t('panels.paramsPanel.transform.title') }}</div>
        <n-form label-placement="left" label-width="80px">
          <n-form-item :label="t('panels.paramsPanel.transform.x')">
            <n-input-number
              :value="selectedComponent.x"
              :precision="1"
              @update:value="handleChangeX"
            />
          </n-form-item>
          <n-form-item :label="t('panels.paramsPanel.transform.y')">
            <n-input-number
              :value="selectedComponent.y"
              :precision="1"
              @update:value="handleChangeY"
            />
          </n-form-item>
        </n-form>
      </div>
      
      <!-- 编辑模式（字符和字形都显示） -->
      <div class="edit-mode-wrap" v-if="selectedComponent.type === 'pen'">
        <div class="section-title">{{ t('panels.paramsPanel.editMode.title') }}</div>
        <n-form label-placement="left" label-width="80px">
          <n-form-item :label="t('panels.paramsPanel.editMode.label')">
            <div class="edit-mode-control">
              <n-switch
                :value="(selectedComponent.value as IPenComponent)?.editMode"
                :disabled="!!(selectedComponent as any)?.lock"
                @update:value="handleChangeEditMode"
              />
              <n-tooltip trigger="hover" placement="right">
                <template #trigger>
                  <font-awesome-icon
                    :icon="['fas', 'circle-question']"
                    class="edit-mode-tip-icon"
                  />
                </template>
                <div class="edit-mode-tip">{{ t('panels.paramsPanel.editMode.tip') }}</div>
              </n-tooltip>
            </div>
          </n-form-item>
        </n-form>
      </div>
      
      <!-- 分色填充（默认无颜色；仅字符模式） -->
      <div class="fill-color-wrap" v-if="editStatus === EditStatus.Edit">
        <div class="section-title">{{ t('panels.paramsPanel.fillColor.title') }}</div>
        <p class="fill-color-hint">{{ t('panels.paramsPanel.fillColor.hint') }}</p>
        <n-form label-placement="left" label-width="80px">
          <n-form-item :label="t('panels.paramsPanel.fillColor.label')" :show-feedback="false">
            <div class="fill-color-row">
              <div class="params-fill-color-wrap">
                <n-color-picker
                  size="small"
                  :value="penFillColorDisplay"
                  :show-alpha="true"
                  @update:value="handleChangeFillColor"
                />
              </div>
              <n-button size="small" quaternary @click="clearPenFillColor">
                {{ t('panels.paramsPanel.fillColor.clear') }}
              </n-button>
            </div>
          </n-form-item>
        </n-form>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pen-edit-panel {
  padding: 10px;
  height: 100%;
  overflow-y: auto;

  .section-title {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 20px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--dark-4);
    color: var(--light-2);
  }
}

.edit-mode-control {
  display: flex;
  align-items: center;
  gap: 10px;
}

.edit-mode-tip-icon {
  color: var(--light-0);
  opacity: 0.7;
  cursor: help;
  font-size: 14px;
}

.edit-mode-tip-icon:hover {
  opacity: 1;
}

.edit-mode-tip {
  max-width: 260px;
  line-height: 1.5;
  font-size: 12px;
}

.fill-color-hint {
  margin: -12px 0 6px 0;
  font-size: 12px;
  color: var(--n-text-color-3);
  line-height: 1.4;
}

.fill-color-wrap {
  margin-bottom: 0;
}

.fill-color-wrap :deep(.n-form) {
  margin-bottom: 0;
}

.fill-color-wrap :deep(.n-form-item) {
  margin-bottom: 0 !important;
}

.fill-color-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: nowrap;
}

.fill-color-row :deep(.params-fill-color-wrap) {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}

.fill-color-row :deep(.params-fill-color-wrap .n-color-picker) {
  width: 28px !important;
  height: 28px !important;
  max-height: 28px;
}

.fill-color-row :deep(.params-fill-color-wrap .n-color-picker-trigger) {
  height: 100% !important;
  min-height: 0;
  box-sizing: border-box;
}

.fill-color-row :deep(.params-fill-color-wrap .n-color-picker__value) {
  display: none !important;
}

.fill-color-row :deep(.n-button.n-button--small-type) {
  flex-shrink: 0;
}
</style>
