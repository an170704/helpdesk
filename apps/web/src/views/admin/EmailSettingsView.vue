<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  getEmailInbound,
  getEmailInboundItem,
  getEmailOutbox,
  getEmailOutboxItem,
  getEmailSettings,
  processEmailInbound,
  processEmailQueue,
  retryEmail,
  saveEmailSettings,
  sendTestEmail,
} from '../../api/settings'
import ModalDialog from '../../components/ModalDialog.vue'
import { formatDate } from '../../utils/format'

const router = useRouter()

const loading = ref(true)
const saving = ref(false)
const testing = ref(false)
const processing = ref(false)
const pollingInbound = ref(false)
const error = ref('')
const notice = ref(null)
const password = ref('')
const testTo = ref('')
const emails = ref([])
const inboundEmails = ref([])
const preview = ref(null)

const form = ref({
  enabled: false,
  host: '127.0.0.1',
  port: 1025,
  user: '',
  from: 'helpdesk@local.test',
  passwordSet: false,
  passwordMasked: '',
  inboundEnabled: false,
  mailpitUrl: 'http://127.0.0.1:8025',
})

function showNotice(text, type = 'ok') {
  notice.value = { text, type }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    form.value = await getEmailSettings()
    testTo.value = form.value.from || ''
    await Promise.all([loadOutbox(), loadInbound()])
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not load email settings'
  } finally {
    loading.value = false
  }
}

async function loadOutbox() {
  try {
    emails.value = await getEmailOutbox(100)
  } catch {
    emails.value = []
  }
}

async function loadInbound() {
  try {
    inboundEmails.value = await getEmailInbound(100)
  } catch {
    inboundEmails.value = []
  }
}

async function save() {
  saving.value = true
  error.value = ''
  notice.value = null
  try {
    const updated = await saveEmailSettings({
      enabled: form.value.enabled,
      host: form.value.host.trim(),
      port: Number(form.value.port),
      user: form.value.user.trim(),
      from: form.value.from.trim(),
      inboundEnabled: form.value.inboundEnabled,
      mailpitUrl: form.value.mailpitUrl.trim(),
      ...(password.value.trim() ? { password: password.value.trim() } : {}),
    })
    form.value = updated
    password.value = ''
    showNotice('Email settings saved')
    await loadOutbox()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not save email settings'
  } finally {
    saving.value = false
  }
}

async function test() {
  testing.value = true
  error.value = ''
  notice.value = null
  try {
    const result = await sendTestEmail(testTo.value.trim() || form.value.from)
    showNotice(result.message, result.ok ? 'ok' : 'error')
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not send the test email'
  } finally {
    testing.value = false
  }
}

async function processNow() {
  processing.value = true
  error.value = ''
  notice.value = null
  try {
    const result = await processEmailQueue()
    showNotice(`Queue processed: ${result.sent} sent, ${result.failed} failed`)
    await loadOutbox()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not process the email queue'
  } finally {
    processing.value = false
  }
}

async function pollInbound() {
  pollingInbound.value = true
  error.value = ''
  notice.value = null
  try {
    const result = await processEmailInbound()
    if (result.error) {
      showNotice(result.error, 'error')
    } else {
      showNotice(
        `Inbox polled: ${result.processed} replies added, ${result.rejected} rejected, ${result.ignored} ignored`
      )
    }
    await loadInbound()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not poll the inbox'
  } finally {
    pollingInbound.value = false
  }
}

async function retry(email) {
  try {
    await retryEmail(email.id)
    showNotice(`Queued ${email.to_email} for retry`)
    await loadOutbox()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not retry the email'
  }
}

async function openPreview(kind, email) {
  preview.value = { kind, loading: true, data: null }
  try {
    const data =
      kind === 'outbound' ? await getEmailOutboxItem(email.id) : await getEmailInboundItem(email.id)
    preview.value = { kind, loading: false, data }
  } catch (err) {
    preview.value = null
    error.value = err.response?.data?.message || 'Could not load the email'
  }
}

function closePreview() {
  preview.value = null
}

