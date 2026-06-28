import { parse, compileScript, compileTemplate, compileStyle } from '@vue/compiler-sfc'

/**
 * 在浏览器中编译单个 .vue SFC 源码，返回可在 iframe 中执行的 JS 代码字符串
 * @param {string} source SFC 源码
 * @returns {{ code: string, error: null | string, styles: string[] }}
 */
export function compileSFC(source) {
  try {
    const id = 'app'
    const { descriptor, errors } = parse(source, { filename: 'app.vue' })
    if (errors && errors.length) {
      throw new Error(errors[0].message)
    }

    // 编译 <script setup> 或 <script>
    const scriptResult = compileScript(descriptor, {
      id,
      sourceMap: false,
      inlineTemplate: false
    })

    // 编译 <template>
    let templateCode = ''
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'app.vue',
        id,
        compilerOptions: {
          bindingMetadata: scriptResult.bindings
        }
      })
      if (tpl.errors && tpl.errors.length) {
        throw new Error(typeof tpl.errors[0] === 'string' ? tpl.errors[0] : tpl.errors[0].message)
      }
      // 模板编译产物同样含 import ... from "vue"，需要替换为 CDN
      templateCode = tpl.code.replace(
        /from\s*['"]vue['"]/g,
        "from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js'"
      )
    }

    // 编译 <style scoped>（同步版本，避免 async 改动调用链）
    const styles = []
    let hasScoped = false
    for (const style of descriptor.styles) {
      if (style.scoped) hasScoped = true
      const result = compileStyle({
        source: style.content,
        filename: 'app.vue',
        id: 'data-v-' + id,
        scoped: style.scoped
      })
      if (result.errors && result.errors.length) {
        // 样式错误不致命，跳过该段
        continue
      }
      styles.push(result.code)
    }

    // 拼接成最终代码
    // 1) 把 import ... from 'vue' 替换为从 CDN 引入 Vue
    // 2) 把 export default XXX 改写为命名变量，便于附加 render
    const scriptCode = scriptResult.content
      .replace(/from\s*['"]vue['"]/g, "from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js'")
      .replace(/import\s+Vue\s+from\s*['"]vue['"]/g, "import * as Vue from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js'")
      .replace(/export\s+default\s*/, 'const __userComponent = ')

    // 将模板编译出的 render 函数附加到组件选项上
    const renderAttach = templateCode
      ? `\n;${templateCode}\n__userComponent.render = render;`
      : ''

    // 有 scoped 样式时，手动注入 __scopeId，使运行时为元素添加 data-v-app 属性
    const scopeAttach = hasScoped
      ? `\n__userComponent.__scopeId = 'data-v-${id}';`
      : ''

    const finalCode = `
${scriptCode}
${renderAttach}
${scopeAttach}
import { createApp as _createApp } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js'
const _app = _createApp(__userComponent)
_app.config.errorHandler = (err) => {
  window.__playground_error__ = (err && err.stack) ? err.stack : String(err)
  window.dispatchEvent(new Event('playground-error'))
}
_app.mount('#app')
window.__playground_ready__ = true
window.dispatchEvent(new Event('playground-ready'))
`

    return { code: finalCode, error: null, styles }
  } catch (e) {
    return { code: '', error: e.message || String(e), styles: [] }
  }
}

/**
 * 生成 iframe 的完整 HTML 文档
 * @param {string} code 编译后的 JS 代码
 * @param {string[]} styles 编译后的样式
 * @returns {string}
 */
export function buildPreviewHTML(code, styles) {
  const styleTag = styles.length
    ? `<style>${styles.join('\n')}</style>`
    : ''
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 16px; color: #2c3e50; }
  #app { min-height: 50px; }
  .__err { color: #f56c6c; font-family: monospace; white-space: pre-wrap; padding: 8px; background: #fff0f0; border-radius: 4px; }
</style>
${styleTag}
</head>
<body>
<div id="app"></div>
<script type="module">
// 静态 import 必须位于模块顶层，不能用 try/catch 包裹；
// 改用 window error / unhandledrejection 监听捕获运行时错误
window.addEventListener('error', (e) => {
  window.__playground_error__ = (e.error && e.error.stack) ? e.error.stack : (e.message || String(e))
  window.dispatchEvent(new Event('playground-error'))
})
window.addEventListener('unhandledrejection', (e) => {
  const err = e.reason
  window.__playground_error__ = (err && err.stack) ? err.stack : String(err)
  window.dispatchEvent(new Event('playground-error'))
})
${code}
</script>
</body>
</html>`
}
