# vue-patterns

> 从真实代码库提炼的 Vue.js 高级技巧展示网站 · 每个示例都可在线编辑运行

不是 API 文档的复述，而是聚焦真实工程痛点的可运行示例：竞态取消、跨标签页同步、错误边界、性能优化、作用域化副作用管理……

## 特性

- **浏览器内 SFC 编译**：使用 `@vue/compiler-sfc` 在浏览器中实时编译 `.vue` 单文件组件，无需后端
- **在线编辑 + 运行**：每个示例都是独立的 Playground，可编辑源码并即时运行
- **Element Plus 文档风格**：左侧目录导航 + 平铺示例卡片 + `<>` 折叠源码
- **17 个高级示例**：覆盖 Composables、自定义指令、响应式工程、组件模式、Suspense、性能优化

## 示例目录

### Composables 进阶
- `useLocalStorage` · 跨标签页状态同步
- `useSharedState` · 手写 Pinia 核心
- `useInfiniteScroll` · IntersectionObserver
- `useEventListener` · 自动清理 + 任意目标

### 自定义指令实战
- `v-click-outside` · 完整实现
- `v-intersection` · 懒加载指令
- `v-repeat-click` · 长按连续触发

### 响应式工程
- `effectScope` · 作用域化副作用管理
- `customRef` · 防抖搜索 + 竞态取消
- `watchEffect + onCleanup` · 异步竞态

### 组件模式
- 递归组件 · 树形视图
- 高阶组件 · withLoading
- `keep-alive` · 缓存策略

### Suspense 与错误处理
- `async setup + Suspense` · 数据预取
- 错误边界 · onErrorCaptured

### 性能优化
- `v-memo` · 跳过大列表无关更新
- `markRaw` · 跳过响应式代理

## 技术栈

- Vue 3 (Composition API)
- Vite 5
- `@vue/compiler-sfc` 浏览器内编译

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```
## License

MIT
