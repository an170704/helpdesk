<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { getMe, updateMe } from '../../api/users'
import { getTickets } from '../../api/tickets'
import { getMyStats } from '../../api/stats'
import { formatDate } from '../../utils/format'
import { PRIORITY_LABEL, STATUS_LABEL } from '../../utils/status'
import { roleLabel } from '../../utils/roles'
import AvatarUpload from '../../components/AvatarUpload.vue'
import DropdownSelect from '../../components/DropdownSelect.vue'

const auth = useAuthStore()
const router = useRouter()

const loading = ref(true)
const error = ref('')
const notice = ref(null)
const user = ref(null)
const myGroups = ref([])
const tickets = ref([])
const myStats = ref(null)
const activeTab = ref('details')

const saving = ref(false)
const formError = ref('')
const form = ref({ full_name: '', email: '', phone: '', address: '', role: 'user', title: '' })

let noticeTimer = null

const ROLE_BADGE = { admin: 'badge-admin', technician: 'badge-tech', user: 'badge-user' }
const roleOptions = [
  { value: 'user', label: 'User' },
  { value: 'technician', label: 'Agent' },
  { value: 'admin', label: 'Admin' },
]

const createdTickets = computed(() => tickets.value.filter((t) => t.created_by === auth.user?.id))
const groupIds = computed(() => myGroups.value.map((group) => group.id))
const assignedTickets = computed(() =>
  tickets.value.filter(
    (t) => t.assigned_to === auth.user?.id || (!t.assigned_to && groupIds.value.includes(t.group_id))
  )
)
const showAssignedTab = computed(() => user.value?.role === 'technician')
const activeTickets = computed(() =>
  activeTab.value === 'assigned' ? assignedTickets.value : createdTickets.value
)

function formatCategory(ticket) {
  return [ticket.category_parent_name, ticket.category_name].filter(Boolean).join(' > ') || '-'
}

function showNotice(text, type = 'ok') {
  notice.value = { text, type }
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = null), 3500)
}

