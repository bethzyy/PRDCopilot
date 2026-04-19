// AI 输出解析器 — JSON提取、容错、Action构建
import { PRD_SECTIONS, genId, createEmptyPRD } from '../core/schema.js';

// 字段key→中文label映射
const _fieldLabel = (() => {
  const map = {};
  PRD_SECTIONS.forEach(s => {
    (s.fields || []).forEach(f => { map[s.key + '.' + f.key] = f.label; });
    (s.arrayFields || []).forEach(af => { map[s.key + '.' + af.key] = af.label; });
    (s.nfrCategories || []).forEach(cat => { map[s.key + '.' + cat.key] = cat.label; });
  });
  return (sectionKey, fieldKey) => map[sectionKey + '.' + fieldKey] || fieldKey;
})();

// ── 强制截断（保证用户只看到简短对话） ─────────────────────

export function forceShortMsg(text) {
  if (!text) return text;
  let s = text.replace(/\n\s*\d+[\.\)、]\s*/g, '。').replace(/\n\s*[-*•]\s*/g, '，');
  s = s.replace(/\[请填写\]/g, '').replace(/\[请确认\]/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  if (!s) return s;
  const sentences = s.split(/(?<=[。！？!?])\s*/).filter(Boolean);
  if (sentences.length > 6) s = sentences.slice(0, 6).join('');
  if (s.length > 250) {
    const lastPunc = Math.max(s.lastIndexOf('。'), s.lastIndexOf('？'), s.lastIndexOf('！'), s.lastIndexOf('?'), s.lastIndexOf('!'));
    if (lastPunc > 20) s = s.substring(0, lastPunc + 1);
    else s = s.substring(0, 150);
  }
  return s || text.trim().substring(0, 150);
}

// ── AI对话输出解析（含 ---DATA--- 分隔符） ─────────────────

export function parseExtraction(aiText, defaultSectionKey) {
  const delimiter = '---DATA---';
  if (!aiText.includes(delimiter)) return { message: forceShortMsg(aiText), actions: [], systemNote: '', section: defaultSectionKey };

  const parts = aiText.split(delimiter).map(p => p.trim()).filter(p => p);
  let dataStr = '';
  let messageParts = [];
  parts.forEach(p => {
    if (!dataStr) {
      const cleaned = p.replace(/^\s*```json?\s*\n?/i, '').replace(/\n?\s*```\s*$/, '').trim();
      try { JSON.parse(cleaned); dataStr = cleaned; } catch (e) { messageParts.push(p); }
    } else {
      messageParts.push(p);
    }
  });

  let message = messageParts.length > 0 ? forceShortMsg(messageParts.join(' ')) : '';
  if (!message) message = '';
  let parsed;
  try { parsed = JSON.parse(dataStr); } catch (e) {
    const lastBrace = dataStr.lastIndexOf('}');
    if (lastBrace > 10) {
      try { parsed = JSON.parse(dataStr.substring(0, lastBrace + 1)); console.warn('[Parser] JSON截断修复成功'); }
      catch (e2) { console.warn('[Parser] JSON解析失败:', dataStr.substring(0, 100)); return { message, actions: [], systemNote: '', section: defaultSectionKey }; }
    } else return { message, actions: [], systemNote: '', section: defaultSectionKey };
  }

  let targetSection = parsed.section || defaultSectionKey;
  const mapped = PRD_SECTIONS.find(s => s.name === parsed.section || s.shortName === parsed.section);
  if (!mapped && parsed.section) targetSection = defaultSectionKey;
  if (mapped) targetSection = mapped.key;

  // 智能推断：如果 targetSection 无效（字段不存在于该板块），通过 addItems/updates 的字段名反推板块
  const inferSectionFromFields = () => {
    const allFields = [];
    if (parsed.updates) Object.keys(parsed.updates).forEach(k => allFields.push(k));
    if (parsed.addItems) Object.keys(parsed.addItems).forEach(k => allFields.push(k));
    if (allFields.length === 0) return null;
    for (const s of PRD_SECTIONS) {
      const hasField = allFields.every(f =>
        (s.fields || []).some(sf => sf.key === f) ||
        (s.arrayFields || []).some(af => af.key === f) ||
        (s.nfrCategories || []).some(nc => nc.key === f)
      );
      if (hasField && allFields.length > 0) return s.key;
    }
    return null;
  };
  // 验证 targetSection 的字段是否有效，无效则尝试推断
  const secObj = PRD_SECTIONS.find(s => s.key === targetSection);
  if (secObj) {
    const checkFields = [];
    if (parsed.addItems) Object.keys(parsed.addItems).forEach(k => checkFields.push(k));
    if (parsed.updates) Object.keys(parsed.updates).forEach(k => checkFields.push(k));
    const hasAllFields = checkFields.every(f =>
      (secObj.fields || []).some(sf => sf.key === f) ||
      (secObj.arrayFields || []).some(af => af.key === f)
    );
    if (!hasAllFields) {
      const inferred = inferSectionFromFields();
      if (inferred) targetSection = inferred;
    }
  }

  const actions = [];
  const filledFields = [];

  if (parsed.updates) {
    Object.entries(parsed.updates).forEach(([field, value]) => {
      if (typeof value === 'string' && value.trim()) {
        actions.push({ type: 'UPDATE_FIELD', field, value: value.trim() });
        filledFields.push(_fieldLabel(targetSection, field));
      } else if (Array.isArray(value)) {
        value.forEach(item => { if (item && typeof item === 'object') actions.push({ type: 'ADD_ITEM', field, item }); });
        if (value.length > 0) filledFields.push(_fieldLabel(targetSection, field) + '[' + value.length + '项]');
      } else if (value && typeof value === 'object') {
        actions.push({ type: 'UPDATE_FIELD', field, value: JSON.stringify(value) });
        filledFields.push(_fieldLabel(targetSection, field));
      }
    });
  }
  if (parsed.addItems) {
    Object.entries(parsed.addItems).forEach(([field, items]) => {
      if (Array.isArray(items)) {
        items.forEach(item => { if (item && typeof item === 'object') actions.push({ type: 'ADD_ITEM', field, item }); });
        filledFields.push(_fieldLabel(targetSection, field) + '[' + items.length + '项]');
      }
    });
  }
  if (parsed.updateItems) {
    Object.entries(parsed.updateItems).forEach(([field, items]) => {
      if (Array.isArray(items)) {
        items.forEach(item => {
          if (item && typeof item === 'object' && item.index !== undefined) {
            const idx = typeof item.index === 'number' ? item.index : parseInt(item.index);
            if (!isNaN(idx)) {
              const data = { ...item }; delete data.index;
              actions.push({ type: 'UPDATE_ITEM', field, index: idx, data });
              filledFields.push(_fieldLabel(targetSection, field) + '[' + (idx + 1) + '号]');
            }
          }
        });
      }
    });
  }
  if (parsed.nfrUpdates) {
    Object.entries(parsed.nfrUpdates).forEach(([category, data]) => {
      if (data && typeof data === 'object') actions.push({ type: 'UPDATE_NFR', category, data });
      filledFields.push(_fieldLabel('nonfunctional', category));
    });
  }

  const noteFields = filledFields.length > 5 ? filledFields.slice(0, 5).concat(['等' + filledFields.length + '项']) : filledFields;
  const secName = (PRD_SECTIONS.find(s => s.key === targetSection) || {}).name || targetSection;
  const systemNote = noteFields.length > 0 ? '已自动填写到【' + secName + '】: ' + noteFields.join(', ') : '';

  return { message, actions, systemNote, section: targetSection };
}

