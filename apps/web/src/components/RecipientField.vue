<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  directory: { type: Array, default: () => [] },
  excludeId: { type: Number, default: null },
  placeholder: { type: String, default: 'Add recipients...' },
})

const emit = defineEmits(['update:modelValue'])

const query = ref('')
const open = ref(false)

const byId = computed(() => new Map(props.directory.map((user) => [user.id, user])))
const candidates = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.directory
    .filter((user) => user.id !== props.excludeId && !props.modelValue.includes(user.id))
    .filter((user) => !q || user.full_name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q))
    .slice(0, 8)
})

function add(user) {
  emit('update:modelValue', [...props.modelValue, user.id])
  query.value = ''
  open.value = false
}

function remove(id) {
  emit('update:modelValue', props.modelValue.filter((value) => value !== id))
}
</script>

<template>
  <div class="compose-to">
    <span v-for="id in modelValue" :key="id" class="compose-chip">
      {{ byId.get(id)?.full_name || id }}
      <button type="button" title="Remove" @click="remove(id)">×</button>
    </span>
    <input
      v-model="query"
      type="text"
      :placeholder="placeholder"
      @focus="open = true"
      @input="open = true"
      @blur="open = false"
    />
    <div v-if="open && candidates.length" class="compose-picker">
      <button v-for="user in candidates" :key="user.id" type="button" @mousedown.prevent="add(user)">
        <span>{{ user.full_name }}</span>
        <span class="muted small">{{ user.email }} · {{ user.role }}</span>
      </button>
    </div>
  </div>
</template>