function syncForm() {
  if (!user.value) return
  form.value = {
    full_name: user.value.full_name,
    email: user.value.email,
    phone: user.value.phone || '',
    address: user.value.address || '',
    role: user.value.role,
    title: user.value.title || '',
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [me, list] = await Promise.all([getMe(), getTickets()])
    user.value = me.user
    myGroups.value = me.groups || []
    tickets.value = list
    syncForm()

    if (me.user.role === 'technician') {
      try {
        myStats.value = await getMyStats()
      } catch {
        myStats.value = null
      }
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load your profile'
  } finally {
    loading.value = false
  }
}

async function save() {
  formError.value = ''
  if (!form.value.full_name.trim()) {
    formError.value = 'Full name is required'
    return
  }

  saving.value = true
  try {
    const updated = await updateMe({
      full_name: form.value.full_name.trim(),
      phone: form.value.phone.trim() || null,
      address: form.value.address.trim() || null,
      title: form.value.role === 'technician' ? form.value.title.trim() || null : null,
    })
    user.value = updated
    auth.setUser({ ...auth.user, ...updated })
    syncForm()
    showNotice('Profile updated')
  } catch (err) {
    formError.value = err.response?.data?.message || 'Could not update your profile'
  } finally {
    saving.value = false
  }
}

async function onAvatarUploaded(url) {
  try {
    const updated = await updateMe({ avatar_url: url })
    user.value = { ...user.value, ...updated }
    auth.setUser({ ...auth.user, ...updated })
    showNotice('Avatar updated')
  } catch (err) {
    showNotice(err.response?.data?.message || 'Could not update your avatar', 'error')
  }
}

onMounted(load)
</script>

<template>
  <div>
    <button class="btn btn-ghost btn-small" @click="router.back()">Back</button>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading" class="muted">Loading...</p>

    <template v-else>
      <p v-if="notice" :class="notice.type === 'error' ? 'error' : 'notice-ok'">{{ notice.text }}</p>

      <div class="profile">
        <div class="profile-main">
          <div class="card profile-head">
            <AvatarUpload
              :src="user.avatar_url"
              :name="user.full_name"
              @uploaded="onAvatarUploaded"
              @error="showNotice($event, 'error')"
            />

            <div class="profile-info">
              <h2>
                {{ user.full_name }}
                <span class="badge" :class="ROLE_BADGE[user.role]">{{ roleLabel(user) }}</span>
              </h2>
              <p class="muted">{{ user.email }}</p>
              <p class="muted small">Member since {{ formatDate(user.created_at) }}</p>
            </div>
          </div>

          <div class="card">
            <div class="profile-tabs">
              <button :class="{ active: activeTab === 'details' }" @click="activeTab = 'details'">Details</button>
              <button :class="{ active: activeTab === 'created' }" @click="activeTab = 'created'">
                Tickets created ({{ createdTickets.length }})
              </button>
              <button
                v-if="showAssignedTab"
                :class="{ active: activeTab === 'assigned' }"
                @click="activeTab = 'assigned'"
              >
                Assigned tickets ({{ assignedTickets.length }})
              </button>
            </div>

            <template v-if="activeTab === 'details'">
              <form class="member-edit-form" @submit.prevent="save">
                <label for="p-fullName">Full name</label>
                <input id="p-fullName" v-model="form.full_name" type="text" placeholder="e.g. Nguyen Van A" />

                <label for="p-email">Email</label>
                <input id="p-email" v-model="form.email" type="text" disabled />

                <label for="p-phone">Phone (optional)</label>
                <input id="p-phone" v-model="form.phone" type="text" placeholder="e.g. 0901234567" />

                <label for="p-address">Address (optional)</label>
                <input id="p-address" v-model="form.address" type="text" placeholder="e.g. 123 Le Loi, District 1, HCMC" />

                <label for="p-role">Role</label>
                <DropdownSelect
                  id="p-role"
                  v-model="form.role"
                  :options="roleOptions"
                  :disabled="true"
                  aria-label="Role"
                />

                <template v-if="form.role === 'technician'">
                  <label for="p-title">Label (optional)</label>
                  <input id="p-title" v-model="form.title" type="text" placeholder="Agent (default)" />
                </template>

                <label class="checkbox-row">
                  <input type="checkbox" checked disabled />
                  Account active
                </label>

                <p v-if="formError" class="error">{{ formError }}</p>

                <div class="row form-actions">
                  <button class="btn" type="submit" :disabled="saving">
                    {{ saving ? 'Saving...' : 'Save changes' }}
                  </button>
                  <button class="btn btn-ghost" type="button" @click="syncForm">Cancel</button>
                </div>
              </form>
            </template>

            <template v-else>
              <p v-if="!activeTickets.length" class="muted">No tickets yet.</p>

              <div v-else class="table-wrap profile-history-view">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Category</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="ticket in activeTickets"
                      :key="ticket.id"
                      class="row-link"
                      @click="router.push(`/tickets/${ticket.id}`)"
                    >
                      <td class="mono">{{ ticket.id }}</td>
                      <td>{{ ticket.subject }}</td>
                      <td>
                        <span class="status-text" :class="`status-${ticket.status}`">
                          <span class="status-dot"></span>{{ STATUS_LABEL[ticket.status] || ticket.status }}
                        </span>
                      </td>
                      <td>
                        <span class="priority-text" :class="`priority-${ticket.priority}`">
                          {{ PRIORITY_LABEL[ticket.priority] }}
                        </span>
                      </td>
                      <td><span class="category-text">{{ formatCategory(ticket) }}</span></td>
                      <td class="muted small">{{ formatDate(ticket.created_at) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </div>
        </div>

        <aside class="card profile-details">
          <h3>Details</h3>

          <div class="detail-block">
            <span class="detail-label">Email</span>
            <span>{{ user.email }}</span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Phone</span>
            <span>{{ user.phone || '—' }}</span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Address</span>
            <span>{{ user.address || '—' }}</span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Tickets created</span>
            <span>{{ createdTickets.length }}</span>
          </div>

          <div v-if="assignedTickets.length" class="detail-block">
            <span class="detail-label">Assigned tickets</span>
            <span>{{ assignedTickets.length }}</span>
          </div>

          <div v-if="user.role === 'technician'" class="detail-block">
            <span class="detail-label">Max open tickets</span>
            <span>{{ user.max_open_tickets == null ? 'Default' : user.max_open_tickets }}</span>
          </div>

          <div v-if="user.role === 'technician'" class="detail-block">
            <span class="detail-label">Last assigned</span>
            <span>{{ user.last_assigned_at ? formatDate(user.last_assigned_at) : 'Never' }}</span>
          </div>

          <div v-if="myStats && myStats.csat.total" class="detail-block">
            <span class="detail-label">Satisfaction</span>
            <span>{{ myStats.csat.positivePercent }}% positive ({{ myStats.csat.total }} rating(s))</span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Role</span>
            <span class="badge" :class="ROLE_BADGE[user.role]">{{ roleLabel(user) }}</span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Status</span>
            <span class="badge" :class="user.is_active ? 'badge-green' : 'badge-red'">
              {{ user.is_active ? 'Active' : 'Locked' }}
            </span>
          </div>

          <div class="detail-block">
            <span class="detail-label">Member since</span>
            <span>{{ formatDate(user.created_at) }}</span>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>


