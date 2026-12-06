const settingService = require('../settings/setting.service');
const groupService = require('../groups/group.service');
const categoryService = require('../categories/category.service');
const kbService = require('../kb/kb.service');
const chatService = require('../chat/chat.service');

const MAX_DESCRIPTION_CHARS = 3000;

function stripHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// Models sometimes wrap JSON in prose or code fences — take the outermost object.
function parseJsonReply(reply) {
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(reply.slice(start, end + 1));
  } catch {
    return null;
  }
}

// Asks the configured AI provider to route the issue, then validates the answer
// against the real group/category catalog. Never auto-applies: the UI shows the
// result as a dismissable suggestion.
async function suggestCategory({ subject, description }) {
  const config = await settingService.getChatbotConfig();
  if (!config.apiKey) return { suggestion: null, unavailable: 'not-configured' };

  const [groups, categories] = await Promise.all([
    groupService.findOptions(),
    categoryService.findAll(),
  ]);
  if (!groups.length) return { suggestion: null, unavailable: 'no-categories' };

  const groupById = new Map(groups.map((group) => [group.id, group]));
  const labelByCategory = new Map();

  // Ground the routing in the Knowledge Base: every category carries the KB
  // articles filed under it, so the model matches the issue against real
  // knowledge, not just category names.
  const useKb = await settingService.isKbEnabled();
  const articles = useKb ? await kbService.findAllPublished() : [];
  const titlesByCategory = new Map();
  const titlesByGroup = new Map();
  const pushTitle = (map, key, title) => {
    if (key == null) return;
    const list = map.get(key) || [];
    if (list.length < 3) list.push(String(title).slice(0, 80));
    map.set(key, list);
  };
  for (const article of articles) {
    pushTitle(titlesByCategory, article.category_id, article.title);
    pushTitle(titlesByGroup, article.group_id, article.title);
  }
  const kbSuffix = (map, key) => {
    const titles = map.get(key);
    return titles && titles.length ? ` [KB: ${titles.join('; ')}]` : '';
  };

  const catalog = [];
  for (const group of groups) {
    catalog.push(`group ${group.id}: ${group.name}${kbSuffix(titlesByGroup, group.id)}`);
    for (const category of categories.filter((item) => item.group_id === group.id)) {
      const path = category.parent_name
        ? `${category.parent_name} > ${category.name}`
        : category.name;
      labelByCategory.set(category.id, `${group.name} > ${path}`);
      catalog.push(`  category ${category.id}: ${path}${kbSuffix(titlesByCategory, category.id)}`);
    }
  }

  const issueText = stripHtml(description).slice(0, MAX_DESCRIPTION_CHARS);
  const context = useKb
    ? (await chatService.buildContext(`${stripHtml(subject)} ${issueText}`, { useKb: true })).slice(0, 6000)
    : '';

  const messages = [
    {
      role: 'system',
      content:
        'You are a helpdesk ticket router. Ground your decision in the Knowledge Base: each catalog entry lists the KB articles filed under it, and KNOWLEDGE SOURCES gives relevant excerpts and past resolved cases.\n' +
        'Match the issue against that knowledge first; pick the category whose KB coverage addresses the problem. Only fall back to name semantics when the Knowledge Base has nothing relevant.\n\n' +
        'CATALOG:\n' +
        catalog.join('\n') +
        (context ? `\n\nKNOWLEDGE SOURCES:\n${context}` : '') +
        '\n\nReply with ONLY a JSON object, no markdown: {"category_id": <id or null>, "group_id": <id or null>, "reason": "<one short sentence citing the KB evidence or the lack of it>"}.\n' +
        'Prefer the most specific category; use group_id only when no category fits. Use null for both when nothing fits.',
    },
    {
      role: 'user',
      content: `Subject: ${stripHtml(subject).slice(0, 255)}\nIssue: ${issueText}`,
    },
  ];

  let reply;
  try {
    reply = await chatService.callProvider(config, messages, config.model);
  } catch (err) {
    return { suggestion: null, unavailable: err.message || 'AI provider error' };
  }

  const parsed = parseJsonReply(reply);
  if (!parsed) return { suggestion: null, unavailable: 'Unreadable AI response' };

  const categoryId = Number(parsed.category_id);
  const groupId = Number(parsed.group_id);
  const reason = String(parsed.reason || '').slice(0, 200);

  if (Number.isInteger(categoryId) && labelByCategory.has(categoryId)) {
    return { suggestion: { value: `c:${categoryId}`, label: labelByCategory.get(categoryId), reason } };
  }
  if (Number.isInteger(groupId) && groupById.has(groupId)) {
    return { suggestion: { value: `g:${groupId}`, label: groupById.get(groupId).name, reason } };
  }
  return { suggestion: null };
}

module.exports = { suggestCategory };