// ── 纯JSON提取解析（提取API的输出） ────────────────────────

export function parseExtractResult(rawText) {
  if (!rawText || !rawText.trim()) return { actions: [], section: null, systemNote: '' };
  let jsonStr = rawText.trim().replace(/^```json?\s*\n?/i, '').replace(/\n?\s*```\s*$/, '').trim();
  let parsed;
  try { parsed = JSON.parse(jsonStr); } catch (e) {
    const m = jsonStr.match(/\{[\s\S]*\}/);
    if (m) try { parsed = JSON.parse(m[0]); } catch (e2) { return { actions: [], section: null, systemNote: '' }; }
    else return { actions: [], section: null, systemNote: '' };
  }
  if (parsed.noUpdate) return { actions: [], section: null, systemNote: '' };
  // 复用 parseExtraction
  return parseExtraction('ok\n---DATA---\n' + JSON.stringify(parsed), 'overview');
}

// ── PRD分解结果解析 ───────────────────────────────────────

export function parseDecomposeResult(rawText) {
  let text = rawText.trim().replace(/^```json?\s*\n?/, '').replace(/\n?\s*```\s*$/, '').trim();
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) { try { parsed = JSON.parse(m[0]); } catch (e2) { return null; } }
    else return null;
  }
  if (!parsed || !parsed.overview) return null;
  const empty = createEmptyPRD();
  const result = {};
  for (const key of Object.keys(empty)) {
    if (parsed[key] && typeof parsed[key] === 'object') result[key] = { ...empty[key], ...parsed[key] };
    else result[key] = empty[key];
  }
  // 确保数组项有ID
  const ensureIds = (arr, prefix) => { if (!Array.isArray(arr)) return []; return arr.map(item => ({ ...item, id: item.id || genId(prefix) })); };
  if (result.goals && result.goals.items) result.goals.items = ensureIds(result.goals.items, 'g');
  if (result.users && result.users.personas) result.users.personas = ensureIds(result.users.personas, 'p');
  if (result.competition) {
    if (result.competition.directCompetitors) result.competition.directCompetitors = ensureIds(result.competition.directCompetitors, 'c');
    if (result.competition.indirectCompetitors) result.competition.indirectCompetitors = ensureIds(result.competition.indirectCompetitors, 'c');
  }
  if (result.alternatives && result.alternatives.options) result.alternatives.options = ensureIds(result.alternatives.options, 'o');
  if (result.scenarios && result.scenarios.items) result.scenarios.items = ensureIds(result.scenarios.items, 's');
  if (result.requirements && result.requirements.items) result.requirements.items = ensureIds(result.requirements.items, 'r');
  if (result.analytics && result.analytics.events) result.analytics.events = ensureIds(result.analytics.events, 'e');
  if (result.timeline && result.timeline.milestones) result.timeline.milestones = ensureIds(result.timeline.milestones, 'm');
  if (result.risks && result.risks.risks) result.risks.risks = ensureIds(result.risks.risks, 'rk');
  if (result.acceptance && result.acceptance.scenarios) result.acceptance.scenarios = ensureIds(result.acceptance.scenarios, 'a');
  return result;
}
