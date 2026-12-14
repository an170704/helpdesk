const AppError = require('../../utils/AppError');
const pool = require('../../config/db');
const businessHours = require('../../utils/businessHours');
const emailService = require('../email/email.service');
const inboundService = require('../email/inbound.service');
const settingService = require('./setting.service');
const demoService = require('./demo.service');

const { PROVIDERS, KEY_PROVIDER, KEY_BASE_URL, KEY_MODEL, KEY_API_KEY, KEY_CHATBOT_ENABLED, KEY_CHATBOT_USE_KB, KEY_CHATBOT_GUIDANCE, KEY_DEFAULT_BUSINESS_HOURS, KEY_DEFAULT_MAX_OPEN_TICKETS } = settingService;

const DEFAULT_MAX_OPEN_TICKETS = 5;

function maskKey(key) {
  if (!key) return '';
  return key.length <= 4 ? '••••' : `••••${key.slice(-4)}`;
}

async function getChatbot(req, res) {
  const config = await settingService.getChatbotConfig();
  const enabled = await settingService.isChatbotEnabled();
  const useKb = await settingService.isKbEnabled();
  const [guidance, documents] = await Promise.all([
    settingService.getChatbotGuidance(),
    settingService.listChatbotDocuments(),
  ]);

  res.json({
    settings: {
      provider: config.provider,
      baseUrl: config.baseUrl,
      model: config.model,
      apiKeySet: !!config.apiKey,
      apiKeyMasked: maskKey(config.apiKey),
      enabled,
      useKb,
      guidance,
      documents,
    },
  });
}

async function updateChatbot(req, res) {
  const { provider, base_url, model, api_key, enabled, use_kb, guidance } = req.body || {};

  if (enabled !== undefined) {
    if (typeof enabled !== 'boolean') {
      throw new AppError(400, 'enabled must be a boolean');
    }
    await settingService.setValue(KEY_CHATBOT_ENABLED, enabled ? 'true' : 'false');
  }

  if (use_kb !== undefined) {
    if (typeof use_kb !== 'boolean') {
      throw new AppError(400, 'use_kb must be a boolean');
    }
    await settingService.setValue(KEY_CHATBOT_USE_KB, use_kb ? 'true' : 'false');
  }

  if (guidance !== undefined) {
    if (typeof guidance !== 'string' || guidance.length > 5000) {
      throw new AppError(400, 'guidance must be a string up to 5000 characters');
    }
    await settingService.setValue(KEY_CHATBOT_GUIDANCE, guidance.trim());
  }

  if (provider !== undefined) {
    if (provider !== 'custom' && !PROVIDERS[provider]) {
      throw new AppError(400, 'Invalid provider');
    }
    await settingService.setValue(KEY_PROVIDER, provider);
  }

  if (base_url !== undefined) {
    const value = String(base_url).trim().replace(/\/+$/, '');
    if (!/^https?:\/\//.test(value)) {
      throw new AppError(400, 'base_url must start with http:// or https://');
    }
    await settingService.setValue(KEY_BASE_URL, value);
  }

  if (model !== undefined) {
    const value = String(model).trim();
    if (!value) {
      throw new AppError(400, 'model cannot be empty');
    }
    await settingService.setValue(KEY_MODEL, value);
  }

  if (api_key !== undefined) {
    const value = String(api_key).trim();
    if (value === '') {
      await settingService.remove(KEY_API_KEY);
    } else if (value.length < 10) {
      throw new AppError(400, 'API key looks too short');
    } else {
      await settingService.setValue(KEY_API_KEY, value);
    }
  }

  res.json({ message: 'Saved' });
}

