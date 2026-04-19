// 评分引擎 + 模板检测 + 字段进度计算
// 纯函数，无副作用，无外部依赖（除 schema）

import { PRD_SECTIONS } from './schema.js';

// ── 模板检测（全局唯一定义，消除6处重复） ──────────────────
const TEMPLATE_REGEX = /^As a\.\.\.,? *I want\.\.\.,? *so that\.\.\./i;
const GIVEN_WHEN_THEN_REGEX = /^Given\.\.\..*When\.\.\..*Then\.\.\./i;

export function isTemplate(v) {
  if (!v || typeof v !== 'string') return false;
  const t = v.trim();
  return TEMPLATE_REGEX.test(t) || GIVEN_WHEN_THEN_REGEX.test(t);
}

export function hasReal(v, minLen) {
  const len = (v || '').trim().length;
  return len > minLen && !isTemplate(v);
}

export function len(v) { return (v || '').trim().length; }

// ── 评分引擎 ──────────────────────────────────────────────

const EMPTY_SCORES = {
  step1:0,step2:0,step3:0,step4:0,step5:0,step6:0,step7:0,
  step8:0,step9:0,step10:0,step11:0,step12:0,step13:0,total:0,percentage:0
};

export function calculateCompleteness(prd) {
  if (!prd) return { ...EMPTY_SCORES };
  const s = {};

  // Step 1: overview
  s.step1 = 0;
  const o = prd.overview || {};
  if (len(o.productName) > 1) s.step1 += 1;
  if (hasReal(o.oneLiner, 5)) s.step1 += 1;
  if (hasReal(o.targetUsers, 5)) s.step1 += 1;
  if (hasReal(o.valueProposition, 5)) s.step1 += 1;
  if (o.valueProposition && (o.valueProposition.includes('使') || o.valueProposition.includes('能够'))) s.step1 += 1;
  s.step1 = Math.min(5, s.step1);

  // Step 2: goals
  s.step2 = 0;
  (prd.goals && prd.goals.items || []).forEach(g => {
    if (len(g.goal) > 3 && len(g.kpi) > 3 && len(g.measurement) > 5) s.step2 += 1.5;
    else if (len(g.goal) > 3 || len(g.kpi) > 3) s.step2 += 0.5;
  });
  s.step2 = Math.min(5, Math.round(s.step2 * 10) / 10);

  // Step 3: users
  s.step3 = 0;
  (prd.users && prd.users.personas || []).forEach(p => {
    if (len(p.name) > 1 && len(p.scenario) > 5 && len(p.painPoints) > 5 && len(p.motivations) > 5) s.step3 += 1.5;
    else if (len(p.name) > 1) s.step3 += 0.5;
  });
  if (hasReal(prd.users && prd.users.stakeholders, 10)) s.step3 += 1;
  if (hasReal(prd.users && prd.users.validatedPainPoints, 10)) s.step3 += 1;
  s.step3 = Math.min(5, Math.round(s.step3 * 10) / 10);

  // Step 4: competition
  s.step4 = 0;
  const comp = prd.competition || {};
  const allComp = [...(comp.directCompetitors || []), ...(comp.indirectCompetitors || [])];
  allComp.forEach(c => {
    if (len(c.name) > 1 && len(c.strengths) > 3 && len(c.weaknesses) > 3) s.step4 += 1;
    else if (len(c.name) > 1) s.step4 += 0.3;
  });
  if (hasReal(comp.differentiation, 5)) s.step4 += 1;
  if (hasReal(comp.marketPosition, 5)) s.step4 += 1;
  s.step4 = Math.min(5, Math.round(s.step4 * 10) / 10);

  // Step 5: alternatives
  s.step5 = 0;
  const opts = (prd.alternatives && prd.alternatives.options) || [];
  opts.forEach(op => {
    if (len(op.pros) > 3 && len(op.cons) > 3) s.step5 += 1.5;
    else if (len(op.pros) > 3 || len(op.cons) > 3) s.step5 += 0.5;
  });
  if (opts.some(op => len(op.decision) > 5)) s.step5 += 1;
  if (hasReal(prd.alternatives && prd.alternatives.tradeOffs, 5)) s.step5 += 0.5;
  s.step5 = Math.min(5, Math.round(s.step5 * 10) / 10);

  // Step 6: scenarios
  s.step6 = 0;
  (prd.scenarios && prd.scenarios.items || []).forEach(sc => {
    if (len(sc.trigger) > 3 && len(sc.steps) > 10 && len(sc.expectedResult) > 5) s.step6 += 1;
  });
  if (hasReal(prd.scenarios && prd.scenarios.exceptionPaths, 10)) s.step6 += 1;
  s.step6 = Math.min(5, s.step6);

  // Step 7: requirements
  s.step7 = 0;
  (prd.requirements && prd.requirements.items || []).forEach(r => {
    const complete = len(r.title) > 2 && len(r.desc) > 5 && hasReal(r.userStory, 10) && hasReal(r.acceptanceCriteria, 10);
    if (complete) s.step7 += (r.priority === 'P0' ? 1 : 0.5);
    if (complete && len(r.kanoType) > 1) s.step7 += 0.5;
  });
  s.step7 = Math.min(5, Math.round(s.step7 * 10) / 10);

  // Step 8: nonfunctional
  s.step8 = 0;
  const nfr = prd.nonfunctional || {};
  ['performance', 'security', 'usability', 'reliability', 'scalability'].forEach(k => {
    const cat = nfr[k] || {};
    if (len(cat.description) > 10 && len(cat.metrics) > 3) s.step8 += 1;
  });
  s.step8 = Math.min(5, s.step8);

  // Step 9: constraints
  s.step9 = 0;
  const con = prd.constraints || {};
  let conCount = 0;
  if (len(con.technical) > 10) conCount++;
  if (len(con.business) > 10) conCount++;
  if (len(con.dependencies) > 10) conCount++;
  s.step9 = Math.min(5, Math.round(conCount * 1.67 * 10) / 10);
  if (len(con.mitigations) > 10 && conCount > 0) s.step9 = Math.min(5, s.step9 + 1);
  else if (s.step9 > 0) s.step9 = Math.max(0, s.step9 - 0.5);
  s.step9 = Math.min(5, Math.round(s.step9 * 10) / 10);

  // Step 10: analytics
  s.step10 = 0;
  const ana = prd.analytics || {};
  const evts = ana.events || [];
  if (evts.length >= 3) s.step10 += 1;
  else if (evts.length >= 1) s.step10 += 0.5;
  if (hasReal(ana.dashboards, 5)) s.step10 += 1;
  if (hasReal(ana.privacyCompliance, 5)) s.step10 += 1;
  evts.forEach(e => { if (len(e.name) > 2 && len(e.trigger) > 3 && len(e.params) > 3) s.step10 += 0.3; });
  s.step10 = Math.min(5, Math.round(s.step10 * 10) / 10);

  // Step 11: timeline
  s.step11 = 0;
  const tl = prd.timeline || {};
  const ms = tl.milestones || [];
  if (ms.length >= 2) s.step11 += 1;
  else if (ms.length >= 1) s.step11 += 0.5;
  if (hasReal(tl.resources, 5)) s.step11 += 1;
  ms.forEach(m => { if (len(m.deliverables) > 5) s.step11 += 0.5; if (len(m.date) > 5) s.step11 += 0.25; });
  if (hasReal(tl.budget, 3)) s.step11 += 0.5;
  s.step11 = Math.min(5, Math.round(s.step11 * 10) / 10);

  // Step 12: risks
  s.step12 = 0;
  const rsk = prd.risks || {};
  const risks = rsk.risks || [];
  if (risks.length >= 2) s.step12 += 1;
  else if (risks.length >= 1) s.step12 += 0.5;
  risks.forEach(r => {
    if (len(r.mitigation) > 5) s.step12 += 0.5;
    if (len(r.probability) > 0 && len(r.impact) > 0) s.step12 += 0.3;
  });
  if (hasReal(rsk.contingencyPlan, 10)) s.step12 += 1;
  s.step12 = Math.min(5, Math.round(s.step12 * 10) / 10);

  // Step 13: acceptance
  s.step13 = 0;
  const asc = (prd.acceptance && prd.acceptance.scenarios) || [];
  asc.forEach(a => { if (len(a.text) > 10) s.step13 += 0.5; });
  s.step13 = Math.min(3, s.step13);
  if (hasReal(prd.acceptance && prd.acceptance.successCriteriaMapping, 10)) s.step13 += 2;
  s.step13 = Math.min(5, Math.round(s.step13 * 10) / 10);

  s.total = Math.round((s.step1+s.step2+s.step3+s.step4+s.step5+s.step6+s.step7+s.step8+s.step9+s.step10+s.step11+s.step12+s.step13) * 10) / 10;
  s.percentage = Math.round(s.total / 65 * 100);
  return s;
}

