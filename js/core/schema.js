// PRD Schema — 单一数据源，驱动所有组件、评分、提示词、表单
// 所有板块的结构定义只在这里维护，其他模块全部引用此文件

const PRD_OPTIONS = Object.freeze({
  status: ['提议','已评审','开发中','已上线','已废弃'],
  priority: ['P0','P1','P2'],
  kanoType: ['基本型','期望型','兴奋型','无差异型'],
});

const PRD_SECTIONS = Object.freeze([
  {
    num:1, key:'overview', name:'项目概况（立项五要素）', icon:'📋', shortName:'概况',
    fields:[
      {key:'productName', label:'产品名称', required:true},
      {key:'oneLiner', label:'一句话定位', required:true},
      {key:'targetUsers', label:'目标用户群', required:true},
      {key:'valueProposition', label:'核心价值主张', required:true, hint:'公式：使[用户]能够[做某事]从而[获得收益]'},
    ],
    arrayFields:[],
    guidance:{
      questions:[
        '这个产品解决的核心问题是什么？',
        '目标用户的典型特征是什么（年龄/职业/技术水平）？',
        '用户当前如何解决这个问题？',
        '产品的一句话定位是什么？',
        '核心价值主张是否遵循"使[用户]能够[做某事]从而[获得收益]"？',
        '这个产品与竞品最大的区别是什么？',
        '如果只用一句话向朋友介绍这个产品，你会怎么说？'
      ],
      methods:['价值主张画布(Value Proposition Canvas)','Elevator Pitch','精益画布(Lean Canvas)'],
      tips:['价值主张公式：使[目标用户]能够[解决痛点]从而[获得收益]','一句话定位 = 目标用户 + 核心场景 + 差异化价值'],
      example:{oneLiner:'面向产品经理的AI辅助PRD写作工具',targetUsers:'1-5年经验的产品经理，需要频繁撰写和迭代PRD',valueProposition:'使产品经理能够通过科学的引导式问答快速生成高质量PRD，从而将PRD撰写时间从2小时缩短到30分钟'}
    }
  },
  {
    num:2, key:'goals', name:'业务目标与成功指标', icon:'🎯', shortName:'目标',
    fields:[],
    arrayFields:[{key:'items', label:'业务目标', itemFields:[
      {key:'goal', label:'业务目标', required:true},
      {key:'kpi', label:'KPI指标', required:true},
      {key:'measurement', label:'测量方法', required:true},
    ]}],
    guidance:{
      questions:[
        '这个产品的北极星指标是什么？',
        '如何衡量产品是否成功？（3个月内达到什么数据）',
        '业务目标和用户目标是否对齐？',
        '每个目标是否有可量化的KPI？',
        'KPI的基线值是多少？目标值是多少？',
        '测量方法和频率是什么？'
      ],
      methods:['OKR(Objectives & Key Results)','SMART原则','北极星指标(North Star Metric)','HEART框架'],
      tips:['好的KPI：可量化、有时间范围、有基线值','北极星指标：一个最能代表产品核心价值的指标'],
      example:{items:[{goal:'提升PRD撰写效率',kpi:'PRD平均撰写时间',measurement:'对比使用前后撰写时间，目标降低60%'}]}
    }
  },
  {
    num:3, key:'users', name:'用户与干系人分析', icon:'👥', shortName:'用户',
    fields:[
      {key:'stakeholders', label:'干系人地图'},
      {key:'validatedPainPoints', label:'已验证痛点'},
    ],
    arrayFields:[{key:'personas', label:'用户画像', itemFields:[
      {key:'name', label:'名称与角色', required:true},
      {key:'scenario', label:'使用场景', required:true},
      {key:'painPoints', label:'痛点', required:true},
      {key:'motivations', label:'动机', required:true},
    ]}],
    guidance:{
      questions:[
        '产品的核心用户群是谁？（至少2个角色）',
        '每个用户角色的典型使用场景是什么？',
        '用户当前最大的痛点是什么？',
        '用户"雇佣"这个产品来完成什么任务？(JTBD)',
        '干系人中谁对产品有决策权？',
        '痛点是如何验证的？（访谈/问卷/数据分析？）',
      ],
      methods:['用户画像(User Persona)','JTBD(Jobs to be Done)','干系人地图','同理心地图(Empathy Map)'],
      tips:['每个画像必须有：姓名、场景、痛点、动机','痛点来源要标注：用户访谈/数据分析/竞品分析'],
      example:{personas:[{name:'张三（初级PM）',scenario:'刚转岗做产品，不熟悉PRD写作规范',painPoints:'不知道PRD该写哪些内容，经常被评审打回',motivations:'希望有标准化的引导流程帮助完成高质量PRD'}]}
    }
  },
  {
    num:4, key:'competition', name:'竞品分析', icon:'🔍', shortName:'竞品',
    fields:[
      {key:'differentiation', label:'核心差异化'},
      {key:'marketPosition', label:'市场定位'},
    ],
    arrayFields:[
      {key:'directCompetitors', label:'直接竞品', itemFields:[
        {key:'name', label:'名称', required:true},
        {key:'strengths', label:'优势'},
        {key:'weaknesses', label:'劣势'},
      ]},
      {key:'indirectCompetitors', label:'间接竞品', itemFields:[
        {key:'name', label:'名称', required:true},
        {key:'strengths', label:'优势'},
        {key:'weaknesses', label:'劣势'},
      ]},
    ],
    guidance:{
      questions:[
        '直接竞品有哪些？至少列出2个',
        '间接竞品或替代方案有哪些？',
        '我们的核心差异化优势是什么？',
        '竞品做得最好的功能是什么？我们能超越吗？',
        '市场定位如何区分？高端/低端/垂直/通用？'
      ],
      methods:['竞品矩阵(Feature Comparison Matrix)','SWOT分析','波特五力模型','市场定位图(Positioning Map)'],
      tips:['竞品分析要包含直接竞品和间接竞品','差异化不是功能差异，而是用户价值差异'],
      example:{directCompetitors:[{name:'产品A',strengths:'功能全面，品牌知名度高',weaknesses:'价格高，学习曲线陡'}],indirectCompetitors:[{name:'手动Excel',strengths:'灵活，无学习成本',weaknesses:'效率低，容易出错'}],differentiation:'AI辅助生成，科学引导，降低PM专业门槛',marketPosition:'面向初中级PM的专业级PRD工具'}
    }
  },
  {
    num:5, key:'alternatives', name:'替代方案与权衡', icon:'⚖️', shortName:'方案',
    fields:[{key:'tradeOffs', label:'权衡分析'}],
    arrayFields:[{key:'options', label:'方案', itemFields:[
      {key:'name', label:'方案名称', required:true},
      {key:'pros', label:'优势', required:true},
      {key:'cons', label:'劣势', required:true},
      {key:'decision', label:'决策理由'},
    ]}],
    guidance:{
      questions:[
        '实现这个需求有哪些不同的技术方案？',
        '每个方案的优缺点是什么？',
        '为什么选择了当前方案而不是其他方案？',
        '做了哪些权衡(Trade-off)？',
        '有没有更简单的方案能达到80%的效果？'
      ],
      methods:['方案对比矩阵(Decision Matrix)','PoC(概念验证)','Google Design Doc "Alternatives Considered"'],
      tips:['至少考虑2个替代方案','每个方案必须有明确的优缺点','决策理由要比"感觉更好"更具体'],
      example:{options:[{name:'方案A：纯前端实现',pros:'无需服务器，快速部署，离线可用',cons:'功能受限，无法多端同步',decision:'选择此方案，MVP阶段验证核心流程最重要'}],tradeOffs:'开发速度 vs 功能完整性：MVP选择速度'}
    }
  },
  {
    num:6, key:'scenarios', name:'场景与用户旅程', icon:'🗺️', shortName:'场景',
    fields:[{key:'exceptionPaths', label:'异常路径'}],
    arrayFields:[{key:'items', label:'核心场景', itemFields:[
      {key:'trigger', label:'触发条件', required:true},
      {key:'steps', label:'步骤', required:true},
      {key:'expectedResult', label:'期望结果', required:true},
    ]}],
    guidance:{
      questions:[
        '用户使用产品的3个最常见场景是什么？',
        '每个场景的触发条件是什么？',
        'Happy Path的期望结果是什么？',
        '可能出现哪些异常情况？',
        '不同场景之间有没有依赖关系？'
      ],
      methods:['用户旅程地图(User Journey Map)','故事映射(Story Mapping)','Double Diamond'],
      tips:['每个场景 = 触发条件 → 关键步骤 → 期望结果','必须包含异常路径：网络断开、权限不足、数据为空等'],
      example:{items:[{trigger:'PM收到新需求，需要写PRD',steps:'1.打开工具→2.选择项目概况→3.填写产品定位→4.按步骤引导填写各板块→5.检查完整度→6.导出PRD',expectedResult:'生成一份完整度≥80%的PRD文档'}]}
    }
  },
  {
    num:7, key:'requirements', name:'功能需求', icon:'⚡', shortName:'需求',
    fields:[],
    arrayFields:[{key:'items', label:'功能需求', itemFields:[
      {key:'title', label:'需求标题', required:true},
      {key:'desc', label:'描述', required:true},
      {key:'priority', label:'优先级', required:true, hint:'P0/P1/P2'},
      {key:'kanoType', label:'KANO分类', hint:'基本型/期望型/兴奋型'},
      {key:'userStory', label:'用户故事', required:true},
      {key:'acceptanceCriteria', label:'验收标准', required:true},
    ]}],
    guidance:{
      questions:[
        'MVP必须包含哪些功能？（P0）',
        '每个功能的用户故事是什么？',
        '每个功能的验收标准是什么？',
        'P1和P2功能有哪些？',
        '哪些功能可以砍掉而不影响核心价值？'
      ],
      methods:['MoSCoW优先级','RICE评分(Reach×Impact×Confidence/Effort)','用户故事(As a...)','BDD验收标准(Given-When-Then)'],
      tips:['P0=没有它产品不成立，P1=应该有，P2=锦上添花','用户故事格式：作为[角色]，我想要[功能]，以便[目的]','质量检查：如果用户故事仍是"As a..., I want..., so that..."模板占位符，必须追问替换'],
      example:{items:[{reqId:'REQ-001',title:'步骤式PRD引导',desc:'按板块引导用户填写PRD',priority:'P0',userStory:'作为PM，我想要按步骤引导填写PRD，以便不遗漏重要内容',acceptanceCriteria:'在创建新版本后，进入引导模式时，显示板块步骤导航和表单'}]}
    }
  },
  {
    num:8, key:'nonfunctional', name:'非功能需求', icon:'🛡️', shortName:'非功能',
    fields:[],
    arrayFields:[],
    nfrCategories:[
      {key:'performance', label:'性能'},
      {key:'security', label:'安全'},
      {key:'usability', label:'可用性'},
      {key:'reliability', label:'可靠性'},
      {key:'scalability', label:'可扩展性'},
    ],
    nfrFields:[{key:'description', label:'描述', required:true},{key:'metrics', label:'指标', required:true}],
    guidance:{
      questions:[
        '页面加载时间要求是多少？',
        '系统需要支持多少并发用户？',
        '数据安全有什么要求？',
        '系统的可用性要求(99.9%?)',
        '数据保留策略是什么？'
      ],
      methods:['性能基准测试','安全合规清单','可用性启发式评估(Nielsen 10准则)'],
      tips:['指标必须可量化："95%请求<200ms"','安全至少考虑：数据加密、权限控制、审计日志'],
      example:{performance:{description:'页面首次加载<3秒，交互响应<200ms',metrics:'LCP<2.5s, FID<100ms, CLS<0.1'}}
    }
  },
  {
    num:9, key:'constraints', name:'约束与依赖', icon:'🔗', shortName:'约束',
    fields:[
      {key:'technical', label:'技术约束', required:true},
      {key:'business', label:'业务约束'},
      {key:'dependencies', label:'外部依赖'},
      {key:'mitigations', label:'缓解措施'},
    ],
    arrayFields:[],
    guidance:{
      questions:[
        '有哪些技术限制？（浏览器兼容性、平台要求等）',
        '有哪些业务限制？（合规、法规、时间约束等）',
        '依赖哪些外部服务或系统？',
        '每个约束的缓解措施是什么？',
        '是否有预算或人力资源限制？'
      ],
      methods:['风险矩阵(Risk Matrix)','SWOT分析','依赖图谱'],
      tips:['每条约束必须有缓解措施','区分技术约束vs业务约束vs外部依赖'],
      example:{technical:'前端单文件，无法使用Node.js模块',business:'需支持离线使用，无后端服务',dependencies:'依赖CDN可用性（Tailwind/React/Chart.js）',mitigations:'1. 技术约束→所有逻辑前端实现\n2. CDN依赖→可打包为离线版本'}
    }
  },
  {
    num:10, key:'analytics', name:'数据埋点与分析', icon:'📊', shortName:'埋点',
    fields:[
      {key:'dashboards', label:'数据看板'},
      {key:'privacyCompliance', label:'隐私合规'},
    ],
    arrayFields:[{key:'events', label:'埋点事件', itemFields:[
      {key:'name', label:'事件名称', required:true},
      {key:'trigger', label:'触发条件', required:true},
      {key:'params', label:'参数'},
    ]}],
    guidance:{
      questions:[
        '需要追踪哪些核心用户行为？',
        '每个埋点事件的触发条件和参数是什么？',
        '需要搭建哪些数据看板？',
        '数据隐私合规如何保障？'
      ],
      methods:['事件追踪设计(Event Tracking)','数据看板设计(Dashboard Design)','A/B测试框架'],
      tips:['埋点设计要和业务目标KPI挂钩','每个事件要有明确的触发条件和参数'],
      example:{events:[{name:'prd_section_complete',trigger:'用户完成一个板块填写',params:'section_key, completion_score, time_spent'}]}
    }
  },
  {
    num:11, key:'timeline', name:'里程碑与资源规划', icon:'📅', shortName:'规划',
    fields:[
      {key:'resources', label:'资源规划'},
      {key:'budget', label:'预算'},
    ],
    arrayFields:[{key:'milestones', label:'里程碑', itemFields:[
      {key:'name', label:'名称', required:true},
      {key:'date', label:'日期', required:true},
      {key:'deliverables', label:'交付物', required:true},
    ]}],
    guidance:{
      questions:[
        '项目的关键里程碑有哪些？',
        '每个里程碑的交付物是什么？',
        '需要哪些资源（人力/技术/预算）？',
        '缓冲时间留了多少？'
      ],
      methods:['甘特图(Gantt Chart)','关键路径法(CPM)','敏捷迭代规划(Sprint Planning)'],
      tips:['里程碑要有明确的日期和交付物','预留15-20%的缓冲时间'],
      example:{milestones:[{name:'MVP发布',date:'2026-06-01',deliverables:'核心PRD编辑+导出功能'}]}
    }
  },
  {
    num:12, key:'risks', name:'风险评估与缓解', icon:'⚠️', shortName:'风险',
    fields:[{key:'contingencyPlan', label:'应急预案'}],
    arrayFields:[{key:'risks', label:'风险', itemFields:[
      {key:'description', label:'风险描述', required:true},
      {key:'probability', label:'概率', hint:'高/中/低'},
      {key:'impact', label:'影响', hint:'高/中/低'},
      {key:'mitigation', label:'缓解措施', required:true},
      {key:'owner', label:'负责人'},
    ]}],
    guidance:{
      questions:[
        '项目最大的3个风险是什么？',
        '每个风险的发生概率和影响程度？',
        '每个风险的缓解措施是什么？',
        '如果风险发生，应急预案是什么？'
      ],
      methods:['风险矩阵(Risk Matrix)','FMEA(失效模式分析)','Pre-mortem(事前验尸)'],
      tips:['风险要量化：概率(高/中/低)x影响(高/中/低)','每个风险必须有owner和缓解措施'],
      example:{risks:[{description:'AI API服务不稳定导致功能不可用',probability:'中',impact:'高',mitigation:'设计降级方案，API不可用时切换到本地模板模式',owner:'技术负责人'}]}
    }
  },
  {
    num:13, key:'acceptance', name:'验收标准与成功标准', icon:'✅', shortName:'验收',
    fields:[{key:'successCriteriaMapping', label:'成功标准映射'}],
    arrayFields:[{key:'scenarios', label:'验收场景', itemFields:[
      {key:'text', label:'场景描述(Given-When-Then)', required:true},
    ]}],
    guidance:{
      questions:[
        '产品上线前必须通过哪些验收场景？',
        '每个P0功能至少有1个验收场景吗？',
        '成功标准如何映射到业务目标KPI？',
        '回滚条件是什么？'
      ],
      methods:['BDD(Given-When-Then)','验收测试用例','成功指标映射'],
      tips:['每个P0功能至少1个验收场景','验收格式：Given[前置条件] When[操作] Then[预期结果]','成功标准必须映射回板块2的KPI'],
      example:{scenarios:[{text:'Given 用户已完成所有板块填写且评分≥25分, When 点击"生成PRD", Then 成功生成并下载Markdown格式PRD文档'}]}
    }
  },
]);

