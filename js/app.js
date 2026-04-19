// PRD Copilot 主入口 — 加载所有模块并启动应用
// 使用 ES modules 从 js/ 目录加载重构后的模块

import { PRD_SECTIONS, PRD_OPTIONS, getSection, getGuidance, getSchema, createEmptyPRD, createSamplePRD, genId } from './js/core/schema.js';
import { isTemplate, hasReal, len, calculateCompleteness, getFieldProgress, getScoreLevel, levelColor } from './js/core/scoring.js';
import { saveProject, loadProject, loadAllScores, deleteProject, clearAll, saveMeta, loadMeta, removeMeta } from './js/storage/repository.js';
import { ACTIONS } from './js/state/actions.js';
import { createInitialState, prdReducer } from './js/state/reducer.js';
import { callChatAPI, isReasoningModel } from './js/ai/client.js';
import { buildChatPrompt, buildExtractPrompt, buildDecomposePrompt } from './js/ai/prompts.js';
import { forceShortMsg, parseExtraction, parseExtractResult, parseDecomposeResult } from './js/ai/parser.js';

// ── 将模块注入全局，供 index.html 中的 inline script 使用 ──
// 这样可以渐进式迁移：UI 组件仍在 index.html 中，但数据和逻辑来自模块
window.__PRD_MODULES = {
  PRD_SECTIONS, PRD_OPTIONS, getSection, getGuidance, getSchema,
  createEmptyPRD, createSamplePRD, genId,
  isTemplate, hasReal, len, calculateCompleteness, getFieldProgress, getScoreLevel, levelColor,
  saveProject, loadProject, loadAllScores, deleteProject, clearAll, saveMeta, loadMeta, removeMeta,
  ACTIONS, createInitialState, prdReducer,
  callChatAPI, isReasoningModel,
  buildChatPrompt, buildExtractPrompt, buildDecomposePrompt,
  forceShortMsg, parseExtraction, parseExtractResult, parseDecomposeResult,
};

// 兼容层：旧代码使用全局 SECTIONS/SECTION_SCHEMAS 等
window.SECTIONS = PRD_SECTIONS;
window.STATUS_OPTIONS = PRD_OPTIONS.status;
window.PRIORITY_OPTIONS = PRD_OPTIONS.priority;
window.KANO_OPTIONS = PRD_OPTIONS.kanoType;
window.GUIDANCE_DATA = {};
PRD_SECTIONS.forEach(s => { if (s.guidance) window.GUIDANCE_DATA[s.key] = s.guidance; });
window.SECTION_SCHEMAS = {};
PRD_SECTIONS.forEach(s => {
  window.SECTION_SCHEMAS[s.key] = { label: s.name, fields: s.fields, arrayFields: s.arrayFields, nfrCategories: s.nfrCategories, nfrFields: s.nfrFields };
});
window.__SECTION_SCHEMAS = window.SECTION_SCHEMAS;

// 通知 index.html 模块已加载完成
window.dispatchEvent(new Event('prd-modules-ready'));
console.log('%c[PRD Copilot] 模块化架构加载完成', 'color:#1b61c9;font-weight:bold');
