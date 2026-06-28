// Vue 高级技巧示例集
// 每个示例都聚焦一个真实工程中会遇到的痛点 / 模式 / 易错点
// 而非 API 用法的简单复述

export const concepts = [
  {
    id: 'composables',
    title: 'Composables 进阶',
    desc: '',
    examples: [
      {
        id: 'use-local-storage',
        title: 'useLocalStorage · 跨标签页状态同步',
        desc: '不只是读写 localStorage：监听 storage 事件让多个标签页实时同步同一份数据。这是无后端协作场景的常用手段，但容易忽略 SSR 安全与 JSON 序列化失败的处理。',
        code: `<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

function useLocalStorage(key, initial) {
  const value = ref(initial)
  // 1) 懒读：避免 SSR 时访问 localStorage 报错
  const read = () => {
    try { value.value = JSON.parse(localStorage.getItem(key)) ?? initial }
    catch { /* 损坏的 JSON，回退到默认值 */ }
  }
  read()
  // 2) 写入：watch 深度，对象/数组也能存
  watch(value, (v) => {
    localStorage.setItem(key, JSON.stringify(v))
  }, { deep: true })
  // 3) 跨标签页同步：storage 事件只在其它标签触发
  const onStorage = (e) => { if (e.key === key) read() }
  onMounted(() => window.addEventListener('storage', onStorage))
  onUnmounted(() => window.removeEventListener('storage', onStorage))
  return value
}

// 同一个 key，开两个标签页打开此页面，输入会互相同步
const draft = useLocalStorage('playground-draft', '在这里写字…')
</script>

<template>
  <div class="box">
    <p>编辑下面文本，<b>新开一个标签页</b>打开本示例，两边会实时同步：</p>
    <textarea v-model="draft" rows="4" />
    <p class="hint">底层：watch 写入 → storage 事件回读</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
textarea {
  width: 100%; padding: 10px; border: 1px solid #d0d7de;
  border-radius: 6px; font: inherit; resize: vertical;
}
.hint { color: #6b7280; font-size: 13px; margin-top: 8px; }
</style>`
      },
      {
        id: 'use-shared-state',
        title: 'useSharedState · 手写 Pinia 核心',
        desc: '把状态提到 composable 外部，所有调用者共享同一份 ref。这就是 Pinia / Vuex 能"跨组件共享"的根本原理。暴露 readonly 状态 + 命名式 mutation，杜绝直接修改。',
        code: `<script setup>
import { ref, readonly } from 'vue'

// 关键：_state 在函数外部，模块作用域只有一份
// 不论多少组件调用 useCounter()，都拿到同一个 ref
const _state = ref({ count: 0, history: [] })

function useCounter() {
  return {
    // 只读视图：组件无法直接 _state.value.count++
    state: readonly(_state),
    inc: () => {
      _state.value.history.push(_state.value.count)
      _state.value.count++
    },
    dec: () => {
      if (_state.value.count <= 0) return
      _state.value.history.push(_state.value.count)
      _state.value.count--
    },
    undo: () => {
      const last = _state.value.history.pop()
      if (last !== undefined) _state.value.count = last
    }
  }
}

// 两个子组件，各自调用 useCounter —— 共享同一份状态
const Display = {
  setup() {
    const { state } = useCounter()
    return { state }
  },
  template: '<div class="card">显示器：count = <b>{{ state.count }}</b>，历史 {{ state.history.length }} 步</div>'
}
const Controls = {
  setup() {
    const { inc, dec, undo } = useCounter()
    return { inc, dec, undo }
  },
  template: \`
    <div class="card">
      控制器：
      <button @click="dec">−</button>
      <button @click="inc">+</button>
      <button @click="undo">撤销</button>
    </div>
  \`
}

const { state, inc, undo } = useCounter()
</script>

<template>
  <div class="box">
    <p>根组件 count = <b>{{ state.count }}</b></p>
    <Display />
    <Controls />
    <p class="hint">三个组件实例共享同一份 _state，任一处操作其余自动更新</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.card {
  margin: 8px 0; padding: 12px; background: #f6f8fa;
  border-radius: 6px; font-size: 14px;
}
button { padding: 4px 12px; margin-right: 6px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      },
      {
        id: 'use-infinite-scroll',
        title: 'useInfiniteScroll · IntersectionObserver',
        desc: '不用 scroll 事件 + 高度计算，用 IntersectionObserver 监听底部哨兵元素进入视口。加载中防止重复触发，卸载时断开观察。这是现代列表加载的标准做法。',
        code: `<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

function useInfiniteScroll(fetchPage) {
  const items = ref([])
  const loading = ref(false)
  const page = ref(0)
  let sentinel = null
  let observer = null

  const load = async () => {
    if (loading.value) return          // 关键：防止重复触发
    loading.value = true
    const newItems = await fetchPage(page.value)
    items.value.push(...newItems)
    page.value++
    loading.value = false
  }

  onMounted(() => {
    observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) load()
    }, { rootMargin: '80px' })          // 提前 80px 触发，体验更顺
    sentinel = document.getElementById('sentinel')
    if (sentinel) observer.observe(sentinel)
    load()                              // 首屏直接加载
  })
  onUnmounted(() => observer?.disconnect())

  return { items, loading }
}

// 模拟分页接口
const { items, loading } = useInfiniteScroll(async (p) => {
  await new Promise(r => setTimeout(r, 400))
  return Array.from({ length: 8 }, (_, i) => \`Item \${p * 8 + i + 1}\`)
})
</script>

<template>
  <div class="box">
    <div class="list">
      <div v-for="item in items" :key="item" class="row">{{ item }}</div>
    </div>
    <div id="sentinel" class="sentinel">
      <span v-if="loading">加载中…</span>
      <span v-else>↓ 滚动到底部加载更多</span>
    </div>
  </div>
</template>

<style scoped>
.box { padding: 16px; max-height: 320px; overflow-y: auto; }
.list { display: flex; flex-direction: column; gap: 6px; }
.row {
  padding: 10px 14px; background: #f6f8fa; border-radius: 6px;
  font-size: 14px;
}
.sentinel { text-align: center; padding: 16px; color: #6b7280; font-size: 13px; }
</style>`
      },
      {
        id: 'use-event-listener',
        title: 'useEventListener · 自动清理 + 任意目标',
        desc: '一个能监听 window / document / 元素 ref / 普通元素的通用 hook。关键在于 onScopeDispose —— 不依赖 onUnmounted，在 effectScope 中也能正确清理。',
        code: `<script setup>
import { ref, onScopeDispose } from 'vue'

// 通用事件监听：target 可以是 Window / Document / HTMLElement / ref
function useEventListener(target, event, handler, options) {
  const el = target && 'value' in target ? target.value : target
  if (!el || !el.addEventListener) return
  el.addEventListener(event, handler, options)
  // 用 onScopeDispose 而非 onUnmounted：在 effectScope 中也生效
  onScopeDispose(() => el.removeEventListener(event, handler, options))
}

// 案例 1：键盘组合键
const lastKey = ref('—')
useEventListener(window, 'keydown', (e) => {
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault()
    lastKey.value = 'Ctrl/Cmd + ' + e.key.toUpperCase()
  }
})

// 案例 2：点击坐标
const clicks = ref(0)
useEventListener(document, 'click', () => clicks.value++)
</script>

<template>
  <div class="box">
    <p>按下 <kbd>Ctrl/⌘</kbd> + 任意键：</p>
    <p class="big">{{ lastKey }}</p>
    <p>页面点击次数：<b>{{ clicks }}</b></p>
    <p class="hint">事件监听器随组件卸载自动移除，无需手动清理</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
kbd {
  background: #f6f8fa; border: 1px solid #d0d7de; border-radius: 4px;
  padding: 2px 6px; font-family: monospace; font-size: 13px;
}
.big { font-size: 22px; font-weight: 600; color: #42b883; margin: 8px 0; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      }
    ]
  },

  {
    id: 'directives',
    title: '自定义指令实战',
    desc: '',
    examples: [
      {
        id: 'v-click-outside',
        title: 'v-click-outside · 完整实现',
        desc: '下拉菜单、Popover 的标配。这个实现处理了三个常见坑：capture 阶段判断（避免冒泡竞态）、排除指定元素（点击触发按钮不应关闭）、SSR 安全检查。',
        code: `<script setup>
import { ref } from 'vue'

const vClickOutside = {
  beforeMount(el, binding) {
    // SSR 安全：document 可能不存在
    if (typeof document === 'undefined') return
    el._clickOutside = (event) => {
      // 点击元素本身 → 不触发
      if (el === event.target || el.contains(event.target)) return
      // 排除指定元素（如触发按钮）：通过 .exclude 选择器
      if (binding.arg) {
        const exclude = document.querySelector(binding.arg)
        if (exclude && (exclude === event.target || exclude.contains(event.target))) return
      }
      binding.value(event)
    }
    // capture：在事件捕获阶段判断，避免子组件 stopPropagation 导致失效
    document.addEventListener('click', el._clickOutside, true)
  },
  unmounted(el) {
    if (el._clickOutside) {
      document.removeEventListener('click', el._clickOutside, true)
    }
  }
}

const open = ref(false)
const close = () => { open.value = false }
</script>

<template>
  <div class="box">
    <p>点击按钮打开菜单，点击菜单外任意位置关闭：</p>
    <div class="wrap">
      <button id="trigger" @click="open = !open">菜单 ▾</button>
      <div v-if="open" v-click-outside:trigger="close" class="menu">
        <div class="item">编辑</div>
        <div class="item">复制</div>
        <div class="item">删除</div>
      </div>
    </div>
    <p class="hint">v-click-outside:trigger 通过 arg 排除触发按钮，避免点击按钮立刻关闭</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.wrap { position: relative; display: inline-block; }
button { padding: 6px 14px; }
.menu {
  position: absolute; top: 100%; left: 0; margin-top: 4px;
  background: #fff; border: 1px solid #d0d7de; border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,.08); min-width: 120px; z-index: 10;
}
.item { padding: 8px 14px; cursor: pointer; font-size: 14px; }
.item:hover { background: #f6f8fa; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      },
      {
        id: 'v-intersection',
        title: 'v-intersection · 懒加载指令',
        desc: '把 IntersectionObserver 封装成指令，元素进入视口时触发回调。图片懒加载、滚动触发动画、数据上报都用得上。指令形式比 composable 更声明式。',
        code: `<script setup>
import { ref } from 'vue'

const vIntersection = {
  mounted(el, binding) {
    const once = binding.modifiers.once
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          binding.value(entry)
          if (once) io.unobserve(el)   // once 修饰符：只触发一次
        }
      })
    }, { threshold: 0.5 })             // 50% 进入视口才触发
    io.observe(el)
    el._io = io
  },
  unmounted(el) { el._io?.disconnect() }
}

// 案例：图片懒加载 + 进入视口淡入
const images = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  src: \`https://picsum.photos/seed/\${i}/200/120\`,
  loaded: false,
  visible: false
}))

function onIntersect(entry, item) {
  if (entry.isIntersecting) item.loaded = true
}
</script>

<template>
  <div class="box">
    <p>向下滚动，图片进入视口时才加载：</p>
    <div class="scroll">
      <div
        v-for="img in images"
        :key="img.id"
        v-intersection.once="(e) => onIntersect(e, img)"
        class="cell"
      >
        <img v-if="img.loaded" :src="img.src" />
        <div v-else class="placeholder">加载中…</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.scroll { height: 260px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px; }
.cell { height: 130px; margin-bottom: 8px; background: #f6f8fa; border-radius: 4px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.cell img { width: 100%; height: 100%; object-fit: cover; }
.placeholder { color: #9ca3af; font-size: 13px; }
</style>`
      },
      {
        id: 'v-repeat-click',
        title: 'v-repeat-click · 长按连续触发',
        desc: '数字输入框步进器、游戏按键的常见交互：按住按钮持续触发，越按越快。难点在于加速曲线与鼠标移出/松开的可靠清理。',
        code: `<script setup>
import { ref } from 'vue'

const vRepeatClick = {
  beforeMount(el, binding) {
    if (typeof binding.value !== 'function') return
    let timer = null
    let interval = 500                              // 初始 500ms 一次

    const trigger = () => {
      binding.value()
      interval = Math.max(50, interval * 0.85)      // 加速：每次 ×0.85，最快 50ms
      timer = setTimeout(trigger, interval)
    }

    const start = (e) => {
      e.preventDefault()
      interval = 500
      binding.value()                               // 立即触发一次
      timer = setTimeout(trigger, interval)
    }
    const stop = () => {
      clearTimeout(timer)
      timer = null
    }

    el.addEventListener('mousedown', start)
    el.addEventListener('mouseup', stop)
    el.addEventListener('mouseleave', stop)
    el.addEventListener('touchstart', start, { passive: false })
    el.addEventListener('touchend', stop)
    el._cleanup = () => {
      el.removeEventListener('mousedown', start)
      el.removeEventListener('mouseup', stop)
      el.removeEventListener('mouseleave', stop)
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchend', stop)
    }
  },
  unmounted(el) { el._cleanup?.() }
}

const value = ref(10)
</script>

<template>
  <div class="box">
    <p>按住 − 或 + 按钮，会持续触发并加速：</p>
    <div class="stepper">
      <button v-repeat-click="() => value--">−</button>
      <input :value="value" readonly />
      <button v-repeat-click="() => value++">+</button>
    </div>
    <p class="hint">应用：数字步进器、音量调节、游戏长按</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.stepper { display: inline-flex; align-items: center; gap: 8px; }
.stepper button {
  width: 40px; height: 40px; font-size: 18px;
  border: 1px solid #d0d7de; background: #fff; border-radius: 6px;
  user-select: none;
}
.stepper button:active { background: #f6f8fa; }
.stepper input {
  width: 80px; height: 40px; text-align: center; font-size: 16px;
  border: 1px solid #d0d7de; border-radius: 6px;
}
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      }
    ]
  },

  {
    id: 'reactivity',
    title: '响应式工程',
    desc: '',
    examples: [
      {
        id: 'effect-scope',
        title: 'effectScope · 作用域化副作用管理',
        desc: 'watch / computed 创建的副作用会跟随组件生命周期。但当你写一个跨组件的 composable（如全局事件总线、WebSocket 连接）时，需要手动控制这些副作用的启停。effectScope 就是为此而生。',
        code: `<script setup>
import { ref, watchEffect, effectScope, onUnmounted } from 'vue'

// 一个"可暂停"的全局副作用集合
function useSharedTicker() {
  const scope = effectScope()
  const tick = ref(0)
  const logs = ref([])

  scope.run(() => {
    // 这些 watchEffect 都被注册到 scope 上
    watchEffect(() => {
      logs.value.push(\`tick \${tick.value} @ \${new Date().toLocaleTimeString()}\`)
      if (logs.value.length > 6) logs.value.shift()
    })
  })

  let timer = setInterval(() => tick.value++, 1000)

  // 暂停：停止所有 effect，但保留状态
  const pause = () => scope.stop()
  // 恢复：需要重新创建 scope（stop 后不可复用）
  const resume = () => {
    scope.run(() => {
      watchEffect(() => {
        logs.value.push(\`tick \${tick.value} @ \${new Date().toLocaleTimeString()}\`)
        if (logs.value.length > 6) logs.value.shift()
      })
    })
  }

  onUnmounted(() => {
    clearInterval(timer)
    scope.stop()
  })

  return { tick, logs, pause, resume }
}

const { tick, logs, pause, resume } = useSharedTicker()
const paused = ref(false)
function toggle() {
  paused.value ? resume() : pause()
  paused.value = !paused.value
}
</script>

<template>
  <div class="box">
    <p>tick = <b>{{ tick }}</b></p>
    <button @click="toggle">{{ paused ? '恢复' : '暂停' }}</button>
    <ul>
      <li v-for="(log, i) in logs" :key="i">{{ log }}</li>
    </ul>
    <p class="hint">effectScope 让一组 watch/computed 可以整体启停，不必逐个管理</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
button { padding: 6px 16px; }
ul { font-family: monospace; font-size: 12px; color: #6b7280; padding-left: 18px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      },
      {
        id: 'custom-ref-race',
        title: 'customRef · 防抖搜索 + 竞态取消',
        desc: '搜索框防抖只是第一层：如果用户在请求返回前又输入了，旧请求的响应可能覆盖新请求的结果（竞态）。用 customRef 配合 AbortController 一并解决。',
        code: `<script setup>
import { customRef, ref } from 'vue'

// 防抖 + 竞态安全的搜索 ref
function useSearchRef(fetcher, delay = 400) {
  let timer
  let abortController = null                  // 当前请求的 AbortController
  return customRef((track, trigger) => ({
    get() { track(); return value },
    set(newVal) {
      clearTimeout(timer)
      // 取消上一个在途请求
      if (abortController) abortController.abort()
      timer = setTimeout(async () => {
        value = newVal
        trigger()                             // 触发 UI 更新 keyword
        // 发起新请求
        abortController = new AbortController()
        try {
          const res = await fetcher(newVal, abortController.signal)
          result.value = res
        } catch (e) {
          if (e.name !== 'AbortError') result.value = []
        }
      }, delay)
    }
  }))
}

let value = ''
const result = ref([])

// 模拟搜索 API
const keyword = useSearchRef(async (q, signal) => {
  if (!q) return []
  await new Promise((r, rej) => {
    const t = setTimeout(r, 600 + Math.random() * 400)
    signal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('','AbortError')) })
  })
  return Array.from({ length: 5 }, (_, i) => \`\${q} - 结果 \${i + 1}\`)
})
</script>

<template>
  <div class="box">
    <input
      :value="keyword"
      @input="keyword = $event.target.value"
      placeholder="快速输入测试防抖 + 竞态…"
    />
    <ul v-if="result.length">
      <li v-for="r in result" :key="r">{{ r }}</li>
    </ul>
    <p v-else class="hint">快速连续输入，只有最后一次请求的结果会显示</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
input { width: 100%; padding: 8px; border: 1px solid #d0d7de; border-radius: 6px; }
ul { font-size: 13px; color: #42b883; padding-left: 18px; }
.hint { color: #6b7280; font-size: 13px; }
</style>`
      },
      {
        id: 'watch-cleanup',
        title: 'watchEffect + onCleanup · 异步竞态',
        desc: '官方推荐的处理异步副作用竞态的方式：onCleanup 注册的回调会在下一次 effect 重新执行前调用。比手动管理 AbortController 更简洁，且能保证清理时机正确。',
        code: `<script setup>
import { ref, watchEffect } from 'vue'

const userId = ref(1)
const data = ref(null)
const loading = ref(false)
const stale = ref(false)          // 是否出现过竞态

// onCleanup 是 watchEffect 的第三参数，下次 effect 重跑前自动调用
watchEffect(async (onCleanup) => {
  const id = userId.value
  loading.value = true
  data.value = null

  // 模拟可取消的请求
  let cancelled = false
  const timer = setTimeout(() => {
    if (cancelled) {
      stale.value = true
      return
    }
    data.value = { id, name: \`用户 \${id}\`, fetchedAt: Date.now() }
    loading.value = false
  }, 800)

  // 注册清理函数：userId 变化时，旧请求标记为 cancelled
  onCleanup(() => {
    cancelled = true
    clearTimeout(timer)
  })
})
</script>

<template>
  <div class="box">
    <p>当前用户 ID：<b>{{ userId }}</b></p>
    <button @click="userId++">切换到下一个用户</button>
    <p v-if="loading">加载中…</p>
    <div v-else-if="data">
      <p>姓名：{{ data.name }}</p>
      <p class="hint">获取时间：{{ new Date(data.fetchedAt).toLocaleTimeString() }}</p>
    </div>
    <p v-if="stale" class="warn">↑ 快速切换时，旧请求被取消，未覆盖新数据</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
button { padding: 6px 16px; }
.hint { color: #6b7280; font-size: 13px; }
.warn { color: #e6a23c; font-size: 13px; }
</style>`
      }
    ]
  },

  {
    id: 'patterns',
    title: '组件模式',
    desc: '',
    examples: [
      {
        id: 'recursive-tree',
        title: '递归组件 · 树形视图',
        desc: '组件在 template 中引用自身即可递归。关键在于 name 属性（用于自引用）和终止条件。文件树、评论嵌套、组织架构都靠这个模式。',
        code: `<script setup>
import { ref } from 'vue'

// 递归组件：必须显式声明 name 才能在 template 中自引用
const TreeNode = {
  name: 'TreeNode',
  props: ['node', 'depth'],
  template: \`
    <div>
      <div class="row" :style="{ paddingLeft: depth * 16 + 'px' }">
        <span class="icon">{{ node.children?.length ? '▾' : '·' }}</span>
        {{ node.label }}
      </div>
      <TreeNode
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :depth="depth + 1"
      />
    </div>
  \`
}

const tree = ref({
  id: 1, label: 'src',
  children: [
    { id: 2, label: 'main.js' },
    { id: 3, label: 'components',
      children: [
        { id: 4, label: 'TreeNode.vue' },
        { id: 5, label: 'Sidebar.vue' }
      ]
    },
    { id: 6, label: 'utils',
      children: [
        { id: 7, label: 'compile.js',
          children: [ { id: 8, label: 'helpers.js' } ]
        }
      ]
    }
  ]
})
</script>

<template>
  <div class="box">
    <p>递归渲染任意深度的树形结构：</p>
    <TreeNode :node="tree" :depth="0" />
    <p class="hint">组件通过 name 自引用自身，无层数上限</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; font-family: monospace; font-size: 13px; }
.row { padding: 4px 0; }
.icon { display: inline-block; width: 16px; color: #6b7280; }
.hint { font-family: -apple-system, sans-serif; color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      },
      {
        id: 'hoc-pattern',
        title: '高阶组件 · withLoading',
        desc: 'Vue 中 HOC 不像 React 那么主流，但在"为已有组件统一添加 loading/error 边界"时仍然好用。本质是一个返回新组件的函数，透传 props 与 slots。',
        code: `<script setup>
import { ref, h, defineComponent, onMounted } from 'vue'

// 原始组件：纯展示用户信息
const UserCard = defineComponent({
  props: ['user'],
  template: '<div class="card">姓名：{{ user.name }} / 邮箱：{{ user.email }}</div>'
})

// HOC：为任意组件添加 loading + error 状态
function withLoading(Wrapped, fetcher) {
  return defineComponent({
    name: 'WithLoading',
    props: ['id'],
    setup(props) {
      const loading = ref(true)
      const error = ref(null)
      const data = ref(null)

      const load = async () => {
        loading.value = true
        error.value = null
        try {
          data.value = await fetcher(props.id)
        } catch (e) {
          error.value = e.message
        } finally {
          loading.value = false
        }
      }
      onMounted(load)

      return () => {
        if (loading.value) return h('div', { class: 'state' }, '加载中…')
        if (error.value) return h('div', { class: 'state err' }, '错误：' + error.value)
        return h(Wrapped, { user: data.value })
      }
    }
  })
}

const EnhancedUserCard = withLoading(
  UserCard,
  async (id) => {
    await new Promise(r => setTimeout(r, 600))
    return { name: '张三', email: 'zhangsan@example.com' }
  }
)
</script>

<template>
  <div class="box">
    <p>HOC 包装后的组件自动具备加载/错误状态：</p>
    <EnhancedUserCard :id="1" />
    <p class="hint">withLoading 可复用于任何需要异步数据的组件，不必每个组件都写一遍</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.card, .state { padding: 12px; border-radius: 6px; margin: 8px 0; }
.card { background: #f0fdf4; border: 1px solid #bbf7d0; }
.state { background: #f6f8fa; color: #6b7280; }
.state.err { background: #fef2f2; color: #dc2626; }
.hint { color: #6b7280; font-size: 13px; margin-top: 8px; }
</style>`
      },
      {
        id: 'keep-alive-cache',
        title: 'keep-alive · 缓存策略',
        desc: '动态组件切换时 keep-alive 能保留状态，但全部缓存会吃内存。用 include 精确控制缓存哪些组件，配合 onActivated/onDeactivated 在缓存命中时刷新数据。',
        code: `<script setup>
import { ref, defineComponent, onActivated, onMounted } from 'vue'

// 三个标签页组件，各自有独立状态
const TabA = defineComponent({
  setup() {
    const count = ref(0)
    const mountTime = ref(Date.now())
    let activatedCount = 0
    onActivated(() => {
      activatedCount++
      console.log('A activated', activatedCount)
    })
    return { count, mountTime }
  },
  template: '<div class="tab"><p>Tab A（被缓存）</p><p>计数：{{ count }} <button @click="count++">+1</button></p><p class="hint">挂载时间：{{ new Date(mountTime).toLocaleTimeString() }} · 切换回来计数不丢</p></div>'
})
const TabB = defineComponent({
  setup() { return { text: ref('') } },
  template: '<div class="tab"><p>Tab B（被缓存）</p><input v-model="text" placeholder="输入后切换再切回，内容保留" /></div>'
})
const TabC = defineComponent({
  setup() { return { time: ref(Date.now()) } },
  template: '<div class="tab"><p>Tab C（不缓存）</p><p class="hint">每次切换都重新创建，时间戳会变：{{ new Date(time).toLocaleTimeString() }}</p></div>'
})

const current = ref('A')
const tabs = { A: TabA, B: TabB, C: TabC }
// 只缓存 A 和 B，C 不缓存
const cached = ref(['A', 'B'])
</script>

<template>
  <div class="box">
    <div class="nav">
      <button v-for="name in ['A','B','C']" :key="name"
        :class="{ active: current === name }"
        @click="current = name">Tab {{ name }}</button>
    </div>
    <keep-alive :include="cached">
      <component :is="tabs[current]" />
    </keep-alive>
    <p class="hint">A/B 被缓存（include 控制），C 不缓存。在 A/B 里改数据再切换回来，状态保留</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.nav { display: flex; gap: 4px; margin-bottom: 12px; }
.nav button { padding: 6px 14px; border: 1px solid #d0d7de; background: #fff; border-radius: 6px; }
.nav button.active { background: #42b883; color: #fff; border-color: #42b883; }
.tab { padding: 12px; background: #f6f8fa; border-radius: 6px; }
.tab input { width: 100%; padding: 6px; border: 1px solid #d0d7de; border-radius: 4px; margin-top: 6px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      }
    ]
  },

  {
    id: 'suspense',
    title: 'Suspense 与错误处理',
    desc: '',
    examples: [
      {
        id: 'async-setup',
        title: 'async setup + Suspense · 数据预取',
        desc: '在 setup 中直接 await 异步操作，组件会暂停渲染直到完成。Suspense 在等待期间显示 fallback。这比 onMounted + loading 状态更声明式，但要警惕：async 组件不能作为根组件，需用 Suspense 包裹。',
        code: `<script setup>
import { ref, defineComponent } from 'vue'

// 异步组件：setup 是 async 的
const AsyncUser = defineComponent({
  async setup() {
    // 直接 await，组件会暂停
    await new Promise(r => setTimeout(r, 800))
    const res = await fetch('https://jsonplaceholder.typicode.com/users/1').then(r => r.json())
    return { user: res }
  },
  template: '<div class="card">异步加载完成：{{ user.name }} ({{ user.email }})</div>'
})

// 手动重载 key
const reloadKey = ref(0)
</script>

<template>
  <div class="box">
    <p>根组件渲染一个 Suspense 边界，包裹异步子组件：</p>
    <Suspense :key="reloadKey">
      <template #default>
        <AsyncUser />
      </template>
      <template #fallback>
        <div class="card loading"> Suspense fallback：加载中…（800ms+） </div>
      </template>
    </Suspense>
    <button @click="reloadKey++">重新加载</button>
    <p class="hint">async setup 让"等数据再渲染"变成声明式，省去手写 loading 状态</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.card { padding: 14px; border-radius: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; }
.card.loading { background: #f6f8fa; color: #6b7280; border-color: #e5e7eb; }
button { padding: 6px 16px; margin-top: 8px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 8px; }
</style>`
      },
      {
        id: 'error-boundary',
        title: '错误边界 · onErrorCaptured',
        desc: 'Vue 默认渲染错误会让整个应用白屏。用 onErrorCaptured 捕获子树错误并渲染降级 UI，避免局部错误拖垮全局。return false 可阻止错误继续冒泡。',
        code: `<script setup>
import { ref, onErrorCaptured, h, defineComponent } from 'vue'

// 错误边界组件
const ErrorBoundary = defineComponent({
  setup(_, { slots }) {
    const error = ref(null)
    onErrorCaptured((err) => {
      error.value = err.message
      return false                    // 阻止向更上层冒泡
    })
    return () => error.value
      ? h('div', { class: 'fallback' }, [
          h('p', { class: 'err-title' }, '⚠ 子组件渲染失败'),
          h('p', { class: 'err-msg' }, error.value),
          h('button', { onClick: () => { error.value = null } }, '重试')
        ])
      : slots.default?.()
  }
})

// 一个会抛错的子组件（条件触发）
const Buggy = defineComponent({
  props: ['shouldThrow'],
  setup(props) {
    if (props.shouldThrow) {
      throw new Error('Buggy 组件主动抛出：模拟渲染期错误')
    }
    return () => h('div', { class: 'ok' }, 'Buggy 正常渲染中')
  }
})

const trigger = ref(false)
</script>

<template>
  <div class="box">
    <p>点击按钮让子组件在渲染时抛错，错误边界会捕获并降级：</p>
    <ErrorBoundary>
      <Buggy :should-throw="trigger" />
    </ErrorBoundary>
    <button @click="trigger = true">触发错误</button>
    <p class="hint">onErrorCaptured 捕获子树错误，return false 阻止冒泡，避免白屏</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.ok, .fallback { padding: 14px; border-radius: 6px; margin: 8px 0; }
.ok { background: #f0fdf4; border: 1px solid #bbf7d0; }
.fallback { background: #fef2f2; border: 1px solid #fecaca; }
.err-title { margin: 0 0 4px; color: #dc2626; font-weight: 600; }
.err-msg { margin: 0; font-family: monospace; font-size: 12px; color: #991b1b; }
button { padding: 6px 16px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 8px; }
</style>`
      }
    ]
  },

  {
    id: 'performance',
    title: '性能优化',
    desc: '',
    examples: [
      {
        id: 'v-memo-table',
        title: 'v-memo · 跳过大列表无关更新',
        desc: 'v-memo 不是"加速 list"，而是"跳过子树 patch"。当某个无关响应式数据变化时，列表项不该重渲染。下方计数器变化时，未选中的行完全跳过 diff —— 用渲染次数计数器证明。',
        code: `<script setup>
import { ref, onUpdated } from 'vue'

const renderCounts = ref({})            // 记录每行渲染次数
const selected = ref(-1)
const unrelated = ref(0)                // 与列表无关的状态
const patchCount = ref(0)

onUpdated(() => patchCount.value++)

const rows = Array.from({ length: 50 }, (_, i) => ({
  id: i,
  name: \`Row \${i + 1}\`,
  get renders() { return renderCounts.value[i] || 0 }
}))

function markRender(id) {
  renderCounts.value[id] = (renderCounts.value[id] || 0) + 1
}
</script>

<template>
  <div class="box">
    <div class="ctrl">
      <span>无关状态：{{ unrelated }}</span>
      <button @click="unrelated++">+1 无关状态</button>
      <span class="sep">|</span>
      <span>总 patch 次数：{{ patchCount }}</span>
    </div>
    <div class="list">
      <!-- v-memo 依赖 [选中状态]：unrelated 变化时，未选中行跳过 patch -->
      <div
        v-for="row in rows"
        :key="row.id"
        v-memo="[row.id === selected]"
        :class="{ row: true, active: row.id === selected }"
        @click="selected = row.id; markRender(row.id)"
      >
        {{ row.name }} <small>渲染 {{ row.renders }} 次</small>
      </div>
    </div>
    <p class="hint">点击不同行 → "无关状态" +1 → 只有选中的行渲染次数增加，其余不变</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
.ctrl { margin-bottom: 12px; font-size: 13px; }
.ctrl button { padding: 4px 10px; margin: 0 8px; }
.sep { color: #d0d7de; margin: 0 8px; }
.list { max-height: 240px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 6px; }
.row { padding: 6px 12px; cursor: pointer; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
.row.active { background: #42b883; color: #fff; }
.row small { color: #9ca3af; float: right; }
.row.active small { color: rgba(255,255,255,.7); }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      },
      {
        id: 'markraw-large-data',
        title: 'markRaw · 跳过响应式代理',
        desc: '响应式代理对大对象（图表数据、配置表、只读列表）是纯开销。markRaw 标记对象永不代理，直接引用原对象。下方对比 10k 条数据的代理与非代理初始化耗时。',
        code: `<script setup>
import { ref, markRaw, reactive, onMounted } from 'vue'

const log = ref([])

function time(label, fn) {
  const t = performance.now()
  fn()
  log.value.unshift(\`\${label}: \${(performance.now() - t).toFixed(1)}ms\`)
}

function genData() {
  return Array.from({ length: 10000 }, (_, i) => ({
    id: i, value: Math.random(), label: 'item-' + i
  }))
}

// reactive：每个对象、每层属性都会被代理
let reactiveData = null
// markRaw：原对象直接存入，跳过所有代理
let rawPinnedData = null

function benchReactive() {
  time('reactive(10k)', () => { reactiveData = reactive(genData()) })
}
function benchMarkRaw() {
  time('markRaw(10k)', () => { rawPinnedData = markRaw(genData()) })
}
function benchPlain() {
  time('plain(10k)', () => { genData() })
}

onMounted(() => { benchPlain(); benchReactive(); benchMarkRaw() })
</script>

<template>
  <div class="box">
    <p>10000 条数据的初始化耗时对比：</p>
    <ul>
      <li v-for="(item, i) in log" :key="i" :class="{ slow: item.includes('reactive') }">{{ item }}</li>
    </ul>
    <button @click="benchReactive">重测 reactive</button>
    <button @click="benchMarkRaw">重测 markRaw</button>
    <p class="hint">只读/大数据用 markRaw，可避免深层代理的开销。适合图表 dataset、配置表、地理数据等</p>
  </div>
</template>

<style scoped>
.box { padding: 16px; }
ul { font-family: monospace; font-size: 13px; padding-left: 18px; }
li.slow { color: #dc2626; }
button { padding: 4px 12px; margin-right: 8px; margin-top: 8px; }
.hint { color: #6b7280; font-size: 13px; margin-top: 12px; }
</style>`
      }
    ]
  }
]

export const defaultExample = concepts[0].examples[0]
