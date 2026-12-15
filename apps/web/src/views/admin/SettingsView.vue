<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  createOverdueDemoTickets,
  getDemoStatus,
  refreshExampleDue,
  resetAgentLastAssigned,
  resetTech1LastAssigned,
  resetTech4LastAssigned,
  setDemoTestMode,
} from '../../api/settings'

const router = useRouter()

const refreshingDemo = ref(false)
const resettingAgents = ref(false)
const resettingTech1 = ref(false)
const resettingTech4 = ref(false)
const creatingOverdueTickets = ref(false)
const demoNotice = ref('')
const demoError = ref('')
const demoStatus = ref(null)
const demoLoading = ref(true)
const togglingTestMode = ref(false)

async function loadDemoStatus() {
  demoLoading.value = true
  try {
    demoStatus.value = await getDemoStatus()
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not load the demo data status'
  } finally {
    demoLoading.value = false
  }
}

onMounted(loadDemoStatus)

async function toggleTestMode() {
  if (!demoStatus.value) return

  const enabled = !demoStatus.value.testMode
  if (
    !enabled &&
    !window.confirm(
      'Remove all Test group Example tickets? The normal sample tickets are not affected.'
    )
  ) {
    return
  }

  togglingTestMode.value = true
  demoNotice.value = ''
  demoError.value = ''

  try {
    const status = await setDemoTestMode(enabled)
    demoStatus.value = status
    demoNotice.value = enabled
      ? `Test data ready: ${status.testTickets} Example ticket(s).`
      : 'Test tickets removed. Sample data is unchanged.'
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not switch the demo data'
    await loadDemoStatus()
  } finally {
    togglingTestMode.value = false
  }
}

const ICONS = {
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  mail: '<path d="M4 4h16v16H4z"/><path d="m22 6-10 7L2 6"/>',
}

const sections = [
  {
    title: 'Account',
    cards: [
      {
        icon: 'user',
        title: 'My profile',
        description: 'Update your name, phone, address and custom label.',
        to: '/profile',
      },
    ],
  },
  {
    title: 'Support automation',
    cards: [
      {
        icon: 'zap',
        title: 'Auto-assignment',
        description: 'Round-robin or load-based routing with a per-agent ticket capacity.',
        to: '/settings/auto-assignment',
      },
      {
        icon: 'clock',
        title: 'Business hours',
        description: 'Working days, hours and holidays used by automatic routing.',
        to: '/settings/business-hours',
      },
      {
        icon: 'mail',
        title: 'Email notifications',
        description: 'SMTP outbox for ticket assignments, comments and status updates.',
        to: '/settings/email',
      },
    ],
  },
]

function go(card) {
  if (card.to) router.push(card.to)
}

async function refreshDemoDueDates() {
  if (!window.confirm('Refresh the due date of all Test group Example tickets to 2 days from now?')) {
    return
  }

  refreshingDemo.value = true
  demoNotice.value = ''
  demoError.value = ''

  try {
    const result = await refreshExampleDue()
    demoNotice.value = `Updated ${result.updated} Example ticket(s)`
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not refresh the Example due dates'
  } finally {
    refreshingDemo.value = false
  }
}

async function resetDemoAgentTimes() {
  resettingAgents.value = true
  demoNotice.value = ''
  demoError.value = ''

  try {
    const result = await resetAgentLastAssigned()
    demoNotice.value = `Reset last assigned time for ${result.updated} agent(s).`
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not reset the demo agents'
  } finally {
    resettingAgents.value = false
  }
}

async function resetTech1Time() {
  resettingTech1.value = true
  demoNotice.value = ''
  demoError.value = ''
  try {
    const result = await resetTech1LastAssigned()
    demoNotice.value = `Reset last assigned time for ${result.label}.`
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not reset Tech1 last assigned time'
  } finally {
    resettingTech1.value = false
  }
}

async function resetTech4Time() {
  resettingTech4.value = true
  demoNotice.value = ''
  demoError.value = ''
  try {
    const result = await resetTech4LastAssigned()
    demoNotice.value = `Reset last assigned time for ${result.label}.`
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not reset Tech4 last assigned time'
  } finally {
    resettingTech4.value = false
  }
}

async function createOverdueTicketsNow() {
  creatingOverdueTickets.value = true
  demoNotice.value = ''
  demoError.value = ''

  try {
    const result = await createOverdueDemoTickets()
    demoNotice.value = `Created ${result.created} overdue ticket(s) — now open Tickets and click "Escalate overdue (${result.created})".`
  } catch (err) {
    demoError.value = err.response?.data?.message || 'Could not create the overdue demo tickets'
  } finally {
    creatingOverdueTickets.value = false
  }
}
</script>

