<script setup>
import { computed, onUnmounted, onMounted, ref } from 'vue'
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

const stats = ref(null)
const loading = ref(true)
const error = ref('')
const range = ref('all')
const lastUpdated = ref(null)
const nowTick = ref(Date.now())

let refreshTimer = null
let tickTimer = null

const updatedLabel = computed(() => {
  // touch the tick so the label re-renders over time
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
    { key: 'positive', label: 'Positive', percent: Math.round((csat.positive / total) * 100), barClass: 'bar-green' },
    { key: 'neutral', label: 'Neutral', percent: Math.round((csat.neutral / total) * 100), barClass: 'bar-amber' },
    { key: 'negative', label: 'Negative', percent: Math.round((csat.negative / total) * 100), barClass: 'bar-red' },
  ]
})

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
  // Keep the dashboard fresh for ops-room screens; skip hidden tabs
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
</script>

<template>
  <div>
    <h2>Dashboard</h2>
    <p class="muted">Support activity overview.</p>
    <div class="dash-controls">
      <div v-if="updatedLabel" class="dash-meta">
        <span class="muted small">Updated {{ updatedLabel }}</span>
        <button class="btn btn-ghost btn-small" type="button" :disabled="loading" @click="load">
          {{ loading ? 'Refreshing...' : 'Refresh' }}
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
        <div class="card">
          <div class="card-head">
            <h3>Overdue tickets</h3>
            <router-link to="/admin?status=open&overdue=1" class="link">View all</router-link>
          </div>
          <p v-if="!stats.overdueList.length" class="muted">Nothing overdue. Great job!</p>
          <ul v-else class="rank-list overdue-list">
            <li
              v-for="item in stats.overdueList"
              :key="item.id"
              class="row-link"
              @click="$router.push(`/tickets/${item.id}`)"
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

        <div class="card">
          <h3>Tickets by group</h3>
          <div class="chart-box">
            <Doughnut :data="groupChart" :options="baseOptions" />
          </div>
        </div>

        <div class="card">
          <h3>Tickets by status per month</h3>
          <div class="chart-box">
            <Bar :data="monthChart" :options="stackedOptions" />
          </div>
        </div>

        <div class="card">
          <h3>Workload by technician</h3>
          <div class="chart-box">
            <Bar :data="techChart" :options="horizontalOptions" />
          </div>
        </div>

        <div class="card">
          <h3>Top requesters</h3>
          <ul class="rank-list">
            <li v-for="(requester, index) in stats.topRequesters" :key="requester.name">
              <span>
                <span class="rank-index">{{ index + 1 }}</span>
                {{ requester.name }}
              </span>
              <b>{{ requester.count }}</b>
            </li>
          </ul>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Unresolved by category</h3>
            <router-link to="/admin?status=open" class="link">View details</router-link>
          </div>
          <p v-if="!stats.unresolvedByCategory.length" class="muted">Nothing open. Great job!</p>
          <ul v-else class="rank-list">
            <li v-for="item in stats.unresolvedByCategory" :key="item.name">
              <span>{{ item.name }}</span>
              <b>{{ item.count }}</b>
            </li>
          </ul>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Customer satisfaction</h3>
            <span class="muted small">{{ stats.csat.total }} response(s)</span>
          </div>
          <p v-if="!stats.csat.total" class="muted">No ratings yet.</p>
          <template v-else>
            <div v-for="row in csatRows" :key="row.key" class="csat-row">
              <span class="csat-label">{{ row.label }}</span>
              <div class="bar-track">
                <div class="bar-fill" :class="row.barClass" :style="{ width: row.percent + '%' }"></div>
              </div>
              <span class="csat-value">{{ row.percent }}%</span>
            </div>
          </template>
        </div>
      </div>
      </div>
    </template>
  </div>
</template>
