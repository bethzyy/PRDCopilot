// Reducer — 统一状态管理，按职责分区
import { ACTIONS } from './actions.js';
import { createEmptyPRD, createSamplePRD, genId } from '../core/schema.js';
import { calculateCompleteness, isTemplate } from '../core/scoring.js';

// ── 初始状态 ──────────────────────────────────────────────

export function createInitialState() {
  const vid = 'v_default';
  const sampleData = createSamplePRD();
  return {
    versions: [{ id: vid, name: '智能办公助手', createdAt: new Date().toISOString(), changelog: [], description: '面向职场白领的AI办公效率提升工具', source: 'sample', productName: '智能办公助手', updatedAt: new Date().toISOString() }],
    activeVersionId: vid,
    prdDataMap: { [vid]: sampleData },
    scoresMap: { [vid]: calculateCompleteness(sampleData) },
    chatHistories: {},
    chatVersion: 7,
    ui: {
      currentStep: 1, view: 'home', theme: 'light', sidebarCollapsed: false,
      guidanceVisible: true, activeModal: null, modalData: null, userNickname: '',
      lastSaved: null, saveStatus: 'idle', toasts: [], apiKey: '',
      apiEndpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
      apiModel: 'glm-4-airx', chatLoading: false, homeLoading: false,
      homeStreamText: '', todoList: [], homeDraft: '', homeDecomposed: null,
      focusedSection: null, pendingUpdates: { items: [], timestamp: null },
    },
  };
}

// ── PRD 数据更新辅助 ──────────────────────────────────────

function updatePRD(state, vid, updater) {
  const oldData = state.prdDataMap[vid];
  const newData = updater(oldData);
  const newScores = calculateCompleteness(newData);
  return {
    ...state,
    prdDataMap: { ...state.prdDataMap, [vid]: newData },
    scoresMap: { ...state.scoresMap, [vid]: newScores },
    versions: state.versions.map(v => v.id === vid ? { ...v, updatedAt: new Date().toISOString(), productName: (newData.overview && newData.overview.productName) || v.productName } : v),
  };
}

// ── 模板替换逻辑 ──────────────────────────────────────────

function findTemplateIndex(arr, af) {
  if (!af) return -1;
  for (let i = 0; i < arr.length; i++) {
    if (af.itemFields.some(f => isTemplate(arr[i][f.key] || ''))) return i;
  }
  return -1;
}

function findLastIncomplete(arr, af) {
  if (!af) return -1;
  for (let i = arr.length - 1; i >= 0; i--) {
    if (af.itemFields.some(f => {
      const val = (arr[i][f.key] || '').trim();
      return f.required && (!val || isTemplate(val));
    })) return i;
  }
  return -1;
}

// ── 主 Reducer ────────────────────────────────────────────

