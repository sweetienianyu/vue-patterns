<script setup>
import { ref, computed, watch } from 'vue'
import CodeEditor from './CodeEditor.vue'
import Preview from './Preview.vue'

const props = defineProps({
  concept: { type: Object, required: true },
  example: { type: Object, required: true }
})

const code = ref(props.example.code)
let originalCode = props.example.code
let lastRunCode = props.example.code
const editorKey = ref(0)
const copied = ref(false)
const showCode = ref(false)
const editing = ref(false)
const status = ref('idle')
const previewRef = ref(null)

watch(() => props.example.id, () => {
  code.value = props.example.code
  originalCode = props.example.code
  lastRunCode = props.example.code
  showCode.value = false
  editing.value = false
  editorKey.value++
})

const isDirty = computed(() => code.value !== originalCode)
const isStale = computed(() => code.value !== lastRunCode)

function reset() {
  code.value = originalCode
  runCode()
}
function copyCode() {
  navigator.clipboard?.writeText(code.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
function runCode() {
  previewRef.value?.run(code.value)
  lastRunCode = code.value
}
function onStatus(s) { status.value = s }

const statusText = computed(() => {
  if (status.value === 'error') return '出错'
  if (status.value === 'running') return '运行中'
  if (isStale.value) return '待运行'
  return '已运行'
})
</script>

<template>
  <div class="pg">
    <!-- 概念阐述 -->
    <header class="pg__article">
      <h3 class="pg__title">{{ example.title }}</h3>
      <p class="pg__desc">{{ example.desc }}</p>
    </header>

    <!-- 展示效果 -->
    <div class="pg__preview">
      <Preview ref="previewRef" :code="code" @status-change="onStatus" />
    </div>

    <!-- 操作条：<> 图标 + 状态 + run/edit/copy -->
    <div class="pg__bar">
      <button
        class="pg__icon-btn"
        :class="{ 'is-active': showCode }"
        :title="showCode ? '隐藏源码' : '查看源码'"
        @click="showCode = !showCode"
        aria-label="切换源码"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
          stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 18 22 12 16 6"></polyline>
          <polyline points="8 6 2 12 8 18"></polyline>
        </svg>
      </button>

      <span class="pg__status" :class="`is-${status}`">
        <span class="pg__dot"></span>{{ statusText }}
      </span>

      <div class="pg__actions">
        <button
          class="pg__btn pg__btn--run"
          :class="{ 'is-stale': isStale }"
          @click="runCode"
          title="运行当前代码"
        >运行</button>
        <button
          v-if="showCode"
          class="pg__btn"
          :class="{ 'is-active': editing }"
          @click="editing = !editing"
          :title="editing ? '退出编辑' : '编辑代码'"
        >{{ editing ? '完成' : '编辑' }}</button>
        <button class="pg__btn" @click="copyCode" title="复制源码">
          {{ copied ? '已复制' : '复制' }}
        </button>
        <button v-if="isDirty" class="pg__btn pg__btn--ghost" @click="reset" title="还原到原始代码">还原</button>
      </div>
    </div>

    <!-- 源代码（默认隐藏，点击 <> 展开） -->
    <div v-show="showCode" class="pg__source">
      <CodeEditor :key="editorKey" v-model="code" :readonly="!editing" />
    </div>
  </div>
</template>

<style scoped>
.pg {
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-card);
  overflow: hidden;
}

/* —— 概念阐述 —— */
.pg__article {
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--border-soft);
}
.pg__title {
  margin: 0 0 6px;
  font-family: var(--serif);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--text);
  line-height: 1.3;
}
.pg__desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.6;
}

/* —— 展示效果 —— */
.pg__preview {
  height: 260px;
  background: #fff;
  overflow: hidden;
}

/* —— 操作条 —— */
.pg__bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  height: 42px;
  border-top: 1px solid var(--border-soft);
  background: var(--bg-card);
}
.pg__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: transparent;
  border: 0;
  border-radius: 4px;
  color: var(--text-muted);
  transition: all .15s;
}
.pg__icon-btn:hover {
  color: var(--text);
  background: var(--border-soft);
}
.pg__icon-btn.is-active {
  color: var(--accent);
  background: var(--accent-soft);
}

.pg__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-soft);
  font-variant-numeric: tabular-nums;
}
.pg__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-soft);
}
.pg__status.is-ready .pg__dot { background: var(--accent); }
.pg__status.is-running .pg__dot { background: #e6a23c; }
.pg__status.is-error .pg__dot { background: #f56c6c; }
.pg__status.is-error { color: #f56c6c; }

.pg__actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
.pg__btn {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 5px 14px;
  font-size: 12px;
  line-height: 1;
  transition: all .15s;
}
.pg__btn:hover {
  color: var(--text);
  border-color: var(--text-soft);
}
.pg__btn--run {
  color: var(--accent);
  border-color: var(--accent);
  font-weight: 500;
}
.pg__btn--run:hover {
  background: var(--accent);
  color: #fff;
}
.pg__btn--run.is-stale {
  background: var(--accent);
  color: #fff;
  animation: pulse 1.6s ease-in-out infinite;
}
.pg__btn.is-active {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--accent-soft);
}
.pg__btn--ghost {
  color: var(--text-soft);
  border-style: dashed;
  padding: 5px 12px;
}
@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(66, 184, 131, 0.4); }
  50% { box-shadow: 0 0 0 4px rgba(66, 184, 131, 0); }
}

/* —— 源代码 —— */
.pg__source {
  border-top: 1px solid var(--border);
}
.pg__source :deep(.editor) {
  height: 380px;
}
</style>
