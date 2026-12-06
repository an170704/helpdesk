<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  deleteMailMessageForever,
  getMailFolders,
  getMailMessages,
  getMailThread,
  sendMail,
  updateMailMessage,
} from '../api/mail'
import { getDirectory } from '../api/users'
import RecipientField from '../components/RecipientField.vue'
import { useAuthStore } from '../stores/auth'
import { useInboxStore } from '../stores/inbox'
import { formatDate, timeAgo } from '../utils/format'

const auth = useAuthStore()
const inboxStore = useInboxStore()

const ICONS = {
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  sent: '<path d="m22 2-7 20-4-9-9-4 20-7z"/><path d="M22 2 11 13"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  spam: '<path d="M12 2c1 4-4 6-4 10a4 4 0 0 0 8 0c0-1-.5-2-1-3 2 1 4 3.5 4 6a7 7 0 0 1-14 0c0-5 5-8 7-13z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  reply: '<path d="m9 17-5-5 5-5"/><path d="M4 12h11a5 5 0 0 1 5 5v1"/>',
  replyAll: '<path d="m7 17-5-5 5-5"/><path d="m12 17-5-5 5-5"/><path d="M7 12h8a5 5 0 0 1 5 5v1"/>',
  forward: '<path d="m15 17 5-5-5-5"/><path d="M20 12H9a5 5 0 0 0-5 5v1"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  export: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  unread: '<path d="M4 4h16v16H4z"/><path d="m22 6-10 7L2 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  caret: '<path d="m6 9 6 6 6-6"/>',
  popout: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/>',
}

const INLINE_MODES = [
  { key: 'reply', label: 'Reply', icon: 'reply' },
  { key: 'replyAll', label: 'Reply all', icon: 'replyAll' },
  { key: 'forward', label: 'Forward', icon: 'forward' },
]

const FOLDERS = [
  { key: 'inbox', label: 'Inbox', icon: 'inbox', color: '#2563eb' },
  { key: 'starred', label: 'Starred', icon: 'star', color: '#f59e0b' },
  { key: 'sent', label: 'Sent', icon: 'sent', color: '#10b981' },
  { key: 'archive', label: 'Archive', icon: 'archive', color: '#8b5cf6' },
  { key: 'spam', label: 'Spam', icon: 'spam', color: '#f97316' },
  { key: 'trash', label: 'Trash', icon: 'trash', color: '#ef4444' },
]

const AVATAR_COLORS = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#0ea5e9', '#ec4899']

const folder = ref('inbox')
const search = ref('')
const unreadOnly = ref(false)
const messages = ref([])
const counts = ref({})
const directory = ref([])
const selectedId = ref(null)
const selected = ref(null)
const threadMessages = ref([])
const quoteOpen = ref({})
const loading = ref(true)
const error = ref('')
const notice = ref('')
let timer = null

// Docked composer (Proton-style) for new messages
const composeOpen = ref(false)
const composeMin = ref(false)
const composeMax = ref(false)
const composeTo = ref([])
const composeCc = ref([])
const composeBcc = ref([])
const showCc = ref(false)
const showBcc = ref(false)
const composeSubject = ref('')
const composeBody = ref('')
const composeThreadId = ref(null)
const composeInReplyTo = ref(null)
const sending = ref(false)
const composeError = ref('')

// Inline reply editor (Gmail-style) at the bottom of the conversation
const inlineOpen = ref(false)
const inlineMode = ref('reply')
const inlineTo = ref([])
const inlineCc = ref([])
const inlineBcc = ref([])
const showInlineCc = ref(false)
const showInlineBcc = ref(false)
const inlineSubject = ref('')
const inlineBody = ref('')
const inlineQuote = ref('')
const inlineQuoteOpen = ref(false)
const inlineRecipientsOpen = ref(false)
const inlineModeMenu = ref(false)
const inlineSending = ref(false)
const inlineError = ref('')

