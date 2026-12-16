<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getMissedDeadlines } from '../../api/stats'
import { PRIORITY_LABEL, STATUS_LABEL } from '../../utils/status'
import { formatDate } from '../../utils/format'
import Pagination from '../../components/Pagination.vue'

const router = useRouter()

const deadlines = ref([])
const loading = ref(true)
const error = ref('')
const agentFilter = ref('all')
const sortOrder = ref('newest')
const searchQuery = ref('')
const page = ref(1)
const pageSize = ref(10)

const agents = computed(() => {
  const map = new Map()
  for (const item of deadlines.value) {
    if (!map.has(item.agent_id)) map.set(item.agent_id, item.agent_name)
  }
  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

const filteredDeadlines = computed(() => {
  let list = [...deadlines.value]
  if (agentFilter.value !== 'all') {
    list = list.filter((item) => String(item.agent_id) === String(agentFilter.value))
  }

  const query = searchQuery.value.trim().toLowerCase()
  if (query) {
    list = list.filter(
      (item) =>
        (item.subject || '').toLowerCase().includes(query) ||
        (item.agent_name || '').toLowerCase().includes(query) ||
        (item.current_agent_name || '').toLowerCase().includes(query)
    )
  }

  list.sort((a, b) => {
    const diff = new Date(b.missed_at) - new Date(a.missed_at)
    return sortOrder.value === 'newest' ? diff : -diff
  })
  return list
})

const pagedDeadlines = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredDeadlines.value.slice(start, start + pageSize.value)
})

watch([agentFilter, sortOrder, searchQuery], () => {
  page.value = 1
})

watch(
  () => filteredDeadlines.value.length,
  (length) => {
    const maxPage = Math.max(1, Math.ceil(length / pageSize.value))
    if (page.value > maxPage) page.value = maxPage
  }
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    deadlines.value = await getMissedDeadlines()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load missed deadlines'
  } finally {
    loading.value = false
  }
}

function openTicket(id) {
  router.push(`/tickets/${id}`)
}

function openAgent(id) {
  router.push(`/users/${id}`)
}

onMounted(load)
</script>

<template>
  <section class="card feedback-view missed-deadlines-view">
    <div class="card-head">
      <div>
        <h2>Missed deadlines</h2>
        <p class="muted small">Agents who did not complete an assigned ticket before its deadline.</p>
      </div>
      <div class="head-actions">
        <span class="muted small">{{ filteredDeadlines.length }} missed deadline(s)</span>
        <button class="btn btn-ghost btn-small" :disabled="loading" @click="load">Refresh</button>
      </div>
    </div>

    <div class="filters">
      <select v-model="agentFilter" aria-label="Filter by agent">
        <option value="all">All agents</option>
        <option v-for="agent in agents" :key="agent.id" :value="agent.id">
          {{ agent.name }}
        </option>
      </select>
      <select v-model="sortOrder" aria-label="Sort missed deadlines">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </select>
      <div class="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input v-model="searchQuery" type="text" placeholder="Search subject or agent..." />
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading" class="muted">Loading...</p>
    <p v-else-if="!deadlines.length" class="muted">No missed deadlines yet.</p>
    <p v-else-if="!filteredDeadlines.length" class="muted">No tickets match this filter.</p>

    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Subject</th>
            <th>Agent</th>
            <th>Current agent</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Due</th>
            <th>Missed</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in pagedDeadlines"
            :key="item.id"
            class="row-link"
            @click="openTicket(item.ticket_id)"
          >
            <td class="mono">{{ item.ticket_id }}</td>
            <td>{{ item.subject }}</td>
            <td>
              <button class="link-btn" type="button" @click.stop="openAgent(item.agent_id)">
                {{ item.agent_name }}
              </button>
            </td>
            <td>
              <button
                v-if="item.current_agent_id"
                class="link-btn"
                type="button"
                @click.stop="openAgent(item.current_agent_id)"
              >
                {{ item.current_agent_name }}
              </button>
              <span v-else class="muted small">Unassigned</span>
            </td>
            <td>
              <span class="status-text" :class="`status-${item.status}`">
                <span class="status-dot"></span>{{ STATUS_LABEL[item.status] || item.status }}
              </span>
            </td>
            <td>
              <span class="priority-text" :class="`priority-${item.priority}`">
                {{ PRIORITY_LABEL[item.priority] }}
              </span>
            </td>
            <td class="muted small">{{ formatDate(item.due_at) }}</td>
            <td class="muted small">{{ formatDate(item.missed_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination
      v-model:page="page"
      v-model:pageSize="pageSize"
      :total="filteredDeadlines.length"
    />
  </section>
</template>

<style>
.missed-deadlines-view .link-btn {
  padding: 0;
  border: 0;
  background: none;
  color: var(--primary);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.missed-deadlines-view .link-btn:hover {
  text-decoration: underline;
}
</style>