async function readGeneralSettings() {
  const [businessHoursRaw, maxOpenTicketsRaw] = await Promise.all([
    settingService.getValue(KEY_DEFAULT_BUSINESS_HOURS),
    settingService.getValue(KEY_DEFAULT_MAX_OPEN_TICKETS),
  ]);

  let defaultBusinessHours = businessHours.DEFAULT_BUSINESS_HOURS;
  if (businessHoursRaw) {
    try {
      defaultBusinessHours = JSON.parse(businessHoursRaw);
    } catch {
      defaultBusinessHours = businessHours.DEFAULT_BUSINESS_HOURS;
    }
  }

  const defaultMaxOpenTickets =
    maxOpenTicketsRaw != null && /^\d+$/.test(maxOpenTicketsRaw)
      ? Number(maxOpenTicketsRaw)
      : DEFAULT_MAX_OPEN_TICKETS;

  return {
    default_business_hours: defaultBusinessHours,
    default_max_open_tickets: defaultMaxOpenTickets,
  };
}

async function getGeneral(req, res) {
  res.json(await readGeneralSettings());
}

async function updateGeneral(req, res) {
  const body = req.body || {};

  if (body.default_business_hours !== undefined) {
    const validated = businessHours.validateBusinessHours(body.default_business_hours);
    await settingService.setValue(KEY_DEFAULT_BUSINESS_HOURS, JSON.stringify(validated));
  }

  if (body.default_max_open_tickets !== undefined) {
    const value = Number(body.default_max_open_tickets);
    if (!Number.isInteger(value) || value < 0) {
      throw new AppError(400, 'default_max_open_tickets must be a non-negative integer');
    }
    await settingService.setValue(KEY_DEFAULT_MAX_OPEN_TICKETS, String(value));
  }

  res.json(await readGeneralSettings());
}

function validateDocumentId(id) {
  if (!/^\d+$/.test(id)) {
    throw new AppError(400, 'Invalid document ID');
  }
}

async function getEmail(req, res) {
  res.json(await getEmailConfigPublic());
}

async function updateEmail(req, res) {
  const { enabled, host, port, user, password, from, inboundEnabled, mailpitUrl } = req.body || {};

  if (enabled !== undefined) {
    if (typeof enabled !== 'boolean') throw new AppError(400, 'enabled must be a boolean');
    await settingService.setValue(settingService.KEY_EMAIL_ENABLED, enabled ? 'true' : 'false');
  }
  if (host !== undefined) {
    if (typeof host !== 'string' || host.length > 255) throw new AppError(400, 'Invalid SMTP host');
    await settingService.setValue(settingService.KEY_SMTP_HOST, host.trim());
  }
  if (port !== undefined) {
    const value = Number(port);
    if (!Number.isInteger(value) || value < 1 || value > 65535) {
      throw new AppError(400, 'SMTP port must be between 1 and 65535');
    }
    await settingService.setValue(settingService.KEY_SMTP_PORT, String(value));
  }
  if (user !== undefined) {
    if (typeof user !== 'string' || user.length > 255) throw new AppError(400, 'Invalid SMTP user');
    await settingService.setValue(settingService.KEY_SMTP_USER, user.trim());
  }
  if (password !== undefined) {
    if (typeof password !== 'string') throw new AppError(400, 'Invalid SMTP password');
    if (password) await settingService.setValue(settingService.KEY_SMTP_PASSWORD, password);
    else await settingService.remove(settingService.KEY_SMTP_PASSWORD);
  }
  if (from !== undefined) {
    if (typeof from !== 'string' || from.length > 255) throw new AppError(400, 'Invalid sender address');
    await settingService.setValue(settingService.KEY_SMTP_FROM, from.trim());
  }
  if (inboundEnabled !== undefined) {
    if (typeof inboundEnabled !== 'boolean') throw new AppError(400, 'inboundEnabled must be a boolean');
    await settingService.setValue(settingService.KEY_EMAIL_INBOUND_ENABLED, inboundEnabled ? 'true' : 'false');
  }
  if (mailpitUrl !== undefined) {
    if (typeof mailpitUrl !== 'string' || mailpitUrl.length > 255 || !/^https?:\/\//i.test(mailpitUrl.trim())) {
      throw new AppError(400, 'Mailpit URL must start with http:// or https://');
    }
    await settingService.setValue(settingService.KEY_MAILPIT_URL, mailpitUrl.trim().replace(/\/+$/, ''));
  }

  res.json(await getEmailConfigPublic());
}