function statusClass(status) {
  if (status === 'sent' || status === 'processed') return 'badge-green'
  if (status === 'failed' || status === 'rejected') return 'badge-red'
  if (status === 'ignored') return 'badge-gray'
  return 'badge-amber'
}

onMounted(load)
</script>

<template>
  <div>
    <button class="btn btn-ghost btn-small" @click="router.push('/settings')">Back to settings</button>

    <div class="card-head" style="margin-top: 14px">
      <h2>Email notifications</h2>
      <button class="btn btn-ghost btn-small" :disabled="loading" @click="load">Refresh</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="notice" :class="notice.type === 'error' ? 'error' : 'notice-ok'">{{ notice.text }}</p>
    <p v-if="loading" class="muted">Loading...</p>

    <template v-else>
      <section class="card">
        <div class="card-head">
          <div>
            <h3>SMTP configuration</h3>
            <p class="muted small">
              Local demo: run Mailpit, use host 127.0.0.1 and port 1025. No Gmail account is required.
            </p>
          </div>
          <span class="badge" :class="form.passwordSet ? 'badge-green' : 'badge-gray'">
            {{ form.passwordSet ? 'Password set' : 'No password' }}
          </span>
        </div>

        <label class="checkbox-row">
          <input v-model="form.enabled" type="checkbox" />
          Enable outbound email notifications
        </label>

        <div class="form-row-2">
          <div>
            <label for="smtp-host">SMTP host</label>
            <input id="smtp-host" v-model="form.host" type="text" placeholder="127.0.0.1" />
          </div>
          <div>
            <label for="smtp-port">SMTP port</label>
            <input id="smtp-port" v-model.number="form.port" type="number" min="1" max="65535" />
          </div>
        </div>

        <div class="form-row-2">
          <div>
            <label for="smtp-user">SMTP user (optional)</label>
            <input id="smtp-user" v-model="form.user" type="text" placeholder="No auth for Mailpit" />
          </div>
          <div>
            <label for="smtp-password">SMTP password</label>
            <input
              id="smtp-password"
              v-model="password"
              type="password"
              placeholder="Leave blank to keep the current password"
            />
          </div>
        </div>

        <label for="smtp-from">From address</label>
        <input id="smtp-from" v-model="form.from" type="text" placeholder="helpdesk@local.test" />

        <div class="row form-actions">
          <button class="btn" type="button" :disabled="saving" @click="save">
            {{ saving ? 'Saving...' : 'Save email settings' }}
          </button>
          <input v-model="testTo" type="text" placeholder="Email for test" class="test-email-input" />
          <button class="btn btn-ghost" type="button" :disabled="testing" @click="test">
            {{ testing ? 'Sending...' : 'Send test email' }}
          </button>
        </div>
      </section>

      <section class="card" style="margin-top: 16px">
        <div class="card-head">
          <div>
            <h3>Reply-by-email (inbound)</h3>
            <p class="muted small">
              Replies sent to the notification email are polled from Mailpit and added as ticket
              comments. Only the requester, assignee or an admin can reply.
            </p>
          </div>
          <button
            class="btn btn-ghost btn-small"
            type="button"
            :disabled="pollingInbound"
            @click="pollInbound"
          >
            {{ pollingInbound ? 'Polling...' : 'Poll inbox now' }}
          </button>
        </div>

        <label class="checkbox-row">
          <input v-model="form.inboundEnabled" type="checkbox" />
          Enable reply-by-email
        </label>

        <label for="mailpit-url">Mailpit API URL</label>
        <input id="mailpit-url" v-model="form.mailpitUrl" type="text" placeholder="http://127.0.0.1:8025" />
        <p class="muted small">Save email settings to apply. The worker polls every 20 seconds.</p>

        <p v-if="!inboundEmails.length" class="muted" style="margin-top: 12px">No inbound emails yet.</p>

        <div v-else class="table-wrap" style="margin-top: 12px">
          <table>
            <thead>
              <tr>
                <th>From</th>
                <th>Subject</th>
                <th>Ticket</th>
                <th>Status</th>
                <th>Received</th>
                <th class="menu-col"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="email in inboundEmails" :key="email.id">
                <td>{{ email.from_email }}</td>
                <td>{{ email.subject }}</td>
                <td>
                  <router-link v-if="email.ticket_id" :to="`/tickets/${email.ticket_id}`">
                    #{{ email.ticket_id }}
                  </router-link>
                  <span v-else class="muted">—</span>
                </td>
                <td>
                  <span class="badge" :class="statusClass(email.status)">{{ email.status }}</span>
                  <div v-if="email.reason" class="muted small outbox-error">{{ email.reason }}</div>
                </td>
                <td class="muted small">{{ formatDate(email.received_at || email.created_at) }}</td>
                <td class="menu-col">
                  <button class="btn btn-ghost btn-small" type="button" @click="openPreview('inbound', email)">
                    View
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" style="margin-top: 16px">
        <div class="card-head">
          <div>
            <h3>Email outbox</h3>
            <p class="muted small">Notifications are queued here and sent by the worker.</p>
          </div>
          <button class="btn btn-ghost btn-small" type="button" :disabled="processing" @click="processNow">
            {{ processing ? 'Processing...' : 'Process pending now' }}
          </button>
        </div>

        <p v-if="!emails.length" class="muted">No outbound emails yet.</p>

        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>To</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Created</th>
                <th class="menu-col"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="email in emails" :key="email.id">
                <td>{{ email.to_email }}</td>
                <td>{{ email.subject }}</td>
                <td>
                  <span class="badge" :class="statusClass(email.status)">{{ email.status }}</span>
                  <div v-if="email.last_error" class="error outbox-error">{{ email.last_error }}</div>
                </td>
                <td>{{ email.attempts }}</td>
                <td class="muted small">{{ formatDate(email.created_at) }}</td>
                <td class="menu-col">
                  <button class="btn btn-ghost btn-small" type="button" @click="openPreview('outbound', email)">
                    View
                  </button>
                  <button
                    v-if="email.status !== 'sent'"
                    class="btn btn-ghost btn-small"
                    type="button"
                    @click="retry(email)"
                  >
                    Retry
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <ModalDialog
      :open="!!preview"
      :title="preview?.kind === 'outbound' ? 'Outbound email' : 'Inbound email'"
      @close="closePreview"
    >
      <p v-if="preview?.loading" class="muted">Loading...</p>
      <template v-else-if="preview?.data">
        <div class="email-meta">
          <div class="email-meta-row">
            <span class="muted small">{{ preview.kind === 'outbound' ? 'To' : 'From' }}</span>
            <span>{{ preview.kind === 'outbound' ? preview.data.to_email : preview.data.from_email }}</span>
          </div>
          <div v-if="preview.kind === 'outbound' && preview.data.reply_to" class="email-meta-row">
            <span class="muted small">Reply-To</span>
            <span>{{ preview.data.reply_to }}</span>
          </div>
          <div class="email-meta-row">
            <span class="muted small">Subject</span>
            <span>{{ preview.data.subject }}</span>
          </div>
          <div v-if="preview.kind === 'inbound' && preview.data.ticket_id" class="email-meta-row">
            <span class="muted small">Ticket</span>
            <router-link :to="`/tickets/${preview.data.ticket_id}`" @click="closePreview">
              #{{ preview.data.ticket_id }} — {{ preview.data.ticket_subject }}
            </router-link>
          </div>
          <div class="email-meta-row">
            <span class="muted small">Status</span>
            <span>
              <span class="badge" :class="statusClass(preview.data.status)">{{ preview.data.status }}</span>
              <span v-if="preview.data.reason || preview.data.last_error" class="muted small">
                {{ preview.data.reason || preview.data.last_error }}
              </span>
            </span>
          </div>
        </div>

        <iframe
          v-if="preview.kind === 'outbound'"
          :srcdoc="preview.data.html"
          sandbox=""
          class="email-preview-frame"
          title="Email content"
        ></iframe>
        <pre v-else class="email-preview-text">{{ preview.data.body || '(empty body)' }}</pre>
      </template>
      <template #footer>
        <button class="btn btn-ghost" type="button" @click="closePreview">Close</button>
      </template>
    </ModalDialog>
  </div>
</template>
