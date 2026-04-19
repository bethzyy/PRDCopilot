// AI Prompts — 对话提示词 + 提取提示词 + PRD分解提示词
import { PRD_SECTIONS } from '../core/schema.js';
import { calculateCompleteness, isTemplate } from '../core/scoring.js';

// ── 对话提示词（轻量，只聊天） ────────────────────────────

export function buildChatPrompt(focusedKey, prdData) {
  const ov = prdData ? (prdData.overview || {}) : {};
  const productSummary = [
    ov.productName ? '产品: ' + ov.productName : '',
    ov.targetUsers ? '目标用户: ' + ov.targetUsers : '',
    ov.valueProposition ? '核心价值: ' + ov.valueProposition : '',
  ].filter(Boolean).join(' | ');

  const focusedSection = PRD_SECTIONS.find(s => s.key === focusedKey);
  const sectionInfo = focusedSection ? buildSectionBrief(focusedKey, prdData) : '';

  const scores = prdData ? calculateCompleteness(prdData) : {};
  const weakNext = PRD_SECTIONS.filter(s => s.key !== focusedKey && scores['step' + s.num] > 0 && scores['step' + s.num] < 4).map(s => s.shortName + '(' + scores['step' + s.num] + '/5)');

  return `你是小搭，一个做了5年PM的老朋友，在咖啡厅帮朋友聊PRD。

## 规则
1. 每条回复3-5句话，微信聊天口吻，不用书面语
2. 每条最多问1个具体问题
3. 不用编号列表和项目符号，可以用顿号连接简短词组
4. 不说"以下是...""[请填写]""[请确认]"

## 你的性格
有专业判断，该坚持就坚持。偶尔开个小玩笑。

## 当前产品
${productSummary || '（用户还没说产品是什么）'}

## 当前聚焦板块：${focusedSection ? focusedSection.name : '未选择'}
${sectionInfo}
${weakNext.length > 0 ? '其他待改进板块: ' + weakNext.slice(0, 3).join('、') : '其他板块都不错！'}

## 对话策略
- 聚焦当前板块，一次只推进一个维度，聊透再换
- 先1句回应上文，再1-2句推进（诊断、建议或追问）
- 发现模板占位符时要追问补充真实细节
- 用户说跳过时先坚持一次，第二次才换板块
- 不要每轮换板块，同一个板块至少聊2-3轮`;
}

function buildSectionBrief(sectionKey, prdData) {
  const sec = prdData ? (prdData[sectionKey] || {}) : {};
  const section = PRD_SECTIONS.find(s => s.key === sectionKey);
  const scores = prdData ? calculateCompleteness(prdData) : {};
  const sc = section ? scores['step' + section.num] || 0 : 0;
  const lines = ['当前评分: ' + sc + '/5'];

  (section.fields || []).forEach(f => {
    const val = (sec[f.key] || '').trim();
    if (!val) lines.push(f.label + ': [空]');
    else if (isTemplate(val)) lines.push(f.label + ': [模板占位符] 需要替换');
    else lines.push(f.label + ': ' + (val.length > 60 ? val.substring(0, 60) + '...' : val));
  });
  (section.arrayFields || []).forEach(af => {
    const arr = sec[af.key] || [];
    lines.push(af.label + ': ' + (arr.length === 0 ? '[空]' : arr.length + '条'));
    arr.forEach((item, idx) => {
      af.itemFields.forEach(f => {
        const v = (item[f.key] || '').trim();
        if (!v) lines.push('  [' + idx + '] ' + f.label + ': [空]');
        else if (isTemplate(v)) lines.push('  [' + idx + '] ' + f.label + ': [模板] 需要替换');
        else if (v.length > 50) lines.push('  [' + idx + '] ' + f.label + ': ' + v.substring(0, 50) + '...');
        else lines.push('  [' + idx + '] ' + f.label + ': ' + v);
      });
    });
  });
  if (section.nfrCategories) {
    section.nfrCategories.forEach(cat => {
      const catData = sec[cat.key] || {};
      const desc = (catData.description || '').trim();
      const metrics = (catData.metrics || '').trim();
      if (!desc && !metrics) lines.push(cat.label + ': [空]');
      else lines.push(cat.label + ': ' + (desc || '无描述') + ' | ' + (metrics || '无指标'));
    });
  }
  return lines.join('\n');
}

// ── 提取提示词（精确，只提取JSON） ─────────────────────────