<template>
  <div>
    <h2>Settings</h2>

    <div class="settings-banner">
      <span class="settings-banner-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.settings"></svg>
      </span>
      <div>
        <b>HurtDesk workspace</b>
        <p class="muted small">Internal IT helpdesk · administrator settings</p>
      </div>
      <router-link to="/dashboard" class="btn btn-ghost btn-small">Go to dashboard</router-link>
    </div>

    <section v-for="section in sections" :key="section.title" class="settings-section">
      <h3>{{ section.title }}</h3>

      <div class="settings-grid">
        <div
          v-for="card in section.cards"
          :key="card.title"
          class="settings-card"
          :class="{ 'settings-card-soon': card.soon }"
          @click="go(card)"
        >
          <svg class="settings-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS[card.icon]"></svg>

          <div>
            <div class="settings-card-title">
              {{ card.title }}
              <span v-if="card.soon" class="soon-tag">Soon</span>
            </div>
            <p class="settings-card-desc">{{ card.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="settings-section">
      <h3>Demo tools</h3>

      <div class="card demo-tools">
        <div>
          <b>Test tickets for auto-assignment</b>
          <p class="muted small">
            Creates 12 Example tickets in the Test group so you can demo round-robin and load-based
            assignment. Normal sample tickets are never modified. Turn it off to remove the test
            tickets.
          </p>
          <p v-if="demoStatus" class="muted small">
            {{ demoStatus.testTickets }} test ticket(s) in the Test group.
            <template v-if="demoStatus.testMode">Open Tickets and search for “Example”.</template>
          </p>
          <p v-else-if="demoLoading" class="muted small">Checking demo data...</p>
        </div>

        <div class="demo-switch-wrap">
          <button
            type="button"
            class="demo-switch"
            :class="{ on: demoStatus?.testMode }"
            role="switch"
            :aria-checked="!!demoStatus?.testMode"
            :disabled="togglingTestMode || demoLoading || !demoStatus"
            @click="toggleTestMode"
          >
            <span class="demo-switch-track"><span class="demo-switch-thumb"></span></span>
            <span>
              {{
                togglingTestMode
                  ? 'Working...'
                  : demoStatus?.testMode
                    ? 'Test data ON'
                    : 'Test data OFF'
              }}
            </span>
          </button>
        </div>
      </div>

      <div class="card demo-tools" style="margin-top: 12px">
        <div>
          <b>Refresh Example due dates</b>
          <p class="muted small">
            Admin-only helper for recordings: gives every Test group Example ticket a fresh due date 2 days from now.
          </p>
        </div>

        <button class="btn btn-small" type="button" :disabled="refreshingDemo" @click="refreshDemoDueDates">
          {{ refreshingDemo ? 'Refreshing...' : 'Refresh due dates' }}
        </button>
      </div>

      <div class="card demo-tools" style="margin-top: 12px">
        <div>
          <b>Hardware demo agents</b>
          <p class="muted small">
            Reset only the last assigned time for the two Hardware demo agents. Tech1 becomes the oldest
            (3 days ago); Tech4 becomes recent (1 hour ago).
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <button class="btn btn-small" type="button" :disabled="resettingTech1" @click="resetTech1Time">
            {{ resettingTech1 ? 'Resetting...' : 'Tech1: oldest' }}
          </button>
          <button class="btn btn-small" type="button" :disabled="resettingTech4" @click="resetTech4Time">
            {{ resettingTech4 ? 'Resetting...' : 'Tech4: recent' }}
          </button>
        </div>
      </div>

      <div class="card demo-tools" style="margin-top: 12px">
        <div>
          <b>Reset last assigned</b>
          <p class="muted small">
            Admin-only helper for the auto-assign demo: sets T4 as the oldest, then T1, T2, T3, T5, T6.
            Only the last assigned time is changed; capacity and assignment mode stay as configured.
          </p>
        </div>

        <button class="btn btn-small" type="button" :disabled="resettingAgents" @click="resetDemoAgentTimes">
          {{ resettingAgents ? 'Resetting...' : 'Reset last assigned' }}
        </button>
      </div>

      <div class="card demo-tools" style="margin-top: 12px">
        <div>
          <b>Overdue tickets (for escalation demo)</b>
          <p class="muted small">
            Creates 3 overdue but NOT-yet-escalated tickets in the Test group. Then open Tickets and
            click the "Escalate overdue (3)" button to demonstrate the escalation yourself. Previous
            demo tickets are removed first.
          </p>
        </div>

        <button class="btn btn-small" type="button" :disabled="creatingOverdueTickets" @click="createOverdueTicketsNow">
          {{ creatingOverdueTickets ? 'Creating...' : 'Create overdue tickets' }}
        </button>
      </div>

      <p v-if="demoNotice" class="notice-ok">{{ demoNotice }}</p>
      <p v-if="demoError" class="error">{{ demoError }}</p>
    </section>
  </div>
</template>