async function getEmailConfigPublic() {
  const config = await settingService.getEmailConfig();
  return {
    email: {
      enabled: config.enabled,
      host: config.host,
      port: config.port,
      user: config.user,
      from: config.from,
      passwordSet: !!config.password,
      passwordMasked: maskKey(config.password),
      inboundEnabled: config.inboundEnabled,
      mailpitUrl: config.mailpitUrl,
    },
  };
}

async function testEmail(req, res) {
  const to = req.body?.to ? String(req.body.to).trim() : '';

  try {
    const result = await emailService.sendTestEmail({ to });
    res.json({ ok: true, message: `Test email sent to ${result.to}`, to: result.to });
  } catch (err) {
    res.json({ ok: false, message: err.message || 'Could not send test email' });
  }
}

async function listEmailOutbox(req, res) {
  const requested = Number(req.query.limit);
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 200) : 50;
  res.json({ emails: await emailService.listOutbox(limit) });
}

async function processEmailQueue(req, res) {
  // Manual "Process pending now" drains the queue in batches so operators are
  // not limited to one 50-message page per click.
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < 20; i++) {
    const r = await emailService.processOutbox(200);
    sent += r.sent;
    failed += r.failed;
    if (!r.sent && !r.failed) break;
  }
  res.json({ sent, failed });
}

async function retryEmail(req, res) {
  const { id } = req.params;
  if (!/^\d+$/.test(id)) throw new AppError(400, 'Invalid email ID');
  const email = await emailService.retryEmail(id);
  if (!email) throw new AppError(404, 'Email not found');
  res.json({ email });
}

async function getEmailOutboxItem(req, res) {
  const { id } = req.params;
  if (!/^\d+$/.test(id)) throw new AppError(400, 'Invalid email ID');
  const email = await emailService.getOutboxEmail(id);
  if (!email) throw new AppError(404, 'Email not found');
  res.json({ email });
}

async function getEmailInboundItem(req, res) {
  const { id } = req.params;
  if (!/^\d+$/.test(id)) throw new AppError(400, 'Invalid email ID');
  const email = await inboundService.getInboundEmail(id);
  if (!email) throw new AppError(404, 'Email not found');
  res.json({ email });
}

async function listEmailInbound(req, res) {
  const requested = Number(req.query.limit);
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 200) : 50;
  res.json({ emails: await inboundService.listInbound(limit) });
}

async function processEmailInbound(req, res) {
  try {
    res.json(await inboundService.processInbound(100));
  } catch (err) {
    res.json({ processed: 0, rejected: 0, ignored: 0, error: err.message || 'Could not poll the inbox' });
  }
}

async function createChatbotDocument(req, res) {
  const { filename, content } = req.body || {};
  const name = typeof filename === 'string' ? filename.trim() : '';
  const text = typeof content === 'string' ? content.trim() : '';

  if (!name || name.length > 255) {
    throw new AppError(400, 'filename is required (max 255 characters)');
  }
  if (!/\.(txt|md)$/i.test(name)) {
    throw new AppError(400, 'Only .txt and .md files are supported');
  }
  if (!text) {
    throw new AppError(400, 'File content is empty');
  }
  if (text.length > 20000) {
    throw new AppError(400, 'File content must not exceed 20000 characters');
  }

  const document = await settingService.createChatbotDocument({
    filename: name,
    content: text,
    uploadedBy: req.user.id,
  });
  res.status(201).json({ document });
}

