<script setup>
import { computed, onUnmounted, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Bar, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { getStats } from '../../api/stats'
import { timeAgo } from '../../utils/format'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const router = useRouter()
const stats = ref(null)
const loading = ref(true)
const error = ref('')
const range = ref('all')
const lastUpdated = ref(null)
const nowTick = ref(Date.now())

let refreshTimer = null
let tickTimer = null

const updatedLabel = computed(() => {

  void nowTick.value
  return lastUpdated.value ? timeAgo(lastUpdated.value) : ''
})

const RANGES = [
  { key: '7', label: '7d' },
  { key: '30', label: '30d' },
  { key: '90', label: '90d' },
  { key: 'all', label: 'All time' },
]

const STATUS_COLORS = {
  pending: '#f59e0b',
  in_progress: '#3b82f6',
  resolved: '#22c55e',
  closed: '#6b7280',
}

const CATEGORY_COLORS = ['#3b5bdb', '#f59e0b', '#22c55e', '#8b5cf6', '#06b6d4', '#94a3b8']

const tiles = computed(() => {
  if (!stats.value) return []

  const { summary } = stats.value

  return [
    { label: 'Unresolved', value: summary.unresolved, color: 'tile-total', to: { path: '/admin', query: { status: 'open' } } },
    { label: 'Due today', value: summary.due_today, color: 'tile-progress', to: { path: '/admin', query: { status: 'open', due: 'today' } } },
    { label: 'Overdue', value: summary.overdue, color: 'tile-overdue', to: { path: '/admin', query: { status: 'open', overdue: '1' } } },
    { label: 'Open (in progress)', value: summary.open, color: 'tile-pending', to: { path: '/admin', query: { status: 'in_progress' } } },
    { label: 'Unassigned', value: summary.unassigned, color: 'tile-closed', to: { path: '/admin', query: { status: 'open', unassigned: '1' } } },
    { label: 'Resolved', value: summary.resolved, color: 'tile-resolved', to: { path: '/admin', query: { status: 'resolved' } } },
  ]
})

const csatRows = computed(() => {
  const { csat } = stats.value
  const total = csat.total || 1

  return [
    { key: 'positive', label: 'Positive', count: csat.positive, percent: Math.round((csat.positive / total) * 100), barClass: 'bar-green' },
    { key: 'neutral', label: 'Neutral', count: csat.neutral, percent: Math.round((csat.neutral / total) * 100), barClass: 'bar-amber' },
    { key: 'negative', label: 'Negative', count: csat.negative, percent: Math.round((csat.negative / total) * 100), barClass: 'bar-red' },
  ]
})

const csatPositivePercent = computed(() => csatRows.value[0]?.percent ?? 0)

const groupChart = computed(() => ({
  labels: stats.value.byGroup.map((g) => g.name),
  datasets: [
    {
      data: stats.value.byGroup.map((g) => g.count),
      backgroundColor: CATEGORY_COLORS,
      borderWidth: 2,
      borderColor: '#fff',
    },
  ],
}))

const monthChart = computed(() => ({
  labels: stats.value.byMonth.map((m) => m.month),
  datasets: [
    { label: 'Pending', data: stats.value.byMonth.map((m) => m.pending), backgroundColor: STATUS_COLORS.pending },
    { label: 'In progress', data: stats.value.byMonth.map((m) => m.in_progress), backgroundColor: STATUS_COLORS.in_progress },
    { label: 'Resolved', data: stats.value.byMonth.map((m) => m.resolved), backgroundColor: STATUS_COLORS.resolved },
    { label: 'Closed', data: stats.value.byMonth.map((m) => m.closed), backgroundColor: STATUS_COLORS.closed },
  ],
}))

const techChart = computed(() => ({
  labels: stats.value.byTechnician.map((t) => t.name),
  datasets: [
    {
      label: 'Assigned tickets',
      data: stats.value.byTechnician.map((t) => t.count),
      backgroundColor: '#3b5bdb',
      borderRadius: 6,
    },
  ],
}))

const baseOptions = { responsive: true, maintainAspectRatio: false }
const stackedOptions = {
  ...baseOptions,
  scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } },
}
const horizontalOptions = {
  ...baseOptions,
  indexAxis: 'y',
  plugins: { legend: { display: false } },
  scales: { x: { beginAtZero: true } },
}

