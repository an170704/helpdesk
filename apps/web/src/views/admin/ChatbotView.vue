<script setup>
import { onMounted, ref, watch } from 'vue'
import {
  deleteChatbotDocument,
  getChatbotSettings,
  saveChatbotSettings,
  testChatbot,
  toggleChatbotDocument,
  uploadChatbotDocument,
} from '../../api/settings'

const PROVIDER_PRESETS = {
  gemini: {
    label: 'Google Gemini (free tier)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-flash-latest',
  },
  groq: {
    label: 'Groq — Llama (free tier)',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
  },
  openrouter: {
    label: 'OpenRouter (free models available)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
  },
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
  },
  openai: {
    label: 'OpenAI (paid)',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  ollama: {
    label: 'Ollama — local, offline (no key needed)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.1',
  },
  custom: {
    label: 'Custom (OpenAI-compatible)',
    baseUrl: '',
    model: '',
  },
}

const settings = ref(null)
const loading = ref(true)
const saving = ref(false)
const testing = ref(false)
const error = ref('')
const notice = ref(null)

const provider = ref('gemini')
const baseUrl = ref('')
const model = ref('')
const apiKey = ref('')
const enabled = ref(true)
const useKb = ref(true)
const guidance = ref('')
const documents = ref([])
const savingGuidance = ref(false)
const uploadingDocument = ref(false)
const documentError = ref('')

let noticeTimer = null

function showNotice(text, type = 'ok') {
  notice.value = { text, type }
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = null), 5000)
}

watch(provider, (value) => {
  const preset = PROVIDER_PRESETS[value]
  if (!preset || value === 'custom') return

  baseUrl.value = preset.baseUrl
  model.value = preset.model
  showNotice(`Preset applied: ${preset.label}`, 'ok')
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    settings.value = await getChatbotSettings()
    provider.value = settings.value.provider
    baseUrl.value = settings.value.baseUrl
    model.value = settings.value.model
    enabled.value = settings.value.enabled !== false
    useKb.value = settings.value.useKb !== false
    guidance.value = settings.value.guidance || ''
    documents.value = settings.value.documents || []
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load settings'
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await saveChatbotSettings({
      provider: provider.value,
      base_url: baseUrl.value.trim(),
      model: model.value.trim(),
      enabled: enabled.value,
      use_kb: useKb.value,
      guidance: guidance.value,
      ...(apiKey.value.trim() && { api_key: apiKey.value.trim() }),
    })
    apiKey.value = ''
    showNotice('Saved')
    await load()
  } catch (err) {
    showNotice(err.response?.data?.message || 'Could not save', 'error')
  } finally {
    saving.value = false
  }
}

async function saveGuidance() {
  savingGuidance.value = true
  documentError.value = ''
  try {
    await saveChatbotSettings({ guidance: guidance.value })
    showNotice('Admin guidance saved')
  } catch (err) {
    documentError.value = err.response?.data?.message || 'Could not save admin guidance'
  } finally {
    savingGuidance.value = false
  }
}

async function onGuidanceFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  documentError.value = ''
  if (!/\.(txt|md)$/i.test(file.name)) {
    documentError.value = 'Only .txt and .md files are supported'
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    documentError.value = 'File must be 2 MB or smaller'
    return
  }

  uploadingDocument.value = true
  try {
    const content = await file.text()
    const document = await uploadChatbotDocument({ filename: file.name, content })
    documents.value.unshift(document)
    showNotice(`Uploaded ${document.filename}`)
  } catch (err) {
    documentError.value = err.response?.data?.message || 'Could not upload the guidance file'
  } finally {
    uploadingDocument.value = false
  }
}

async function toggleDocument(document) {
  documentError.value = ''
  try {
    const updated = await toggleChatbotDocument(document.id, !document.is_active)
    Object.assign(document, updated)
  } catch (err) {
    documentError.value = err.response?.data?.message || 'Could not update the document'
  }
}

async function removeDocument(document) {
  if (!window.confirm(`Delete ${document.filename}?`)) return
  documentError.value = ''
  try {
    await deleteChatbotDocument(document.id)
    documents.value = documents.value.filter((item) => item.id !== document.id)
    showNotice(`Deleted ${document.filename}`)
  } catch (err) {
    documentError.value = err.response?.data?.message || 'Could not delete the document'
  }
}

