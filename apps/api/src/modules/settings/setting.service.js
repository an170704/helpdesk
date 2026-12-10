const pool = require('../../config/db');

const KEY_PROVIDER = 'llm_provider';
const KEY_BASE_URL = 'llm_base_url';
const KEY_MODEL = 'llm_model';
const KEY_API_KEY = 'llm_api_key';
const KEY_CHATBOT_ENABLED = 'chatbot_enabled';
const KEY_CHATBOT_USE_KB = 'chatbot_use_kb';
const KEY_CHATBOT_GUIDANCE = 'chatbot_guidance';
const KEY_EMAIL_ENABLED = 'email_enabled';
const KEY_SMTP_HOST = 'smtp_host';
const KEY_SMTP_PORT = 'smtp_port';
const KEY_SMTP_USER = 'smtp_user';
const KEY_SMTP_PASSWORD = 'smtp_password';
const KEY_SMTP_FROM = 'smtp_from';
const KEY_EMAIL_INBOUND_ENABLED = 'email_inbound_enabled';
const KEY_MAILPIT_URL = 'mailpit_url';
const KEY_DEFAULT_BUSINESS_HOURS = 'default_business_hours';
const KEY_DEFAULT_MAX_OPEN_TICKETS = 'default_max_open_tickets';
const KEY_DEMO_TEST_MODE = 'demo_test_mode';

const DEFAULT_PROVIDER = 'gemini';

// All presets speak the OpenAI-compatible chat completions format
const PROVIDERS = {
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-flash-latest',
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
  },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
  },
  deepseek: {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  ollama: {
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.1',
  },
};

async function getValue(key) {
  const { rows } = await pool.query('SELECT value FROM settings WHERE key = $1', [key]);
  return rows[0] ? rows[0].value : null;
}

async function setValue(key, value) {
  await pool.query(
    `INSERT INTO settings (key, value, updated_at)
     VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, value]
  );
}

async function remove(key) {
  await pool.query('DELETE FROM settings WHERE key = $1', [key]);
}

async function getChatbotConfig() {
  const [provider, baseUrl, model, apiKey] = await Promise.all([
    getValue(KEY_PROVIDER),
    getValue(KEY_BASE_URL),
    getValue(KEY_MODEL),
    getValue(KEY_API_KEY),
  ]);

  const active = provider && (provider === 'custom' || PROVIDERS[provider]) ? provider : DEFAULT_PROVIDER;
  const preset = PROVIDERS[active] || PROVIDERS[DEFAULT_PROVIDER];

  return {
    provider: active,
    baseUrl: baseUrl || preset.baseUrl,
    model: model || preset.model,
    apiKey: apiKey || '',
  };
}

// Chat widget is shown unless the admin explicitly turned it off
async function isChatbotEnabled() {
  const value = await getValue(KEY_CHATBOT_ENABLED);
  return value !== 'false';
}

// The Knowledge Base is used unless the admin turns it off for ticket-only answers
async function isKbEnabled() {
  const value = await getValue(KEY_CHATBOT_USE_KB);
  return value !== 'false';
}

// Returns the stored default schedule, or null when it was never customized
async function getDefaultBusinessHours() {
  const raw = await getValue(KEY_DEFAULT_BUSINESS_HOURS);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function getChatbotGuidance() {
  return (await getValue(KEY_CHATBOT_GUIDANCE)) || '';
}

async function getEmailConfig() {
  const [enabled, host, port, user, password, from, inboundEnabled, mailpitUrl] = await Promise.all([
    getValue(KEY_EMAIL_ENABLED),
    getValue(KEY_SMTP_HOST),
    getValue(KEY_SMTP_PORT),
    getValue(KEY_SMTP_USER),
    getValue(KEY_SMTP_PASSWORD),
    getValue(KEY_SMTP_FROM),
    getValue(KEY_EMAIL_INBOUND_ENABLED),
    getValue(KEY_MAILPIT_URL),
  ]);

  const parsedPort = Number(port);

  return {
    enabled: enabled === 'true',
    host: host || '',
    port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 1025,
    user: user || '',
    password: password || '',
    from: from || 'helpdesk@local.test',
    inboundEnabled: inboundEnabled === 'true',
    mailpitUrl: mailpitUrl || 'http://127.0.0.1:8025',
  };
}

async function isEmailEnabled() {
  return (await getValue(KEY_EMAIL_ENABLED)) === 'true';
}

async function listChatbotDocuments() {
  const { rows } = await pool.query(
    `SELECT id, filename, content, is_active, created_at, updated_at
     FROM chatbot_documents
     ORDER BY created_at DESC, id DESC`
  );
  return rows;
}

async function getActiveChatbotGuidance() {
  const [text, documents] = await Promise.all([
    getChatbotGuidance(),
    pool.query(
      `SELECT filename, content
       FROM chatbot_documents
       WHERE is_active = TRUE
       ORDER BY created_at ASC, id ASC`
    ),
  ]);

  const parts = [];
  if (text.trim()) parts.push(text.trim());
  for (const document of documents.rows) {
    parts.push(`### ${document.filename}\n${document.content}`);
  }

  return parts.join('\n\n').slice(0, 6000);
}

async function createChatbotDocument({ filename, content, uploadedBy }) {
  const { rows } = await pool.query(
    `INSERT INTO chatbot_documents (filename, content, uploaded_by)
     VALUES ($1, $2, $3)
     RETURNING id, filename, content, is_active, created_at, updated_at`,
    [filename, content, uploadedBy]
  );
  return rows[0];
}

async function setChatbotDocumentActive(id, isActive) {
  const { rows } = await pool.query(
    `UPDATE chatbot_documents
     SET is_active = $2, updated_at = now()
     WHERE id = $1
     RETURNING id, filename, content, is_active, created_at, updated_at`,
    [id, isActive]
  );
  return rows[0] || null;
}

async function deleteChatbotDocument(id) {
  const { rowCount } = await pool.query('DELETE FROM chatbot_documents WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = {
  KEY_PROVIDER,
  KEY_BASE_URL,
  KEY_MODEL,
  KEY_API_KEY,
  KEY_CHATBOT_ENABLED,
  KEY_CHATBOT_USE_KB,
  KEY_CHATBOT_GUIDANCE,
  KEY_EMAIL_ENABLED,
  KEY_SMTP_HOST,
  KEY_SMTP_PORT,
  KEY_SMTP_USER,
  KEY_SMTP_PASSWORD,
  KEY_SMTP_FROM,
  KEY_EMAIL_INBOUND_ENABLED,
  KEY_MAILPIT_URL,
  KEY_DEFAULT_BUSINESS_HOURS,
  KEY_DEFAULT_MAX_OPEN_TICKETS,
  KEY_DEMO_TEST_MODE,
  DEFAULT_PROVIDER,
  PROVIDERS,
  getValue,
  setValue,
  remove,
  getChatbotConfig,
  isChatbotEnabled,
  isKbEnabled,
  getDefaultBusinessHours,
  getChatbotGuidance,
  getEmailConfig,
  isEmailEnabled,
  listChatbotDocuments,
  getActiveChatbotGuidance,
  createChatbotDocument,
  setChatbotDocumentActive,
  deleteChatbotDocument,
};