async function updateChatbotDocument(req, res) {
  const { id } = req.params;
  validateDocumentId(id);

  const { is_active } = req.body || {};
  if (typeof is_active !== 'boolean') {
    throw new AppError(400, 'is_active must be a boolean');
  }

  const document = await settingService.setChatbotDocumentActive(id, is_active);
  if (!document) {
    throw new AppError(404, 'Document not found');
  }
  res.json({ document });
}

async function deleteChatbotDocument(req, res) {
  const { id } = req.params;
  validateDocumentId(id);

  const removed = await settingService.deleteChatbotDocument(id);
  if (!removed) {
    throw new AppError(404, 'Document not found');
  }
  res.status(204).end();
}

async function refreshExampleDue(req, res) {
  const { rows } = await pool.query(
    `UPDATE tickets
     SET due_at = now() + interval '2 days', updated_at = now()
     WHERE group_id IN (SELECT id FROM groups WHERE lower(name) = 'test')
       AND subject ILIKE 'Example %'
       AND status IN ('pending', 'in_progress')
     RETURNING id`
  );

  res.json({ updated: rows.length });
}

async function resetAgentLastAssigned(req, res) {
  const { rows } = await pool.query(
    `UPDATE users AS u
     SET last_assigned_at = v.last_assigned_at
     FROM (VALUES
       ('t1@company.com', timestamptz '2026-10-30 13:30:00+07'),
       ('t2@company.com', timestamptz '2026-10-30 14:00:00+07'),
       ('t3@company.com', timestamptz '2026-10-30 14:30:00+07'),
       ('t4@company.com', timestamptz '2026-10-30 15:00:00+07'),
       ('t5@company.com', timestamptz '2026-10-30 15:30:00+07'),
       ('t6@company.com', timestamptz '2026-10-30 16:00:00+07')
     ) AS v(email, last_assigned_at)
     WHERE u.email = v.email
     RETURNING u.id`
  );

  res.json({ updated: rows.length });
}

async function getDemoStatus(req, res) {
  res.json(await demoService.getDemoStatus());
}

async function setDemoTestMode(req, res) {
  const { enabled } = req.body || {};

  if (typeof enabled !== 'boolean') {
    throw new AppError(400, 'enabled must be a boolean');
  }

  const status = enabled
    ? await demoService.activateTestData(req.user.id)
    : await demoService.deactivateTestData();

  res.json(status);
}

async function createOverdueDemoTickets(req, res) {
  res.json(await demoService.createOverdueDemoTickets(req.user.id));
}

async function testChatbot(req, res) {
  const body = req.body || {};
  const config = await settingService.getChatbotConfig();

  const baseUrl = (body.base_url || config.baseUrl).replace(/\/+$/, '');
  const apiKey = body.api_key ? String(body.api_key).trim() : config.apiKey;

  const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};

  try {
    const response = await fetch(`${baseUrl}/models`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) {
      const data = await response.json().catch(() => null);
      const count = data && Array.isArray(data.data) ? data.data.length : 0;
      return res.json({
        ok: true,
        message: `Connection OK${count ? ` — ${count} model(s) available` : ''}`,
      });
    }

    const data = await response.json().catch(() => null);
    res.json({
      ok: false,
      message:
        (data && data.error && data.error.message) || `Provider returned HTTP ${response.status}`,
    });
  } catch (err) {
    res.json({ ok: false, message: `Could not reach the provider: ${err.message}` });
  }
}

module.exports = {
  getChatbot,
  updateChatbot,
  testChatbot,
  getGeneral,
  updateGeneral,
  createChatbotDocument,
  updateChatbotDocument,
  deleteChatbotDocument,
  getEmail,
  updateEmail,
  testEmail,
  listEmailOutbox,
  getEmailOutboxItem,
  processEmailQueue,
  retryEmail,
  listEmailInbound,
  getEmailInboundItem,
  processEmailInbound,
  refreshExampleDue,
  resetAgentLastAssigned,
  createOverdueDemoTickets,
  getDemoStatus,
  setDemoTestMode,
};
