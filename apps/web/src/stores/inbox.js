import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getUnreadCount } from '../api/notifications'

// Shared unread badge for the sidebar; InboxView keeps it in sync after reads
export const useInboxStore = defineStore('inbox', () => {
  const unread = ref(0)

  async function refresh() {
    try {
      unread.value = await getUnreadCount()
    } catch {
      // keep the previous badge on transient failures
    }
  }

  function setUnread(value) {
    unread.value = Math.max(0, value)
  }

  return { unread, refresh, setUnread }
})