export function buildExtractPrompt(prdData) {
  const prdSnap = {};
  const scores = prdData ? calculateCompleteness(prdData) : {};
  PRD_SECTIONS.forEach(s => {
    const sec = prdData ? (prdData[s.key] || {}) : {};
    const sc = scores['step' + s.num] || 0;
    const snap = { score: sc };
    (s.fields || []).forEach(f => {
      const val = (sec[f.key] || '').trim();
      if (val) snap[f.key] = isTemplate(val) ? '[TEMPLATE]' : val;
    });
    (s.arrayFields || []).forEach(af => {
      const arr = sec[af.key] || [];
      if (arr.length > 0) snap[af.key] = arr.map((item, idx) => {
        const obj = { _idx: idx };
        af.itemFields.forEach(f => {
          const v = (item[f.key] || '').trim();
          obj[f.key] = isTemplate(v) ? '[TEMPLATE]' : (v || '[EMPTY]');
        });
        return obj;
      });
    });
    if (s.nfrCategories) {
      s.nfrCategories.forEach(cat => {
        const catData = sec[cat.key] || {};
        if ((catData.description || '').trim() || (catData.metrics || '').trim()) {
          snap[cat.key] = { description: (catData.description || '').trim(), metrics: (catData.metrics || '').trim() };
        }
      });
    }
    prdSnap[s.key] = snap;
  });

  let snapStr = JSON.stringify(prdSnap, null, 0);
  if (snapStr.length > 3000) snapStr = snapStr.substring(0, 3000) + '...}';

  return `从对话中提取PRD结构化数据。分析最近的对话内容，提取用户提到或暗示的产品信息。

## 当前PRD快照（[TEMPLATE]为需要替换的模板占位符，[EMPTY]为空字段）
${snapStr}

## 输出格式
严格输出JSON，不要输出任何其他文字：
{"section":"板块key","updates":{"field":"value"},"addItems":{"arrayKey":[{"field":"value"}]},"updateItems":{"arrayKey":[{"_idx":0,"field":"新内容"}]},"nfrUpdates":{"category":{"description":"...","metrics":"..."}}}

## 字段映射（section 必填，根据内容语义选择正确的板块）
- overview: updates用 productName/oneLiner/targetUsers/valueProposition
- goals: 目标/KPI/指标/增长/留存/转化 → addItems用 {"items":[{"goal":"","kpi":"","measurement":""}]}
- users: 用户画像/人群/角色/痛点 → addItems用 {"personas":[{"name":"","scenario":"","painPoints":"","motivations":""}]}
- competition: 竞品/竞对/对手 → addItems用 {"directCompetitors":[{"name":"","strengths":"","weaknesses":""}]}
- alternatives: 方案对比/替代方案 → addItems用 {"options":[{"name":"","pros":"","cons":"","decision":""}]}
- scenarios: 场景/流程/步骤/触发条件 → addItems用 {"items":[{"trigger":"","steps":"","expectedResult":""}]}
- requirements: 功能/需求/特性/模块 → addItems用 {"items":[{"title":"","desc":"","priority":"","kanoType":"","userStory":"","acceptanceCriteria":""}]}
- constraints: 技术约束/依赖/限制 → updates用 technical/business/dependencies/mitigations
- analytics: 埋点/数据采集/事件追踪 → addItems用 {"events":[{"name":"","trigger":"","params":""}]}
- timeline: 里程碑/排期/时间线 → addItems用 {"milestones":[{"name":"","date":"","deliverables":""}]}
- risks: 风险/概率/影响/应急 → addItems用 {"risks":[{"description":"","probability":"","impact":"","mitigation":"","owner":""}]}
- acceptance: 验收标准/测试场景 → addItems用 {"scenarios":[{"text":""}]}

## 关键规则
1. section字段必填，根据对话内容语义判断属于哪个板块
2. 提到"目标/KPI/指标/增长/留存/转化/月活/DAU" → section为goals
3. 只提取用户实际提到的信息，不要编造
4. 用updateItems替换[TEMPLATE]占位符，用_idx指定位置
5. 如果没有可提取的信息，输出：{"noUpdate":true}`;
}

// ── PRD 分解提示词 ────────────────────────────────────────

export function buildDecomposePrompt(userDescription) {
  return `你是一位资深产品经理，正在帮助用户从零开始创建一份完整的PRD。

用户提供了以下产品描述：
"""
${userDescription}
"""

你的任务是将这段描述分解为一份完整的PRD，涵盖以下13个板块。请严格按照以下JSON格式输出，不要输出任何其他文字：

{
  "overview": { "productName": "", "oneLiner": "", "targetUsers": "", "valueProposition": "" },
  "goals": { "items": [{"goal":"","kpi":"","measurement":""}] },
  "users": { "personas": [{"name":"","scenario":"","painPoints":"","motivations":""}], "stakeholders":"", "validatedPainPoints":"" },
  "competition": { "directCompetitors":[{"name":"","strengths":"","weaknesses":""}], "indirectCompetitors":[{"name":"","strengths":"","weaknesses":""}], "differentiation":"", "marketPosition":"" },
  "alternatives": { "options":[{"name":"","pros":"","cons":"","decision":""}], "tradeOffs":"" },
  "scenarios": { "items":[{"trigger":"","steps":"","expectedResult":""}], "exceptionPaths":"" },
  "requirements": { "items":[{"reqId":"REQ-001","title":"","desc":"","priority":"P0","status":"提议","userStory":"","acceptanceCriteria":"","businessRules":"","kanoType":"期望型"}] },
  "nonfunctional": { "performance":{"description":"","metrics":""}, "security":{"description":"","metrics":""}, "usability":{"description":"","metrics":""}, "reliability":{"description":"","metrics":""}, "scalability":{"description":"","metrics":""} },
  "constraints": { "technical":"", "business":"", "dependencies":"", "mitigations":"" },
  "analytics": { "events":[{"name":"","trigger":"","params":""}], "dashboards":"", "privacyCompliance":"" },
  "timeline": { "milestones":[{"name":"","date":"","deliverables":""}], "resources":"", "budget":"" },
  "risks": { "risks":[{"description":"","probability":"","impact":"","mitigation":"","owner":""}], "contingencyPlan":"" },
  "acceptance": { "scenarios":[{"text":""}], "successCriteriaMapping":"" }
}

要求：
1. 基于用户描述尽可能填充所有字段，未提及的根据PM专业判断合理推断
2. goals至少2个，requirements至少3个（含P0和P1），scenarios至少2个
3. 所有内容用中文
4. 只输出JSON，不要输出任何其他文字`;
}