async function test() {
  testing.value = true
  try {
    const result = await testChatbot({
      base_url: baseUrl.value.trim() || undefined,
      api_key: apiKey.value.trim() || undefined,
    })
    showNotice(result.message, result.ok ? 'ok' : 'error')
  } catch (err) {
    showNotice(err.response?.data?.message || 'Could not run the test', 'error')
  } finally {
    testing.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="card chatbot-form">
    <div class="card-head">
      <h2>Chatbot settings</h2>
      <router-link to="/chatbot/transcripts" class="btn btn-ghost btn-small">
        Chat transcripts
      </router-link>
    </div>
    <p class="muted">
      Connect the help assistant to any OpenAI-compatible LLM provider. The key is stored server-side and never sent back in full.
    </p>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading" class="muted">Loading...</p>

    <template v-else>
      <p class="muted small">
        Current key:
        <b v-if="settings.apiKeySet" class="mono">{{ settings.apiKeyMasked }}</b>
        <span v-else>not configured</span>
      </p>

      <label class="checkbox-row">
        <input v-model="enabled" type="checkbox" />
        Show the HelpBot chat bubble to users
      </label>

      <label class="checkbox-row">
        <input v-model="useKb" type="checkbox" />
        Use the Knowledge Base (turn off to answer only from resolved tickets)
      </label>

      <div class="admin-guidance">
        <div class="admin-guidance-head">
          <div>
            <h3>Admin guidance</h3>
            <p class="muted small">
              Extra instructions for HelpBot: tone, scope, mandatory workflow or escalation wording.
              Uploaded .txt/.md files are treated as additional admin guidance.
            </p>
          </div>
          <label class="btn btn-ghost btn-small file-upload">
            {{ uploadingDocument ? 'Uploading...' : 'Upload .txt/.md' }}
            <input type="file" accept=".txt,.md,text/plain,text/markdown" :disabled="uploadingDocument" @change="onGuidanceFile" />
          </label>
        </div>

        <textarea
          v-model="guidance"
          rows="5"
          maxlength="5000"
          placeholder="e.g. Always answer in a concise, professional tone. For VPN issues, ask for the error code before suggesting steps."
        ></textarea>

        <div class="row form-actions">
          <button class="btn btn-small" type="button" :disabled="savingGuidance" @click="saveGuidance">
            {{ savingGuidance ? 'Saving...' : 'Save guidance' }}
          </button>
          <span class="muted small">{{ guidance.length }}/5000 characters</span>
        </div>

        <p v-if="documentError" class="error">{{ documentError }}</p>

        <ul v-if="documents.length" class="guidance-documents">
          <li v-for="document in documents" :key="document.id">
            <label class="checkbox-row">
              <input type="checkbox" :checked="document.is_active" @change="toggleDocument(document)" />
              <span>{{ document.filename }}</span>
            </label>
            <span class="muted small">{{ document.content.length }} chars</span>
            <button class="icon-btn icon-btn-danger" type="button" title="Delete file" @click="removeDocument(document)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </li>
        </ul>
      </div>

      <label for="provider">Provider</label>
      <select id="provider" v-model="provider">
        <option v-for="(preset, key) in PROVIDER_PRESETS" :key="key" :value="key">
          {{ preset.label }}
        </option>
      </select>

      <label for="baseUrl">API base URL</label>
      <input id="baseUrl" v-model="baseUrl" type="text" placeholder="https://..." />

      <label for="model">Model</label>
      <input id="model" v-model="model" type="text" placeholder="gemini-2.0-flash" />

      <label for="apiKey">API key</label>
      <input
        id="apiKey"
        v-model="apiKey"
        type="password"
        placeholder="Paste a new key to replace the current one"
      />
      <p class="field-hint muted small">
        Gemini: free key at aistudio.google.com. Groq: console.groq.com. Ollama: no key needed.
        Leave empty to keep the current key.
      </p>

      <p v-if="notice" :class="notice.type === 'error' ? 'error' : 'notice-ok'">{{ notice.text }}</p>

      <div class="row form-actions">
        <button class="btn" type="button" :disabled="saving" @click="save">
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
        <button class="btn btn-ghost" type="button" :disabled="testing" @click="test">
          {{ testing ? 'Testing...' : 'Test connection' }}
        </button>
      </div>
    </template>
  </section>
</template>