export function prdReducer(state, action) {
  const p = action.payload || {};
  let ns;

  switch (action.type) {
    // ── PRD 数据操作 ────────────────────────────
    case ACTIONS.UPDATE_FIELD: {
      ns = updatePRD(state, p.versionId, d => ({ ...d, [p.section]: { ...(d[p.section] || {}), [p.field]: p.value } }));
      break;
    }
    case ACTIONS.ADD_ITEM: {
      ns = updatePRD(state, p.versionId, d => {
        const secData = d[p.section] || {};
        const arr = [...(secData[p.field] || [])];
        // 自动模板替换
        const schema = (window.__SECTION_SCHEMAS || {})[p.section];
        const af = schema && schema.arrayFields && schema.arrayFields.find(a => a.key === p.field);
        const replaceIdx = findTemplateIndex(arr, af);
        if (replaceIdx >= 0) {
          arr[replaceIdx] = { ...arr[replaceIdx], ...p.item, id: arr[replaceIdx].id || genId(p.field.charAt(0)) };
        } else {
          arr.push({ ...p.item, id: genId(p.field.charAt(0)) });
        }
        return { ...d, [p.section]: { ...secData, [p.field]: arr } };
      });
      break;
    }
    case ACTIONS.UPDATE_ITEM: {
      ns = updatePRD(state, p.versionId, d => {
        const secData = d[p.section] || {};
        const arr = [...(secData[p.field] || [])];
        arr[p.index] = { ...arr[p.index], ...p.data };
        return { ...d, [p.section]: { ...secData, [p.field]: arr } };
      });
      break;
    }
    case ACTIONS.REMOVE_ITEM: {
      ns = updatePRD(state, p.versionId, d => {
        const secData = d[p.section] || {};
        const arr = [...(secData[p.field] || [])];
        arr.splice(p.index, 1);
        return { ...d, [p.section]: { ...secData, [p.field]: arr } };
      });
      break;
    }
    case ACTIONS.REORDER_ITEMS: {
      ns = updatePRD(state, p.versionId, d => {
        const arr = [...(d[p.section][p.field] || [])];
        const [moved] = arr.splice(p.fromIdx, 1);
        arr.splice(p.toIdx, 0, moved);
        return { ...d, [p.section]: { ...d[p.section], [p.field]: arr } };
      });
      break;
    }
    case ACTIONS.UPDATE_LAST_INCOMPLETE: {
      ns = updatePRD(state, p.versionId, d => {
        const secData = d[p.section] || {};
        const arr = [...(secData[p.arrayKey] || [])];
        const schema = (window.__SECTION_SCHEMAS || {})[p.section];
        const af = schema && schema.arrayFields && schema.arrayFields.find(a => a.key === p.arrayKey);
        const targetIdx = findLastIncomplete(arr, af);
        if (targetIdx >= 0) {
          arr[targetIdx] = { ...arr[targetIdx], ...p.fields };
        } else {
          arr.push({ ...p.fields, id: genId(p.arrayKey.charAt(0)) });
        }
        return { ...d, [p.section]: { ...secData, [p.arrayKey]: arr } };
      });
      break;
    }
    case ACTIONS.UPDATE_NFR: {
      ns = updatePRD(state, p.versionId, d => ({ ...d, nonfunctional: { ...d.nonfunctional, [p.category]: { ...d.nonfunctional[p.category], ...p.data } } }));
      break;
    }
    case ACTIONS.UPDATE_ACCEPTANCE_SCENARIO: {
      ns = updatePRD(state, p.versionId, d => {
        const arr = [...d.acceptance.scenarios];
        arr[p.index] = { ...arr[p.index], text: p.text };
        return { ...d, acceptance: { ...d.acceptance, scenarios: arr } };
      });
      break;
    }
    case ACTIONS.ADD_ACCEPTANCE_SCENARIO: {
      ns = updatePRD(state, p.versionId, d => ({ ...d, acceptance: { ...d.acceptance, scenarios: [...(d.acceptance.scenarios || []), { id: genId('a'), text: '' }] } }));
      break;
    }
    case ACTIONS.REMOVE_ACCEPTANCE_SCENARIO: {
      ns = updatePRD(state, p.versionId, d => {
        const arr = [...(d.acceptance.scenarios || [])];
        arr.splice(p.index, 1);
        return { ...d, acceptance: { ...d.acceptance, scenarios: arr } };
      });
      break;
    }
    case ACTIONS.IMPORT_REQS: {
      ns = updatePRD(state, p.versionId, d => ({ ...d, requirements: { items: p.items } }));
      break;
    }

    // ── 版本管理 ────────────────────────────────
    case ACTIONS.CREATE_VERSION: {
      const nv = { id: genId('v'), name: p.name || 'v1.0', createdAt: new Date().toISOString(), changelog: [] };
      const baseData = p.basedOn ? JSON.parse(JSON.stringify(state.prdDataMap[p.basedOn] || createEmptyPRD())) : createEmptyPRD();
      ns = { ...state, versions: [...state.versions, nv], activeVersionId: nv.id, prdDataMap: { ...state.prdDataMap, [nv.id]: baseData }, scoresMap: { ...state.scoresMap, [nv.id]: calculateCompleteness(baseData) } };
      break;
    }
    case ACTIONS.SWITCH_VERSION: ns = { ...state, activeVersionId: p.versionId }; break;
    case ACTIONS.DELETE_VERSION: {
      if (state.versions.length <= 1) return state;
      const nv = state.versions.filter(v => v.id !== p.versionId);
      const nps = { ...state.prdDataMap }; delete nps[p.versionId];
      const nss = { ...state.scoresMap }; delete nss[p.versionId];
      ns = { ...state, versions: nv, activeVersionId: state.activeVersionId === p.versionId ? nv[0].id : state.activeVersionId, prdDataMap: nps, scoresMap: nss };
      break;
    }
    case ACTIONS.RENAME_VERSION: ns = { ...state, versions: state.versions.map(v => v.id === p.versionId ? { ...v, name: p.name } : v) }; break;
    case ACTIONS.ADD_CHANGELOG: ns = { ...state, versions: state.versions.map(v => v.id === p.versionId ? { ...v, changelog: [...(v.changelog || []), { time: new Date().toISOString(), user: state.ui.userNickname || '匿名', action: p.action }] } : v) }; break;

    // ── 项目 ────────────────────────────────────
    case ACTIONS.CREATE_PROJECT: {
      const npv = { id: genId('v'), name: p.name || '新项目', createdAt: new Date().toISOString(), changelog: [], description: p.description || '', source: p.source || 'manual', productName: p.name || '新项目', updatedAt: new Date().toISOString() };
      const npd = p.prdData || createEmptyPRD();
      ns = { ...state, versions: [...state.versions, npv], activeVersionId: npv.id, prdDataMap: { ...state.prdDataMap, [npv.id]: npd }, scoresMap: { ...state.scoresMap, [npv.id]: calculateCompleteness(npd) }, ui: { ...state.ui, view: 'editor', currentStep: 1 } };
      break;
    }
    case ACTIONS.UPDATE_PROJECT_META: {
      ns = { ...state, versions: state.versions.map(v => v.id === p.versionId ? { ...v, ...(p.name && { name: p.name }), ...(p.description && { description: p.description }), ...(p.productName && { productName: p.productName }) } : v) };
      break;
    }
    case ACTIONS.LOAD_PROJECT_DATA: {
      ns = { ...state, prdDataMap: { ...state.prdDataMap, [p.versionId]: p.prdData }, scoresMap: { ...state.scoresMap, [p.versionId]: p.scores || calculateCompleteness(p.prdData) }, chatHistories: { ...state.chatHistories, [p.versionId]: p.chatHistory || state.chatHistories[p.versionId] || {} } };
      break;
    }

    // ── UI 状态 ─────────────────────────────────
    case ACTIONS.SET_STEP: ns = { ...state, ui: { ...state.ui, currentStep: p.step } }; break;
    case ACTIONS.SET_VIEW: ns = { ...state, ui: { ...state.ui, view: p.view, currentStep: p.view === 'editor' ? 1 : state.ui.currentStep } }; break;
    case ACTIONS.TOGGLE_THEME: ns = { ...state, ui: { ...state.ui, theme: state.ui.theme === 'light' ? 'dark' : 'light' } }; break;
    case ACTIONS.TOGGLE_SIDEBAR: ns = { ...state, ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed } }; break;
    case ACTIONS.TOGGLE_GUIDANCE: ns = { ...state, ui: { ...state.ui, guidanceVisible: !state.ui.guidanceVisible } }; break;
    case ACTIONS.OPEN_MODAL: ns = { ...state, ui: { ...state.ui, activeModal: p.name, modalData: p.data || null } }; break;
    case ACTIONS.CLOSE_MODAL: ns = { ...state, ui: { ...state.ui, activeModal: null, modalData: null } }; break;
    case ACTIONS.SET_NICKNAME: ns = { ...state, ui: { ...state.ui, userNickname: p.value } }; break;
    case ACTIONS.SET_API_KEY: ns = { ...state, ui: { ...state.ui, apiKey: p.value } }; break;
    case ACTIONS.SET_UI_FIELD: ns = { ...state, ui: { ...state.ui, [p.field]: p.value } }; break;
    case ACTIONS.SET_FOCUSED_SECTION: ns = { ...state, ui: { ...state.ui, focusedSection: p.sectionKey } }; break;
    case ACTIONS.ADD_TOAST: {
      const toast = { id: genId('t'), message: p.message, type: p.type || 'info', ts: Date.now() };
      ns = { ...state, ui: { ...state.ui, toasts: [...state.ui.toasts, toast] } };
      break;
    }
    case ACTIONS.REMOVE_TOAST: ns = { ...state, ui: { ...state.ui, toasts: state.ui.toasts.filter(t => t.id !== p.id) } }; break;
    case ACTIONS.ADD_TODO: ns = { ...state, ui: { ...state.ui, todoList: [...state.ui.todoList, { id: genId('td'), text: p.text }] } }; break;
    case ACTIONS.REMOVE_TODO: ns = { ...state, ui: { ...state.ui, todoList: state.ui.todoList.filter(t => t.id !== p.id) } }; break;

    // ── 聊天 ────────────────────────────────────
    case ACTIONS.CHAT_SEND: {
      const hist = state.chatHistories || {};
      const verHist = hist[p.versionId] || {};
      const msgs = verHist[p.sectionKey] || [];
      ns = { ...state, chatHistories: { ...hist, [p.versionId]: { ...verHist, [p.sectionKey]: [...msgs, { role: 'user', text: p.text, ts: Date.now() }] } } };
      break;
    }
    case ACTIONS.CHAT_RECEIVE: {
      const hist = state.chatHistories || {};
      const verHist = hist[p.versionId] || {};
      const msgs = verHist[p.sectionKey] || [];
      ns = { ...state, chatHistories: { ...hist, [p.versionId]: { ...verHist, [p.sectionKey]: [...msgs, { role: p.partial ? 'system' : 'assistant', text: p.text, ts: Date.now() }] } } };
      break;
    }
    case ACTIONS.CHAT_CLEAR: {
      const hist = state.chatHistories || {};
      const verHist = hist[p.versionId] || {};
      ns = { ...state, chatHistories: { ...hist, [p.versionId]: { ...verHist, [p.sectionKey]: [] } } };
      break;
    }
    case ACTIONS.CHAT_SET_LOADING: ns = { ...state, ui: { ...state.ui, chatLoading: p.value } }; break;

    // ── 待确认更新 ──────────────────────────────
    case ACTIONS.SET_PENDING: ns = { ...state, ui: { ...state.ui, pendingUpdates: { items: p.items, timestamp: Date.now() } } }; break;
    case ACTIONS.CONFIRM_PENDING: {
      // 由 ChatPanel 负责执行确认的 actions，这里只清空 pending
      const remaining = p.ids ? state.ui.pendingUpdates.items.filter(i => !p.ids.includes(i.id)) : [];
      ns = { ...state, ui: { ...state.ui, pendingUpdates: { items: remaining, timestamp: Date.now() } } };
      break;
    }
    case ACTIONS.IGNORE_PENDING: {
      const remaining = p.ids ? state.ui.pendingUpdates.items.filter(i => !p.ids.includes(i.id)) : [];
      ns = { ...state, ui: { ...state.ui, pendingUpdates: { items: remaining, timestamp: Date.now() } } };
      break;
    }
    case ACTIONS.CLEAR_PENDING: ns = { ...state, ui: { ...state.ui, pendingUpdates: { items: [], timestamp: null } } }; break;

    // ── Home ────────────────────────────────────
    case ACTIONS.SET_HOME_LOADING: ns = { ...state, ui: { ...state.ui, homeLoading: p.value } }; break;
    case ACTIONS.SET_HOME_STREAM: ns = { ...state, ui: { ...state.ui, homeStreamText: p.text } }; break;
    case ACTIONS.SET_HOME_DRAFT: ns = { ...state, ui: { ...state.ui, homeDraft: p.text } }; break;
    case ACTIONS.SET_HOME_DECOMPOSED: ns = { ...state, ui: { ...state.ui, homeDecomposed: p.data } }; break;

    // ── 系统 ────────────────────────────────────
    case ACTIONS.LOAD_STATE: ns = { ...p.state }; break;
    case ACTIONS.RESET_ALL: ns = createInitialState(); break;
    case ACTIONS.INIT_SCORES: ns = { ...state, scoresMap: { ...state.scoresMap, ...p.scoresMap } }; break;
    case ACTIONS.MIGRATION_DONE: ns = { ...state, _needsMigration: false }; break;

    default: return state;
  }
  return ns;
}
