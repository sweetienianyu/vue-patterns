<script setup>
defineProps({
  concepts: { type: Array, required: true },
  activeConceptId: { type: String, default: '' }
})
const emit = defineEmits(['select'])
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__inner">
      <p class="sidebar__label">目录</p>
      <ul class="sidebar__list">
        <li
          v-for="(c, i) in concepts"
          :key="c.id"
          class="sidebar__item"
          :class="{ 'is-active': c.id === activeConceptId }"
          @click="emit('select', c.id)"
        >
          <span class="sidebar__num">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="sidebar__text">{{ c.title }}</span>
        </li>
      </ul>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 220px;
  flex-shrink: 0;
  border-right: 1px solid var(--border);
  background: var(--bg);
  overflow-y: auto;
}
.sidebar__inner {
  padding: 28px 20px;
}
.sidebar__label {
  margin: 0 0 14px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--text-soft);
  font-weight: 600;
  padding: 0 10px;
}
.sidebar__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.sidebar__item {
  display: flex;
  gap: 10px;
  padding: 9px 10px;
  margin: 0 -10px;
  font-size: 14px;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 4px;
  line-height: 1.5;
  transition: color .15s, background .15s;
}
.sidebar__item:hover {
  color: var(--text);
  background: var(--border-soft);
}
.sidebar__item.is-active {
  color: var(--text);
  background: var(--accent-soft);
  font-weight: 500;
}
.sidebar__item.is-active .sidebar__num {
  color: var(--accent);
}
.sidebar__num {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--text-soft);
  flex-shrink: 0;
  padding-top: 2px;
}
.sidebar__text { flex: 1; }
</style>
