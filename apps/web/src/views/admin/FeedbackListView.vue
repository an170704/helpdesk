<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getFeedbackList } from '../../api/stats'
import { PRIORITY_LABEL, STATUS_LABEL } from '../../utils/status'
import { formatDate } from '../../utils/format'
import Pagination from '../../components/Pagination.vue'

const router = useRouter()

const feedback = ref([])
const loading = ref(true)
const error = ref('')
const ratingFilter = ref('all')
const sortOrder = ref('newest')
const searchQuery = ref('')
const page = ref(1)
const pageSize = ref(10)

const RATING_LABEL = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
}

const RATING_BADGE = {
  positive: 'badge-green',
  neutral: 'badge-amber',
  negative: 'badge-red',
}

const filteredFeedback = computed(() => {
  let list = [...feedback.value]
  if (ratingFilter.value !== 'all') {
    list = list.filter((item) => item.rating === ratingFilter.value)
  }

  const query = searchQuery.value.trim().toLowerCase()
  if (query) {
    list = list.filter(
      (item) =>
        item.subject.toLowerCase().includes(query) ||
        (item.assigned_name || '').toLowerCase().includes(query)
    )
  }

  list.sort((a, b) => {
    const diff = new Date(b.rated_at) - new Date(a.rated_at)
    return sortOrder.value === 'newest' ? diff : -diff
  })
  return list
})

const pagedFeedback = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredFeedback.value.slice(start, start + pageSize.value)
})

watch([ratingFilter, sortOrder, searchQuery], () => {
  page.value = 1
})

watch(
  () => filteredFeedback.value.length,
  (length) => {
    const maxPage = Math.max(1, Math.ceil(length / pageSize.value))
    if (page.value > maxPage) page.value = maxPage
  }
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    feedback.value = await getFeedbackList()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load customer satisfaction'
  } finally {
    loading.value = false
  }
}

function openTicket(id) {
  router.push(`/tickets/${id}`)
}

function formatResponseTime(hours) {
  if (hours == null) return '-'
  if (hours < 1) {
    const minutes = Math.round(hours * 60)
    return `${Math.max(1, minutes)}m`
  }
  return `${hours.toFixed(1)}h`
}

onMounted(load)
</script>

<template>
  <section class="card feedback-view">
    <div class="card-head">
      <h2>Customer satisfaction</h2>
      <div class="head-actions">
        <span class="muted small">{{ filteredFeedback.length }} rated ticket(s)</span>
        <button class="btn btn-ghost btn-small" :disabled="loading" @click="load">Refresh</button>
      </div>
    </div>

    <div class="filters">
      <select v-model="ratingFilter" aria-label="Filter by rating">
        <option value="all">All ratings</option>
        <option value="positive">Positive</option>
        <option value="neutral">Neutral</option>
        <option value="negative">Negative</option>
      </select>
      <select v-model="sortOrder" aria-label="Sort feedback">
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
    <p v-else-if="!feedback.length" class="muted">No ratings yet.</p>
    <p v-else-if="!filteredFeedback.length" class="muted">No tickets match this filter.</p>

    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Subject</th>
            <th>Agent</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Rating</th>
            <th>Feedback</th>
            <th>Response time</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in pagedFeedback"
            :key="item.id"
            class="row-link"
            @click="openTicket(item.ticket_id)"
          >
            <td class="mono">{{ item.ticket_id }}</td>
            <td>{{ item.subject }}</td>
            <td>{{ item.assigned_name || '-' }}</td>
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
            <td>
              <span class="badge rating-pill" :class="[RATING_BADGE[item.rating], `rating-${item.rating}`]">
                {{ RATING_LABEL[item.rating] || item.rating }}
              </span>
            </td>
            <td class="feedback-cell">
              <div v-if="item.comment" class="feedback-comment">{{ item.comment }}</div>
              <div v-else class="feedback-empty">No comment</div>
              <div class="feedback-date">{{ formatDate(item.rated_at) }}</div>
            </td>
            <td class="response-time">{{ formatResponseTime(item.response_hours) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination
      v-model:page="page"
      v-model:pageSize="pageSize"
      :total="filteredFeedback.length"
    />
  </section>
</template>

<style>
.feedback-view td .rating-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 0;
  min-width: 102px;
  min-height: 28px;
  padding: 5px 12px;
  font-size: 13px;
  line-height: 1.2;
  white-space: nowrap;
  font-weight: 600;
  box-sizing: border-box;
}

.feedback-view .feedback-cell {
  min-width: 230px;
  max-width: 320px;
}

.feedback-view .feedback-comment {
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--text);
  white-space: normal;
}

.feedback-view .feedback-empty {
  font-size: 13px;
  color: var(--muted);
}

.feedback-view .feedback-date {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--muted);
}

.feedback-view .response-time {
  font-weight: 600;
  white-space: nowrap;
}
</style>