// ── 字段进度 ──────────────────────────────────────────────

export function getFieldProgress(sectionKey, prdData) {
  if (!prdData) return { filled: 0, total: 0 };
  const section = PRD_SECTIONS.find(s => s.key === sectionKey);
  if (!section) return { filled: 0, total: 0 };
  const sec = prdData[sectionKey] || {};
  let filled = 0, total = 0;

  (section.fields || []).forEach(f => {
    total++;
    if ((sec[f.key] || '').trim()) filled++;
  });
  (section.arrayFields || []).forEach(af => {
    total++;
    const arr = sec[af.key] || [];
    if (arr.length > 0) filled++;
  });
  if (section.nfrCategories) {
    section.nfrCategories.forEach(cat => {
      total++;
      const catData = sec[cat.key] || {};
      if ((catData.description || '').trim() || (catData.metrics || '').trim()) filled++;
    });
  }
  return { filled, total };
}

// ── 评分等级 ──────────────────────────────────────────────

export function getScoreLevel(score) {
  if (score >= 5) return { label: '满分', color: 'text-green-600', bg: 'bg-green-50', bar: 'bg-green-500' };
  if (score >= 4) return { label: '良好', color: 'text-blue-600', bg: 'bg-blue-50', bar: 'bg-blue-500' };
  if (score >= 2) return { label: '待完善', color: 'text-yellow-600', bg: 'bg-yellow-50', bar: 'bg-yellow-500' };
  if (score > 0) return { label: '薄弱', color: 'text-orange-600', bg: 'bg-orange-50', bar: 'bg-orange-500' };
  return { label: '空', color: 'text-gray-400', bg: 'bg-gray-50', bar: 'bg-gray-300' };
}

export function levelColor(score) {
  if (score >= 5) return '#22c55e';
  if (score >= 4) return '#3b82f6';
  if (score >= 2) return '#eab308';
  if (score > 0) return '#f97316';
  return '#9ca3af';
}
