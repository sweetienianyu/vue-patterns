<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { compileSFC, buildPreviewHTML } from '../utils/compile.js'

const props = defineProps({
  code: { type: String, default: '' }
})
const emit = defineEmits(['status-change'])

const iframe = ref(null)
const errorMsg = ref('')

function setStatus(s) { emit('status-change', s) }

function run(source = props.code) {
  setStatus('running')
  errorMsg.value = ''
  const { code, error, styles } = compileSFC(source)
  if (error) {
    setStatus('error')
    errorMsg.value = error
    return
  }
  const html = buildPreviewHTML(code, styles)
  if (iframe.value) iframe.value.srcdoc = html
}

function onReady() { setStatus('ready') }
function onError() {
  const win = iframe.value?.contentWindow
  if (win && win.__playground_error__) {
    errorMsg.value = String(win.__playground_error__)
    setStatus('error')
  }
}

defineExpose({ run })

onMounted(() => {
  window.addEventListener('playground-ready', onReady)
  window.addEventListener('playground-error', onError)
  run(props.code)
})
onBeforeUnmount(() => {
  window.removeEventListener('playground-ready', onReady)
  window.removeEventListener('playground-error', onError)
})
</script>

<template>
  <div class="preview">
    <iframe
      v-show="!errorMsg"
      ref="iframe"
      class="preview__iframe"
      sandbox="allow-scripts allow-modals"
    ></iframe>
    <pre v-if="errorMsg" class="preview__error">{{ errorMsg }}</pre>
  </div>
</template>

<style scoped>
.preview {
  height: 100%;
  width: 100%;
  background: #fff;
  overflow: hidden;
  position: relative;
}
.preview__iframe {
  width: 100%;
  height: 100%;
  border: 0;
  background: #fff;
}
.preview__error {
  margin: 0;
  padding: 16px;
  height: 100%;
  overflow: auto;
  background: #fef2f2;
  color: #b91c1c;
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