const directoryById = computed(() => new Map(directory.value.map((user) => [user.id, user])))
const inlineModeLabel = computed(
  () => INLINE_MODES.find((mode) => mode.key === inlineMode.value)?.label || 'Reply'
)
const inlineModeIcon = computed(
  () => INLINE_MODES.find((mode) => mode.key === inlineMode.value)?.icon || 'reply'
)
const lastMsg = computed(() => threadMessages.value[threadMessages.value.length - 1] || null)
const isUserThread = computed(() => threadMessages.value.some((message) => message.sender_id))
const inTrash = computed(() => selected.value?.folder === 'trash')
const allStarred = computed(
  () => threadMessages.value.length > 0 && threadMessages.value.every((message) => message.is_starred)
)
const composeDirty = computed(
  () =>
    composeTo.value.length || composeCc.value.length || composeBcc.value.length ||
    composeSubject.value.trim() || composeBody.value.trim()
)

function folderCount(key) {
  if (key === 'starred') return counts.value.starred || 0
  const entry = counts.value[key]
  if (!entry) return 0
  return key === 'inbox' ? entry.unread : entry.total
}

function namesOf(ids) {
  return (ids || [])
    .map((id) => (id === auth.user?.id ? 'me' : directoryById.value.get(id)?.full_name))
    .filter(Boolean)
    .join(', ')
}

function senderLabel(message) {
  if (message.folder === 'sent') return `To: ${namesOf(message.recipient_ids) || '(unknown)'}`
  return message.sender_name || 'HurtDesk'
}

