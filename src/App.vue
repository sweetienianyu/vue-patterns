<script setup>
import { ref, computed } from 'vue'
import { concepts } from './examples/index.js'
import Sidebar from './components/Sidebar.vue'
import Playground from './components/Playground.vue'

const activeConceptId = ref(concepts[0].id)

const activeConcept = computed(() =>
  concepts.find(c => c.id === activeConceptId.value) || concepts[0]
)

function selectConcept(id) {
  activeConceptId.value = id
}
</script>

<template>
  <div class="layout">
    <header class="masthead">
      <h1 class="masthead__title">Vue Patterns</h1>
      <p class="masthead__tagline">
        从真实代码库提炼的高级技巧 · 每个例子都可在线编辑运行
      </p>
    </header>

    <div class="layout__body">
      <Sidebar
        :concepts="concepts"
        :active-concept-id="activeConceptId"
        @select="selectConcept"
      />
      <main class="content">
        <div class="content__inner">
          <section
            v-for="ex in activeConcept.examples"
            :key="ex.id"
            class="content__item"
          >
            <Playground :concept="activeConcept" :example="ex" />
          </section>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

/* —— 报头 —— */
.masthead {
  padding: 28px 48px 20px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.masthead__title {
  margin: 0;
  font-family: var(--serif);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text);
}
.masthead__tagline {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-muted);
  font-style: italic;
}

/* —— 主体 —— */
.layout__body {
  flex: 1;
  display: flex;
  overflow: hidden;
}
.content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
}
.content__inner {
  padding: 8px 48px 60px;
  max-width: 1100px;
}
.content__item {
  margin-bottom: 36px;
}
.content__item:last-child { margin-bottom: 0; }
</style>