onMounted(() => {
  load()

  refreshTimer = setInterval(() => {
    if (document.visibilityState === 'visible') load()
  }, 60000)
  tickTimer = setInterval(() => (nowTick.value = Date.now()), 15000)
})

onUnmounted(() => {
  clearInterval(refreshTimer)
  clearInterval(tickTimer)
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    stats.value = await getStats(range.value)
    lastUpdated.value = new Date()
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load statistics'
  } finally {
    loading.value = false
  }
}

function switchRange(key) {
  if (range.value === key) return
  range.value = key
  load()
}

function openRequester(requester) {
  if (requester?.id) router.push(`/users/${requester.id}`)
}
</script>

<template>
  <div>
    <h2>Dashboard</h2>
    <p class="muted">Support activity overview.</p>
    <div class="dash-controls">
      <div v-if="updatedLabel" class="dash-meta">
        <span class="muted small">Updated {{ updatedLabel }}</span>
        <button
          class="icon-btn"
          type="button"
          :disabled="loading"
          title="Refresh"
          aria-label="Refresh"
          @click="load"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
      </div>
      <div class="range-switch">
        <button
          v-for="item in RANGES"
          :key="item.key"
          type="button"
          :class="{ on: range === item.key }"
          @click="switchRange(item.key)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <p v-if="error && !stats" class="error">{{ error }}</p>

    <div v-else-if="loading && !stats" aria-busy="true">
      <div class="tiles">
        <div v-for="i in 6" :key="i" class="skel skel-tile"></div>
      </div>
      <div class="dash-grid">
        <div v-for="i in 6" :key="i" class="skel skel-card"></div>
      </div>
    </div>

    <template v-else-if="stats">
      <p v-if="error" class="error">{{ error }}</p>
      <div :class="{ 'dash-stale': loading }">
      <div class="tiles">
        <router-link
          v-for="tile in tiles"
          :key="tile.label"
          class="tile"
          :class="tile.color"
          :to="tile.to"
        >
          <span class="tile-count">{{ tile.value }}</span>
          <span class="tile-label">{{ tile.label }}</span>
        </router-link>
      </div>

      <p class="metric-strip muted small">
        Avg first response: <b>{{ stats.avgFirstResponseHours ?? '—' }}h</b>
        · Resolution within SLA: <b>{{ stats.slaPercent ?? '—' }}%</b>
        · Avg resolution: <b>{{ stats.summary.avg_resolution_hours ?? '—' }}h</b>
      </p>

      <div class="dash-grid">
        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/admin?status=open&overdue=1')" @keyup.enter="router.push('/admin?status=open&overdue=1')">
          <div class="card-head">
            <h3>Overdue tickets</h3>
            <div class="overdue-links">
              <router-link to="/missed-deadlines" class="link" @click.stop>Missed deadlines</router-link>
              <router-link to="/admin?status=open&overdue=1" class="link" @click.stop>View all</router-link>
            </div>
          </div>
          <p v-if="!stats.overdueList.length" class="muted">Nothing overdue. Great job!</p>
          <ul v-else class="rank-list overdue-list">
            <li
              v-for="item in stats.overdueList"
              :key="item.id"
              class="row-link"
              @click.stop="$router.push(`/tickets/${item.id}`)"
            >
              <span class="overdue-subject">
                <span class="mono">#{{ item.id }}</span>
                {{ item.subject }}
              </span>
              <span class="overdue-meta">
                <span class="muted small">{{ item.assignee || 'Unassigned' }}</span>
                <b class="overdue-days">{{ item.days_overdue }}d</b>
              </span>
            </li>
          </ul>
        </div>

        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/groups')" @keyup.enter="router.push('/groups')">
          <h3>Tickets by group</h3>
          <div class="chart-box">
            <Doughnut :data="groupChart" :options="baseOptions" />
          </div>
        </div>

        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/admin')" @keyup.enter="router.push('/admin')">
          <h3>Tickets by status per month</h3>
          <div class="chart-box">
            <Bar :data="monthChart" :options="stackedOptions" />
          </div>
        </div>

        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/agents')" @keyup.enter="router.push('/agents')">
          <h3>Workload by agent</h3>
          <div class="chart-box">
            <Bar :data="techChart" :options="horizontalOptions" />
          </div>
        </div>

        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/users')" @keyup.enter="router.push('/users')">
          <div class="card-head">
            <h3>Top requesters</h3>
            <span class="muted small">by tickets created</span>
          </div>
          <p class="muted small rank-hint">Number of tickets each requester has submitted in the selected period.</p>
          <ul v-if="stats.topRequesters.length" class="rank-list">
            <li
              v-for="(requester, index) in stats.topRequesters"
              :key="requester.id || requester.name"
              class="requester-row"
              @click.stop="openRequester(requester)"
            >
              <span>
                <span class="rank-index">{{ index + 1 }}</span>
                {{ requester.name }}
              </span>
              <b class="rank-count">
                {{ requester.count }} <span>ticket{{ requester.count === 1 ? '' : 's' }}</span>
              </b>
            </li>
          </ul>
        </div>

        <div class="card dash-card" role="link" tabindex="0" @click="router.push('/admin?status=open')" @keyup.enter="router.push('/admin?status=open')">
          <div class="card-head">
            <h3>Unresolved by category</h3>
            <router-link to="/admin?status=open" class="link" @click.stop>View details</router-link>
          </div>
          <p v-if="!stats.unresolvedByCategory.length" class="muted">Nothing open. Great job!</p>
          <ul v-else class="rank-list">
            <li v-for="item in stats.unresolvedByCategory" :key="item.name">
              <span>{{ item.name }}</span>
              <b>{{ item.count }}</b>
            </li>
          </ul>
        </div>

        <div class="card csat-card dash-card" role="link" tabindex="0" @click="router.push('/feedback')" @keyup.enter="router.push('/feedback')">
          <div class="card-head">
            <div>
              <h3>Customer satisfaction</h3>
              <p class="muted small csat-subtitle">{{ stats.csat.total }} response(s)</p>
            </div>
            <span class="link">View details</span>
          </div>
          <p v-if="!stats.csat.total" class="muted">No ratings yet.</p>
          <template v-else>
            <div class="csat-hero">
              <div class="csat-hero-score">{{ csatPositivePercent }}%</div>
              <div>
                <div class="csat-hero-title">Positive feedback</div>
                <div class="muted small">{{ stats.csat.positive }} of {{ stats.csat.total }} responses</div>
              </div>
            </div>
            <div class="csat-bars">
              <div v-for="row in csatRows" :key="row.key" class="csat-bar-row">
                <div class="csat-bar-head">
                  <span class="csat-label">
                    <span class="csat-dot" :class="row.barClass"></span>{{ row.label }}
                  </span>
                  <span class="csat-value">{{ row.count }} · {{ row.percent }}%</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" :class="row.barClass" :style="{ width: row.percent + '%' }"></div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
      </div>
    </template>
  </div>
</template>


<style scoped>
.rank-hint {
  margin: 2px 0 8px;
  line-height: 1.4;
}

.rank-count span {
  margin-left: 2px;
  font-size: 11.5px;
  font-weight: 400;
  color: var(--muted);
}

.requester-row {
  cursor: pointer;
  transition: background 0.12s ease;
}

.requester-row:hover {
  background: #f7f9ff;
}

.overdue-links {
  display: flex;
  align-items: center;
  gap: 14px;
}

.dash-card {
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.dash-card:hover {
  border-color: #c7dbff;
  box-shadow: 0 8px 22px rgba(37, 99, 235, 0.08);
}

.csat-subtitle {
  margin: 2px 0 0;
}

.csat-hero {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  margin: 8px 0 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f0fdf4 0%, #f7f9ff 100%);
  border: 1px solid #d9f0e1;
}

.csat-hero-score {
  font-size: 30px;
  font-weight: 800;
  line-height: 1;
  color: #15803d;
}

.csat-hero-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #1f2937;
}

.csat-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.csat-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.csat-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.csat-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 500;
}

.csat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.csat-value {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
}

.csat-bar-row .bar-track {
  width: 100%;
  height: 8px;
}
</style>