function avatarText(message) {
  const name = message.sender_name || 'HurtDesk'
  const parts = name.trim().split(/\s+/)
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function avatarColor(message) {
  return AVATAR_COLORS[(message.sender_id || 0) % AVATAR_COLORS.length]
}

function toLine(message) {
  const parts = [`to ${namesOf(message.recipient_ids) || 'me'}`]
  if (message.cc_ids?.length) parts.push(`cc ${namesOf(message.cc_ids)}`)
  if (message.sender_id === auth.user?.id && message.bcc_ids?.length) parts.push(`bcc ${namesOf(message.bcc_ids)}`)
  return parts.join(' · ')
}

// Gmail-style collapsed quote: everything from "On ... wrote:" down
function splitQuote(text) {
  const lines = String(text || '').split('\n')
  const index = lines.findIndex((line) => /^On .+wrote:$/i.test(line.trim()))
  if (index === -1) return { main: String(text || ''), quote: '' }
  return { main: lines.slice(0, index).join('\n').trimEnd(), quote: lines.slice(index).join('\n') }
}

function toggleQuote(id) {
  quoteOpen.value = { ...quoteOpen.value, [id]: !quoteOpen.value[id] }
}

async function loadCounts() {
  try {
    counts.value = await getMailFolders()
    inboxStore.setUnread(counts.value.inbox?.unread || 0)
  } catch {
    // keep previous counts
  }
}

async function loadList(silent = false) {
  if (!silent) loading.value = true
  try {
    messages.value = await getMailMessages({
      folder: folder.value,
      q: search.value.trim(),
      unread: unreadOnly.value,
    })
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.response?.data?.message || 'Could not load messages'
  } finally {
    loading.value = false
  }
}

async function refresh() {
  await Promise.all([loadList(), loadCounts()])
}

async function switchFolder(key) {
  folder.value = key
  selectedId.value = null
  selected.value = null
  threadMessages.value = []
  inlineOpen.value = false
  await loadList()
}

async function openThread(message) {
  selectedId.value = message.id
  notice.value = ''
  inlineOpen.value = false
  try {
    const data = await getMailThread(message.id)
    threadMessages.value = data.messages
    selected.value = data.messages.find((item) => item.id === message.id) || lastMsg.value
    if (data.markedRead) {
      const ids = new Set(data.messages.map((item) => item.id))
      for (const row of messages.value) if (ids.has(row.id)) row.is_read = true
      inboxStore.setUnread(inboxStore.unread - data.markedRead)
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not open the conversation'
  }
}

async function reloadThread() {
  if (!selectedId.value) return
  const data = await getMailThread(selectedId.value)
  threadMessages.value = data.messages
  selected.value = data.messages.find((item) => item.id === selectedId.value) || lastMsg.value
}

async function applyThreadPatch(patch, { leavesFolder = false } = {}) {
  if (!threadMessages.value.length) return
  try {
    for (const message of threadMessages.value) {
      await updateMailMessage(message.id, patch)
      Object.assign(message, patch)
      const row = messages.value.find((item) => item.id === message.id)
      if (row) Object.assign(row, patch)
    }
    if (leavesFolder) {
      const ids = new Set(threadMessages.value.map((message) => message.id))
      messages.value = messages.value.filter((message) => !ids.has(message.id))
      selectedId.value = null
      selected.value = null
      threadMessages.value = []
      inlineOpen.value = false
    }
    await loadCounts()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not update the conversation'
  }
}

async function toggleStar(message, event) {
  event?.stopPropagation()
  // Grouped trash rows represent a whole conversation: star every message in it.
  const ids = message.thread_ids?.length ? message.thread_ids : [message.id]
  const next = !message.is_starred
  try {
    for (const id of ids) await updateMailMessage(id, { isStarred: next })
    for (const item of threadMessages.value) if (ids.includes(item.id)) item.is_starred = next
    for (const row of messages.value) {
      if (ids.includes(row.id)) row.is_starred = next
      else if (
        row.thread_ids?.includes(message.id) &&
        row.thread_ids.every((id) => threadMessages.value.some((item) => item.id === id))
      ) {
        row.is_starred = row.thread_ids.every(
          (id) => threadMessages.value.find((item) => item.id === id).is_starred
        )
      }
    }
    message.is_starred = next
    await loadCounts()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not update the star'
  }
}

async function deleteForever() {
  if (!threadMessages.value.length) return
  if (!window.confirm('Delete this conversation forever? This cannot be undone.')) return
  try {
    for (const message of threadMessages.value) {
      await deleteMailMessageForever(message.id).catch(() => {})
    }
    const ids = new Set(threadMessages.value.map((message) => message.id))
    messages.value = messages.value.filter((message) => !ids.has(message.id))
    selectedId.value = null
    selected.value = null
    threadMessages.value = []
    await loadCounts()
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not delete the conversation'
  }
}

function exportEml() {
  const message = selected.value
  if (!message) return
  const from = message.sender_name
    ? `${message.sender_name} <${message.sender_email}>`
    : 'HurtDesk <helpdesk@local.test>'
  const to = (message.recipient_ids || [])
    .map((id) => directoryById.value.get(id))
    .filter(Boolean)
    .map((user) => `${user.full_name} <${user.email}>`)
    .join(', ')
  const content = `From: ${from}\nTo: ${to}\nSubject: ${message.subject}\nDate: ${new Date(message.created_at).toUTCString()}\n\n${message.message}\n`
  const url = URL.createObjectURL(new Blob([content], { type: 'message/rfc822' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `hurtdesk-message-${message.id}.eml`
  link.click()
  URL.revokeObjectURL(url)
}

function quotedBody(message) {
  const who = message.sender_name || 'HurtDesk'
  const quoted = String(message.message || '')
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
  return `\n\nOn ${formatDate(message.created_at)}, ${who} wrote:\n${quoted}`
}

function openCompose() {
  composeError.value = ''
  composeTo.value = []
  composeCc.value = []
  composeBcc.value = []
  showCc.value = false
  showBcc.value = false
  composeMin.value = false
  composeMax.value = false
  composeSubject.value = ''
  composeBody.value = ''
  composeThreadId.value = null
  composeInReplyTo.value = null
  composeOpen.value = true
}

function discardCompose() {
  if (composeDirty.value && !window.confirm('Discard this message?')) return
  composeOpen.value = false
}

async function submitCompose() {
  sending.value = true
  composeError.value = ''
  try {
    await sendMail({
      to: composeTo.value,
      cc: composeCc.value,
      bcc: composeBcc.value,
      subject: composeSubject.value,
      body: composeBody.value,
      ...(composeThreadId.value != null
        ? { threadId: composeThreadId.value, inReplyTo: composeInReplyTo.value }
        : {}),
    })
    composeThreadId.value = null
    composeInReplyTo.value = null
    composeOpen.value = false
    notice.value = 'Message sent'
    await refresh()
  } catch (err) {
    composeError.value = err.response?.data?.message || 'Could not send the message'
  } finally {
    sending.value = false
  }
}

function openInline(mode) {
  const base = lastMsg.value
  if (!base) return
  inlineMode.value = mode
  inlineError.value = ''
  inlineCc.value = []
  inlineBcc.value = []
  showInlineCc.value = false
  showInlineBcc.value = false

  if (mode === 'forward') {
    inlineTo.value = []
    inlineSubject.value = /^fwd:/i.test(base.subject) ? base.subject : `Fwd: ${base.subject}`
  } else {
    // Gmail-style: reply goes to the last sender; if the last message is our
    // own, reply to the people we sent it to instead.
    const ids =
      mode === 'replyAll'
        ? [...new Set([base.sender_id, ...(base.recipient_ids || []), ...(base.cc_ids || [])])]
        : base.sender_id === auth.user?.id
          ? [...(base.recipient_ids || [])]
          : [base.sender_id]
    inlineTo.value = ids.filter((id) => id && id !== auth.user?.id)
    inlineSubject.value = /^re:/i.test(base.subject) ? base.subject : `Re: ${base.subject}`
  }
  // Gmail-style: empty body, quoted history collapsed behind the "..." toggle.
  // Switching mode on an open draft keeps what was already typed.
  if (!inlineOpen.value) {
    inlineBody.value = ''
    inlineQuote.value = quotedBody(base)
    inlineQuoteOpen.value = false
    inlineRecipientsOpen.value = false
  }
  inlineModeMenu.value = false
  inlineOpen.value = true
}

function discardInline() {
  inlineOpen.value = false
  inlineModeMenu.value = false
}

// Pop the inline draft out into the docked composer, keeping thread context.
function popOutInline() {
  const base = lastMsg.value
  const replyLike = inlineMode.value !== 'forward'
  composeTo.value = [...inlineTo.value]
  composeCc.value = [...inlineCc.value]
  composeBcc.value = [...inlineBcc.value]
  composeSubject.value = inlineSubject.value
  composeBody.value = inlineBody.value + inlineQuote.value
  composeThreadId.value = replyLike && base ? base.thread_id || base.id : null
  composeInReplyTo.value = replyLike && base ? base.id : null
  composeError.value = ''
  composeMin.value = false
  composeMax.value = false
  composeOpen.value = true
  inlineOpen.value = false
  inlineModeMenu.value = false
}

async function submitInline() {
  inlineSending.value = true
  inlineError.value = ''
  try {
    const base = lastMsg.value
    const replyLike = inlineMode.value !== 'forward'
    await sendMail({
      to: inlineTo.value,
      cc: inlineCc.value,
      bcc: inlineBcc.value,
      subject: inlineSubject.value,
      body: inlineBody.value + inlineQuote.value,
      ...(replyLike && base
        ? { threadId: base.thread_id || base.id, inReplyTo: base.id }
        : {}),
    })
    inlineOpen.value = false
    notice.value = 'Message sent'
    await Promise.all([reloadThread(), loadList(), loadCounts()])
  } catch (err) {
    inlineError.value = err.response?.data?.message || 'Could not send the message'
  } finally {
    inlineSending.value = false
  }
}

onMounted(async () => {
  try {
    directory.value = await getDirectory()
  } catch {
    directory.value = []
  }
  await refresh()
  timer = setInterval(() => {
    loadList(true)
    loadCounts()
  }, 30000)
})

onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="mail-page">
    <section class="mail-list">
      <div class="mail-list-head">
        <input v-model="search" type="text" placeholder="Search mail..." class="inbox-search" @keyup.enter="loadList()" />
        <div class="inbox-actions">
          <button
            class="btn btn-ghost btn-small"
            type="button"
            :class="{ 'filter-on': unreadOnly }"
            @click="unreadOnly = !unreadOnly; loadList()"
          >
            Unread only
          </button>
          <button class="btn btn-ghost btn-small" type="button" @click="refresh()">Refresh</button>
        </div>
      </div>

      <div class="mail-rows">
        <p v-if="loading" class="muted inbox-empty">Loading...</p>
        <p v-else-if="error" class="error inbox-empty">{{ error }}</p>
        <p v-else-if="!messages.length" class="muted inbox-empty">
          No messages in {{ FOLDERS.find((f) => f.key === folder)?.label }}.
        </p>

        <div
          v-for="message in messages"
          :key="message.id"
          class="mail-row"
          :class="{ active: message.id === selectedId, unread: !message.is_read }"
          @click="openThread(message)"
        >
          <button
            class="mail-star"
            :class="{ on: message.is_starred }"
            type="button"
            title="Star"
            @click="toggleStar(message, $event)"
          >
            <svg viewBox="0 0 24 24" :fill="message.is_starred ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" v-html="ICONS.star"></svg>
          </button>
          <div class="mail-row-main">
            <div class="mail-row-top">
              <span class="mail-row-sender">{{ senderLabel(message) }}</span>
              <span class="muted small">{{ timeAgo(message.created_at) }}</span>
            </div>
            <p class="mail-row-subject">
              {{ message.subject }}
              <span v-if="message.thread_count > 1" class="thread-count">{{ message.thread_count }}</span>
            </p>
            <p class="mail-row-snippet">{{ message.message }}</p>
          </div>
          <span v-if="!message.is_read" class="thread-dot on"></span>
        </div>
      </div>
    </section>

    <section class="mail-reader">
      <template v-if="selected">
        <div class="reader-head">
          <div>
            <h2>{{ selected.subject }}</h2>
            <p class="muted small">
              {{ FOLDERS.find((f) => f.key === selected.folder)?.label }} ·
              {{ threadMessages.length }} message{{ threadMessages.length > 1 ? 's' : '' }}
              <template v-if="selected.ticket_id"> · ticket #{{ selected.ticket_id }}</template>
            </p>
          </div>
          <router-link v-if="selected.ticket_id" :to="`/tickets/${selected.ticket_id}`" class="btn btn-small">
            Open ticket
          </router-link>
        </div>

        <div class="mail-toolbar">
          <template v-if="isUserThread">
            <button class="icon-btn tb-reply" type="button" title="Reply" @click="openInline('reply')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.reply"></svg>
            </button>
            <button class="icon-btn tb-replyall" type="button" title="Reply all" @click="openInline('replyAll')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.replyAll"></svg>
            </button>
            <button class="icon-btn tb-forward" type="button" title="Forward" @click="openInline('forward')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.forward"></svg>
            </button>
            <span class="mail-toolbar-sep"></span>
          </template>

          <button
            class="icon-btn tb-star"
            type="button"
            :title="allStarred ? 'Unstar conversation' : 'Star conversation'"
            @click="applyThreadPatch({ isStarred: !allStarred })"
          >
            <svg viewBox="0 0 24 24" :fill="allStarred ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" v-html="ICONS.star"></svg>
          </button>

          <template v-if="inTrash">
            <button class="icon-btn tb-restore" type="button" title="Restore to Inbox" @click="applyThreadPatch({ folder: 'inbox' }, { leavesFolder: true })">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.restore"></svg>
            </button>
            <button class="icon-btn danger" type="button" title="Delete forever" @click="deleteForever">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.trash"></svg>
            </button>
          </template>
          <template v-else>
            <button
              v-if="selected.folder !== 'inbox'"
              class="icon-btn tb-inbox"
              type="button"
              title="Move to Inbox"
              @click="applyThreadPatch({ folder: 'inbox' }, { leavesFolder: folder !== 'starred' })"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.inbox"></svg>
            </button>
            <button
              v-if="selected.folder !== 'archive'"
              class="icon-btn tb-archive"
              type="button"
              title="Archive"
              @click="applyThreadPatch({ folder: 'archive' }, { leavesFolder: folder !== 'starred' })"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.archive"></svg>
            </button>
            <button
              v-if="selected.folder !== 'spam'"
              class="icon-btn tb-spam"
              type="button"
              title="Move to Spam"
              @click="applyThreadPatch({ folder: 'spam' }, { leavesFolder: folder !== 'starred' })"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.spam"></svg>
            </button>
            <button
              class="icon-btn tb-trash"
              type="button"
              title="Move to Trash"
              @click="applyThreadPatch({ folder: 'trash' }, { leavesFolder: folder !== 'starred' })"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.trash"></svg>
            </button>
          </template>

          <span class="mail-toolbar-sep"></span>
          <button class="icon-btn tb-export" type="button" title="Export .eml" @click="exportEml">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.export"></svg>
          </button>
          <button
            class="icon-btn tb-unread"
            type="button"
            title="Mark as unread"
            @click="applyThreadPatch({ isRead: false })"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.unread"></svg>
          </button>
        </div>

        <p v-if="inTrash" class="mail-banner">This conversation is in Trash. Restore it or delete it forever.</p>
        <p v-else-if="selected.folder === 'spam'" class="mail-banner">This conversation is in Spam. Move it to Inbox if it is legitimate.</p>
        <p v-if="notice" class="notice-ok mail-notice">{{ notice }}</p>

        <div class="reader-body thread-body">
          <article v-for="message in threadMessages" :key="message.id" class="thread-msg">
            <div class="thread-msg-head">
              <span class="thread-avatar" :style="{ background: avatarColor(message) }">{{ avatarText(message) }}</span>
              <div class="thread-msg-who">
                <p class="thread-msg-name">
                  {{ message.sender_name || 'HurtDesk' }}
                  <span v-if="message.sender_email" class="muted small">&lt;{{ message.sender_email }}&gt;</span>
                  <span v-else class="muted small">(system)</span>
                </p>
                <p class="muted small thread-msg-to">{{ toLine(message) }}</p>
              </div>
              <span class="muted small thread-msg-time">{{ formatDate(message.created_at) }}</span>
              <button
                class="mail-star"
                :class="{ on: message.is_starred }"
                type="button"
                title="Star"
                @click="toggleStar(message)"
              >
                <svg viewBox="0 0 24 24" :fill="message.is_starred ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" v-html="ICONS.star"></svg>
              </button>
            </div>

            <div class="thread-msg-body">
              <pre class="mail-body">{{ splitQuote(message.message).main }}</pre>
              <template v-if="splitQuote(message.message).quote">
                <button
                  v-if="!quoteOpen[message.id]"
                  class="quote-toggle"
                  type="button"
                  title="Show quoted text"
                  @click="toggleQuote(message.id)"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" v-html="ICONS.dots"></svg>
                </button>
                <pre v-else class="mail-body quote-block" @click="toggleQuote(message.id)">{{ splitQuote(message.message).quote }}</pre>
              </template>
            </div>
          </article>

          <div v-if="inlineOpen" class="inline-wrap">
            <span
              class="thread-avatar inline-avatar"
              :style="{ background: avatarColor({ sender_id: auth.user?.id }) }"
            >{{ avatarText({ sender_name: auth.user?.full_name }) }}</span>
            <div class="inline-editor">
              <p v-if="inlineError" class="error">{{ inlineError }}</p>

              <div class="inline-head">
                <span class="inline-mode">
                  <button class="icon-btn" type="button" :title="inlineModeLabel" @click="inlineModeMenu = !inlineModeMenu">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS[inlineModeIcon]"></svg>
                    <svg class="inline-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.caret"></svg>
                  </button>
                  <span v-if="inlineModeMenu" class="inline-mode-menu">
                    <button
                      v-for="mode in INLINE_MODES"
                      :key="mode.key"
                      type="button"
                      :class="{ on: mode.key === inlineMode }"
                      @click="openInline(mode.key)"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS[mode.icon]"></svg>
                      {{ mode.label }}
                    </button>
                  </span>
                </span>
                <button
                  v-if="!inlineRecipientsOpen"
                  class="inline-recipients-summary"
                  type="button"
                  title="Edit recipients"
                  @click="inlineRecipientsOpen = true"
                >
                  {{ namesOf(inlineTo) || 'Add recipients...' }}
                  <span v-if="inlineCc.length" class="muted small"> +{{ inlineCc.length }} cc</span>
                  <span v-if="inlineBcc.length" class="muted small"> +{{ inlineBcc.length }} bcc</span>
                </button>
                <button class="icon-btn inline-popout" type="button" title="Pop out to full composer" @click="popOutInline">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.popout"></svg>
                </button>
              </div>

              <div v-if="inlineRecipientsOpen" class="inline-recipients">
                <div class="composer-row inline-row">
                  <span class="composer-label">To</span>
                  <RecipientField v-model="inlineTo" :directory="directory" :exclude-id="auth.user?.id" />
                  <button class="ccbcc-toggle" type="button" @click="showInlineCc = !showInlineCc">CC</button>
                  <button class="ccbcc-toggle" type="button" @click="showInlineBcc = !showInlineBcc">BCC</button>
                  <button class="ccbcc-toggle" type="button" title="Collapse recipients" @click="inlineRecipientsOpen = false">Done</button>
                </div>
                <div v-if="showInlineCc" class="composer-row inline-row">
                  <span class="composer-label">Cc</span>
                  <RecipientField v-model="inlineCc" :directory="directory" :exclude-id="auth.user?.id" placeholder="Add Cc..." />
                </div>
                <div v-if="showInlineBcc" class="composer-row inline-row">
                  <span class="composer-label">Bcc</span>
                  <RecipientField v-model="inlineBcc" :directory="directory" :exclude-id="auth.user?.id" placeholder="Add Bcc..." />
                </div>
              </div>
              <div v-if="inlineMode === 'forward'" class="composer-row inline-row">
                <input v-model="inlineSubject" type="text" class="composer-subject" placeholder="Subject" />
              </div>

              <textarea v-model="inlineBody" class="inline-text" placeholder="Write your reply..."></textarea>
              <template v-if="inlineQuote.trim()">
                <button
                  class="quote-toggle"
                  type="button"
                  :title="inlineQuoteOpen ? 'Hide quoted text' : 'Show quoted text'"
                  @click="inlineQuoteOpen = !inlineQuoteOpen"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" v-html="ICONS.dots"></svg>
                </button>
                <textarea v-if="inlineQuoteOpen" v-model="inlineQuote" class="inline-quote-text"></textarea>
              </template>

              <div class="inline-foot">
                <button class="btn" type="button" :disabled="inlineSending" @click="submitInline">
                  {{ inlineSending ? 'Sending...' : 'Send' }}
                </button>
                <span class="inline-foot-spacer"></span>
                <button class="icon-btn tb-trash" type="button" title="Discard" @click="discardInline">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.trash"></svg>
                </button>
              </div>
            </div>
          </div>

          <div v-else class="thread-actions">
            <template v-if="isUserThread">
              <button class="pill-btn" type="button" @click="openInline('reply')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.reply"></svg>
                Reply
              </button>
              <button class="pill-btn" type="button" @click="openInline('replyAll')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.replyAll"></svg>
                Reply all
              </button>
              <button class="pill-btn" type="button" @click="openInline('forward')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.forward"></svg>
                Forward
              </button>
            </template>
            <router-link v-else-if="selected.ticket_id" :to="`/tickets/${selected.ticket_id}`" class="pill-btn">
              Open ticket
            </router-link>
          </div>
        </div>
      </template>

      <div v-else class="reader-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 4h16v16H4z" />
          <path d="m22 6-10 7L2 6" />
        </svg>
        <p class="muted">Select a conversation to read it here.</p>
      </div>
    </section>

    <aside class="mail-rail">
      <button class="btn mail-compose" type="button" @click="openCompose()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" v-html="ICONS.plus"></svg>
        New message
      </button>

      <nav class="mail-folders">
        <button
          v-for="item in FOLDERS"
          :key="item.key"
          type="button"
          class="mail-folder"
          :class="{ active: folder === item.key }"
          @click="switchFolder(item.key)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :style="{ color: item.color }" v-html="ICONS[item.icon]"></svg>
          <span>{{ item.label }}</span>
          <span v-if="folderCount(item.key)" class="mail-folder-count" :class="{ hot: item.key === 'inbox' }">
            {{ folderCount(item.key) }}
          </span>
        </button>
      </nav>
    </aside>

    <div v-if="composeOpen" class="composer" :class="{ minimized: composeMin, expanded: composeMax }">
      <div class="composer-head">
        <svg class="composer-grip" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="9" cy="6" r="1.4" /><circle cx="15" cy="6" r="1.4" />
          <circle cx="9" cy="12" r="1.4" /><circle cx="15" cy="12" r="1.4" />
          <circle cx="9" cy="18" r="1.4" /><circle cx="15" cy="18" r="1.4" />
        </svg>
        <strong>{{ composeThreadId != null ? composeSubject || 'Reply' : 'New message' }}</strong>
        <span class="composer-head-actions">
          <button class="icon-btn" type="button" title="Minimize" @click="composeMin = !composeMin; composeMax = false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14" /></svg>
          </button>
          <button class="icon-btn" type="button" title="Expand" @click="composeMax = !composeMax; composeMin = false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6" /><path d="M9 21H3v-6" /><path d="M21 3l-7 7" /><path d="M3 21l7-7" /></svg>
          </button>
          <button class="icon-btn" type="button" title="Close" @click="discardCompose">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </span>
      </div>

      <div v-show="!composeMin" class="composer-body">
        <p v-if="composeError" class="error composer-error">{{ composeError }}</p>

        <div class="composer-row">
          <span class="composer-label">From</span>
          <span class="composer-from">{{ auth.user?.full_name }} &lt;{{ auth.user?.email }}&gt;</span>
        </div>

        <div class="composer-row">
          <span class="composer-label">To</span>
          <RecipientField v-model="composeTo" :directory="directory" :exclude-id="auth.user?.id" />
          <button class="ccbcc-toggle" type="button" @click="showCc = !showCc">CC</button>
          <button class="ccbcc-toggle" type="button" @click="showBcc = !showBcc">BCC</button>
        </div>

        <div v-if="showCc" class="composer-row">
          <span class="composer-label">Cc</span>
          <RecipientField v-model="composeCc" :directory="directory" :exclude-id="auth.user?.id" placeholder="Add Cc..." />
        </div>

        <div v-if="showBcc" class="composer-row">
          <span class="composer-label">Bcc</span>
          <RecipientField v-model="composeBcc" :directory="directory" :exclude-id="auth.user?.id" placeholder="Add Bcc..." />
        </div>

        <div class="composer-row">
          <input v-model="composeSubject" type="text" placeholder="Subject" class="composer-subject" />
        </div>

        <textarea v-model="composeBody" class="composer-text" placeholder="Write your message..."></textarea>

        <div class="composer-foot">
          <button class="icon-btn tb-trash" type="button" title="Discard" @click="discardCompose">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONS.trash"></svg>
          </button>
          <span class="muted small">{{ sending ? 'Sending...' : 'Internal mail · not sent yet' }}</span>
          <button class="btn composer-send" type="button" :disabled="sending" @click="submitCompose">
            {{ sending ? 'Sending...' : 'Send' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
