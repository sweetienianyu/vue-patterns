<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  readonly: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

const textarea = ref(null)
const lineNumbers = ref(null)
const localCode = ref(props.modelValue)

watch(() => props.modelValue, (v) => {
  if (v !== localCode.value) localCode.value = v
})
watch(localCode, (v) => emit('update:modelValue', v))

const lineCount = computed(() => localCode.value.split('\n').length)
const lineNumbersText = computed(() =>
  Array.from({ length: lineCount.value }, (_, i) => i + 1).join('\n')
)

function syncScroll() {
  if (lineNumbers.value && textarea.value) {
    lineNumbers.value.scrollTop = textarea.value.scrollTop
  }
}

function handleKeydown(e) {
  if (e.key === 'Tab') {
    e.preventDefault()
    const el = e.target
    const start = el.selectionStart
    const end = el.selectionEnd
    const indent = '  '
    if (start === end) {
      localCode.value = localCode.value.slice(0, start) + indent + localCode.value.slice(end)
      nextTick(() => { el.selectionStart = el.selectionEnd = start + indent.length })
    }
  }
  if (e.key === 'Enter') {
    const el = e.target
    const start = el.selectionStart
    const lineStart = localCode.value.lastIndexOf('\n', start - 1) + 1
    const currentLine = localCode.value.slice(lineStart, start)
    const indentMatch = currentLine.match(/^\s*/)
    let indent = indentMatch ? indentMatch[0] : ''
    if (/[{[(>]\s*$/.test(currentLine)) indent += '  '
    if (indent) {
      e.preventDefault()
      localCode.value = localCode.value.slice(0, start) + '\n' + indent + localCode.value.slice(el.selectionEnd)
      nextTick(() => { el.selectionStart = el.selectionEnd = start + 1 + indent.length })
    }
  }
}

onMounted(() => syncScroll())
</script>

<template>
  <div class="editor">
    <div class="editor__body">
      <pre ref="lineNumbers" class="editor__lines" aria-hidden="true">{{ lineNumbersText }}</pre>
      <textarea
        ref="textarea"
        v-model="localCode"
        class="editor__textarea"
        :readonly="readonly"
        spellcheck="false"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        @scroll="syncScroll"
        @keydown="handleKeydown"
      />
    </div>
  </div>
</template>

<style scoped>
.editor {
  height: 100%;
  background: var(--bg-code);
  overflow: hidden;
}
.editor__body {
  display: flex;
  height: 100%;
  overflow: hidden;
}
.editor__lines {
  margin: 0;
  padding: 16px 8px 16px 16px;
  text-align: right;
  color: #5a5a5a;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.6;
  user-select: none;
  overflow: hidden;
  white-space: pre;
  min-width: 44px;
  flex-shrink: 0;
}
.editor__textarea {
  flex: 1;
  border: 0;
  outline: 0;
  resize: none;
  padding: 16px 16px 16px 8px;
  background: transparent;
  color: #e4e4e4;
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.6;
  white-space: pre;
  overflow: auto;
  tab-size: 2;
}
.editor__textarea::selection { background: rgba(66, 184, 131, 0.3); }
.editor__textarea[readonly] {
  color: #b8b8b8;
  cursor: default;
}
</style>