// 便捷查找函数
function getSection(key) { return PRD_SECTIONS.find(s => s.key === key); }
function getGuidance(key) { const s = getSection(key); return s ? s.guidance : null; }
function getSchema(key) { const s = getSection(key); return s ? { label:s.name, fields:s.fields, arrayFields:s.arrayFields, nfrCategories:s.nfrCategories, nfrFields:s.nfrFields } : null; }

// 从 Schema 生成空 PRD
function createEmptyPRD() {
  const prd = {};
  PRD_SECTIONS.forEach(s => {
    const sec = {};
    (s.fields || []).forEach(f => { sec[f.key] = ''; });
    (s.arrayFields || []).forEach(af => { sec[af.key] = []; });
    if (s.nfrCategories) {
      s.nfrCategories.forEach(cat => { sec[cat.key] = { description: '', metrics: '' }; });
    }
    prd[s.key] = sec;
  });
  return prd;
}

// 从 Schema 生成示例 PRD
function createSamplePRD() {
  return {
    overview: {productName:'智能办公助手',oneLiner:'面向职场白领的AI办公效率提升工具',targetUsers:'25-40岁职场白领，日常工作中需要处理大量文档、会议纪要和邮件',valueProposition:'使职场白领能够通过AI辅助快速完成文档撰写和信息整理，从而将办公效率提升50%'},
    goals: {items:[{id:'g1',goal:'提升文档处理效率',kpi:'文档处理平均时间',measurement:'对比使用前后处理时间，目标降低50%'},{id:'g2',goal:'提高信息整理质量',kpi:'信息准确率',measurement:'抽样检查准确率，目标达到95%'}]},
    users: {personas:[{id:'p1',name:'李明（项目经理）',scenario:'每周需要整理3-5份会议纪要和项目报告',painPoints:'手动整理会议纪要耗时且容易遗漏关键信息',motivations:'希望AI能自动整理会议内容，提取action items'}],stakeholders:'内部：技术总监(技术决策)、产品VP(业务方向)\n外部：企业客户(采购决策)',validatedPainPoints:'1. 用户访谈(N=20)：75%表示文档处理占工作时长30%以上\n2. 行业报告：办公效率工具市场规模年增长25%'},
    competition: {directCompetitors:[{id:'c1',name:'Notion AI',strengths:'功能全面，生态完善',weaknesses:'价格较高，国内访问慢'}],indirectCompetitors:[{id:'c2',name:'手动整理',strengths:'灵活可控',weaknesses:'效率低，容易出错'}],differentiation:'专注中文场景，深度理解国内办公习惯',marketPosition:'面向国内职场白领的轻量级AI办公助手'},
    alternatives: {options:[{id:'o1',name:'纯前端方案',pros:'无需服务器，快速部署',cons:'功能受限，无法多端同步',decision:'MVP阶段验证核心流程最重要，选择纯前端方案'}],tradeOffs:'开发速度 vs 功能完整性：MVP选择速度'},
    scenarios: {items:[{id:'s1',trigger:'用户完成会议后需要整理纪要',steps:'1.粘贴会议记录→2.AI自动提取关键信息→3.用户确认修改→4.生成格式化纪要',expectedResult:'5分钟内生成结构清晰的会议纪要'}],exceptionPaths:'会议记录为空→提示用户先输入内容\nAI识别失败→提供手动编辑模式'},
    requirements: {items:[{id:'r1',reqId:'REQ-001',title:'AI文档整理',desc:'自动识别并提取文档中的关键信息',priority:'P0',status:'提议',userStory:'作为项目经理，我想要AI自动整理会议纪要，以便快速获取action items',acceptanceCriteria:'在粘贴会议记录后，AI在30秒内生成结构化纪要',kanoType:'期望型'},{id:'r2',reqId:'REQ-002',title:'模板库',desc:'提供常用文档模板',priority:'P1',status:'提议',userStory:'作为职场白领，我想要使用预设模板快速创建文档，以便节省排版时间',acceptanceCriteria:'模板库至少包含10个常用模板，支持一键创建',kanoType:'期望型'}]},
    nonfunctional: {performance:{description:'页面首次加载<3秒，AI响应<5秒',metrics:'LCP<3s, AI响应P95<5s'},security:{description:'所有数据本地存储，不上传服务器',metrics:'零数据外泄，本地加密存储'},usability:{description:'新用户5分钟内完成首次使用',metrics:'新用户引导完成率>80%'},reliability:{description:'页面无白屏、无崩溃',metrics:'前端错误率<0.1%'},scalability:{description:'支持同时编辑10份文档',metrics:'内存占用<100MB'}},
    constraints: {technical:'前端单文件实现，使用React 18 + Tailwind CSS',business:'需支持离线使用，无后端服务',dependencies:'依赖ZhipuAI GLM API、CDN资源（React/Tailwind/Chart.js）',mitigations:'1. API不可用时降级为纯模板模式\n2. CDN不可用时提供离线包\n3. 定期导出JSON备份'},
    analytics: {events:[{id:'e1',name:'document_created',trigger:'用户创建新文档',params:'template_type, source'}],dashboards:'文档创建趋势看板、模板使用分布看板',privacyCompliance:'仅采集使用行为数据，不上传文档内容，符合个保法最小必要原则'},
    timeline: {milestones:[{id:'m1',name:'MVP发布',date:'2026-06-01',deliverables:'核心文档整理+模板功能'},{id:'m2',name:'V1.0正式版',date:'2026-08-01',deliverables:'AI辅助+多格式导出+数据统计'}],resources:'前端开发1人×3个月',budget:'人力成本约XX万'},
    risks: {risks:[{id:'rk1',description:'AI API响应不稳定',probability:'中',impact:'高',mitigation:'实现重试机制和降级方案',owner:'技术负责人'}],contingencyPlan:'如果AI能力不稳定，先发布纯模板版本'},
    acceptance: {scenarios:[{id:'a1',text:'Given 用户已粘贴会议记录, When 点击"AI整理", Then 30秒内生成结构化会议纪要'}],successCriteriaMapping:'KPI: 文档处理时间 → 目标: 降低50%\nKPI: 信息准确率 → 目标: 达到95%'}
  };
}

function genId(prefix) { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

export { PRD_SECTIONS, PRD_OPTIONS, getSection, getGuidance, getSchema, createEmptyPRD, createSamplePRD, genId };
