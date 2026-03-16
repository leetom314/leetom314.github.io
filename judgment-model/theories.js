/**
 * theories.js
 * 8大决策科学理论数据定义
 * 涵盖：认知心理学、行为经济学、系统思维、概率论、哲学
 */

const THEORIES = [
  {
    id: 'cognitive_bias',
    name: '认知偏见检查',
    icon: '🧠',
    source: '丹尼尔·卡尼曼',
    sourceFull: '丹尼尔·卡尼曼《思考，快与慢》',
    discipline: '认知心理学',
    color: '#7C6FF7',
    description: '我们的大脑有两套思维系统：快速直觉的系统1和理性分析的系统2。在重大决策中，系统1的偏见会悄悄扭曲判断。识别并纠正这些偏见，是做出理性决策的第一步。',
    keyInsight: '超过180种认知偏见被记录在案，识别它们能显著提升决策质量。',
    questions: [
      {
        id: 'confirmation_bias',
        text: '在收集信息时，你是否主要寻找支持自己预期方向的证据，而忽视了反面信息？',
        type: 'scale',
        scaleMin: '完全没有',
        scaleMax: '非常严重',
        weight: 0.25,
        biasName: '确认偏见',
        tip: '试着主动寻找3条反对当前倾向的理由。'
      },
      {
        id: 'sunk_cost',
        text: '你是否因为已经投入了时间/金钱/精力，而觉得"不能放弃"？',
        type: 'scale',
        scaleMin: '完全没有',
        scaleMax: '非常严重',
        weight: 0.25,
        biasName: '沉没成本谬误',
        tip: '已经发生的成本无法改变，决策应只看未来。'
      },
      {
        id: 'anchoring',
        text: '你的判断是否受到某个最初接触到的数字或信息的过度影响？',
        type: 'scale',
        scaleMin: '完全没有',
        scaleMax: '非常严重',
        weight: 0.25,
        biasName: '锚定效应',
        tip: '尝试从一个完全不同的起点重新评估。'
      },
      {
        id: 'overconfidence',
        text: '你对自己预测结果的把握程度如何？',
        type: 'scale',
        scaleMin: '非常不确定',
        scaleMax: '极度自信',
        weight: 0.25,
        biasName: '过度自信',
        tip: '研究显示人们普遍高估自己的预测准确率约40%。'
      }
    ],
    scoreFormula: (answers) => {
      // 各偏见越严重，得分越低（满分100代表偏见最少）
      const avg = Object.values(answers).reduce((s, v) => s + (v || 5), 0) / 4;
      return Math.max(0, Math.round(100 - (avg - 1) * 12.5));
    }
  },
  {
    id: 'first_principles',
    name: '第一性原理',
    icon: '⚛️',
    source: '亚里士多德 / 埃隆·马斯克',
    sourceFull: '亚里士多德《形而上学》，现代由埃隆·马斯克推广',
    discipline: '哲学 / 物理学思维',
    color: '#5B8DEF',
    description: '第一性原理思维要求我们打破类比惯性，把复杂问题分解到最基本的事实层面，再从这些基本事实出发重新构建解决方案。它能帮助我们突破"一直以来都这样做"的惯性思维。',
    keyInsight: '80%的决策困境源于把"假设"当成"事实"——第一性原理帮你区分两者。',
    questions: [
      {
        id: 'core_facts',
        text: '请列出关于这个决策，你确定无误的3个基本事实（不是假设）：',
        type: 'textarea',
        placeholder: '例如：1. 我的月储蓄是X元  2. 该领域的平均薪资是Y  3. ...',
        weight: 0.35
      },
      {
        id: 'assumptions',
        text: '你在这个决策中有哪些隐含的假设？（列举2-3个）',
        type: 'textarea',
        placeholder: '例如：假设市场会继续增长；假设我能在3个月内学会...',
        weight: 0.35
      },
      {
        id: 'rebuild',
        text: '如果抛开所有假设，只从这些基本事实出发，你还会做同样的选择吗？',
        type: 'select',
        options: ['是，结论完全一致', '基本一致，但有所调整', '不确定，需要重新思考', '不，结论会有明显不同'],
        weight: 0.30
      }
    ],
    scoreFormula: (answers) => {
      const rebuildScore = { 0: 90, 1: 70, 2: 50, 3: 30 };
      const base = rebuildScore[answers.rebuild] ?? 50;
      const hasFactsBonus = (answers.core_facts || '').length > 20 ? 10 : 0;
      const hasAssumptionsBonus = (answers.assumptions || '').length > 20 ? 10 : 0;
      return Math.min(100, base + hasFactsBonus + hasAssumptionsBonus);
    }
  },
  {
    id: 'values_alignment',
    name: '价值观对齐',
    icon: '🧭',
    source: '维克多·弗兰克尔 / 史蒂芬·柯维',
    sourceFull: '维克多·弗兰克尔《活出生命的意义》；史蒂芬·柯维《高效能人士的七个习惯》',
    discipline: '存在主义心理学 / 积极心理学',
    color: '#A78BFA',
    description: '当决策与我们最深层的价值观一致时，即使结果不完美，我们也不会后悔。价值观对齐分析帮助你检验：这个选择是否真正符合你认为重要的事物？',
    keyInsight: '研究表明，与价值观不一致的决策是长期遗憾的主要来源之一。',
    questions: [
      {
        id: 'core_values',
        text: '你人生中最重要的3-5个核心价值观是什么？',
        type: 'checkbox',
        options: ['家庭与亲密关系', '自由与自主', '安全感与稳定', '成就与影响力', '健康与活力', '学习与成长', '创造与表达', '财富与物质', '社会贡献', '冒险与挑战', '诚信与真实', '平静与内心安宁'],
        weight: 0.20
      },
      {
        id: 'alignment_check',
        text: '这个决策与你上述核心价值观的契合程度如何？',
        type: 'scale',
        scaleMin: '完全背离',
        scaleMax: '高度一致',
        weight: 0.45
      },
      {
        id: 'future_self',
        text: '10年后的你，回望今天的这个选择，会如何评价它与你价值观的关系？',
        type: 'select',
        options: ['会为之骄傲，完全符合我的价值观', '基本认可，虽有妥协但可理解', '可能会觉得是必要的牺牲', '可能会觉得当时做了错误的优先级排序'],
        weight: 0.35
      }
    ],
    scoreFormula: (answers) => {
      const alignScore = ((answers.alignment_check || 5) - 1) / 9 * 60;
      const futureScore = { 0: 40, 1: 30, 2: 20, 3: 5 };
      const future = futureScore[answers.future_self] ?? 20;
      return Math.round(alignScore + future);
    }
  },
  {
    id: 'ten_ten_ten',
    name: '10/10/10 时间法则',
    icon: '⏳',
    source: '苏西·韦尔奇',
    sourceFull: '苏西·韦尔奇《10/10/10：一种改变一切的生活与决策方式》',
    discipline: '行为心理学 / 决策科学',
    color: '#34D399',
    description: '通过三个时间维度检验你的选择：10分钟后你会有什么感受？10个月后呢？10年后呢？这个框架能帮你识别短期情绪对长期利益的干扰。',
    keyInsight: '大多数令人后悔的决策，都是让10分钟的感受压倒了10年的利益。',
    questions: [
      {
        id: 'ten_minutes',
        text: '做出这个选择后的10分钟内，你会有什么感受？',
        type: 'select',
        options: ['如释重负、兴奋', '平静、坦然', '有些忐忑，但理智上认可', '后悔、焦虑', '痛苦、难以接受'],
        weight: 0.20
      },
      {
        id: 'ten_months',
        text: '10个月后，这个决策会如何影响你的生活状态？',
        type: 'textarea',
        placeholder: '描述一下10个月后你的处境、状态和感受...',
        weight: 0.35
      },
      {
        id: 'ten_years',
        text: '10年后，这个决策在你的人生故事中是什么角色？',
        type: 'select',
        options: ['重要的转折点，推动了重大成长', '一个正确但普通的选择', '影响有限，不会特别记得', '一个我学到了东西的错误', '一个我会深感遗憾的错误'],
        weight: 0.45
      }
    ],
    scoreFormula: (answers) => {
      const tenMinScore = { 0: 100, 1: 85, 2: 65, 3: 40, 4: 20 };
      const tenYearScore = { 0: 100, 1: 75, 2: 55, 3: 40, 4: 10 };
      const m = (tenMinScore[answers.ten_minutes] ?? 60) * 0.20;
      const y = (tenYearScore[answers.ten_years] ?? 50) * 0.45;
      const monthBonus = (answers.ten_months || '').length > 30 ? 35 * 0.35 : 20 * 0.35;
      return Math.round(m + y + monthBonus);
    }
  },
  {
    id: 'opportunity_cost',
    name: '机会成本分析',
    icon: '💰',
    source: '经济学基本原理',
    sourceFull: '弗雷德里克·巴斯夏《看得见的与看不见的》；保罗·萨缪尔森《经济学》',
    discipline: '经济学',
    color: '#FBBF24',
    description: '每个选择都意味着放弃其他选择。机会成本是你选择A时，放弃的最佳替代方案B的价值。真正的成本 = 直接成本 + 放弃的最佳替代收益。许多人只看到了前者。',
    keyInsight: '诺贝尔经济学奖得主研究显示：70%的人在决策中系统性低估了机会成本。',
    questions: [
      {
        id: 'alternatives',
        text: '如果不选择当前方案，你最可能会做什么？（最佳替代方案）',
        type: 'textarea',
        placeholder: '描述你的最佳替代选项...',
        weight: 0.20
      },
      {
        id: 'opportunity_value',
        text: '那个替代方案的潜在价值/收益，你评估为：',
        type: 'scale',
        scaleMin: '远低于当前方案',
        scaleMax: '远高于当前方案',
        weight: 0.40
      },
      {
        id: 'time_cost',
        text: '这个决策会占用你多少时间/精力资源？这些资源如果用于替代方案，预期回报如何？',
        type: 'select',
        options: ['当前方案ROI明显更高', '两者差不多', '替代方案ROI可能更高', '我从未认真比较过这两者'],
        weight: 0.40
      }
    ],
    scoreFormula: (answers) => {
      const oppVal = answers.opportunity_value || 5;
      // 机会成本越低（当前方案越好），分数越高
      const valScore = oppVal <= 5 ? (6 - oppVal) * 10 + 50 : 50 - (oppVal - 5) * 10;
      const timeScore = { 0: 90, 1: 65, 2: 40, 3: 30 };
      const t = (timeScore[answers.time_cost] ?? 50) * 0.40;
      return Math.round(Math.max(0, Math.min(100, valScore * 0.60 + t)));
    }
  },
  {
    id: 'bayesian',
    name: '贝叶斯概率评估',
    icon: '📊',
    source: '托马斯·贝叶斯',
    sourceFull: '托马斯·贝叶斯《关于机遇问题求解》；菲利普·泰特洛克《超级预测》',
    discipline: '概率论 / 统计学',
    color: '#60A5FA',
    description: '贝叶斯推理教我们如何理性地更新信念：基于已有证据设定初始概率，随着新信息的出现不断修正。避免"非此即彼"的二元思维，用概率语言描述不确定性。',
    keyInsight: '超级预测者研究显示：用概率思维而非确定性思维做决策，准确率提升约300%。',
    questions: [
      {
        id: 'prior_probability',
        text: '在没有任何额外信息的情况下，你的直觉判断"这个决策会成功/达到预期"的概率是多少？',
        type: 'scale',
        scaleMin: '10%（很可能失败）',
        scaleMax: '90%（很可能成功）',
        weight: 0.25
      },
      {
        id: 'evidence_quality',
        text: '你目前掌握的支持这个决策的证据，质量如何？',
        type: 'select',
        options: ['有可靠数据和成功案例支撑', '有一些参考案例，但不完全适用', '主要依赖他人经验和直觉', '几乎没有客观证据，主要是主观判断'],
        weight: 0.35
      },
      {
        id: 'base_rate',
        text: '在类似情况下（同类决策/领域），历史成功率大约是多少？',
        type: 'select',
        options: ['超过70%（高成功率领域）', '40%-70%（中等成功率）', '20%-40%（相对困难）', '低于20%（高失败率领域）', '我不了解基准成功率'],
        weight: 0.40
      }
    ],
    scoreFormula: (answers) => {
      const priorScore = ((answers.prior_probability || 5) / 10) * 30;
      const evidScore = { 0: 40, 1: 30, 2: 20, 3: 10 };
      const baseScore = { 0: 30, 1: 22, 2: 15, 3: 8, 4: 0 };
      const e = evidScore[answers.evidence_quality] ?? 20;
      const b = baseScore[answers.base_rate] ?? 15;
      return Math.round(priorScore + e + b);
    }
  },
  {
    id: 'second_order',
    name: '二阶效应推演',
    icon: '🌊',
    source: '雷·达里奥 / 霍华德·马克斯',
    sourceFull: '雷·达里奥《原则》；霍华德·马克斯《投资最重要的事》',
    discipline: '系统思维 / 复杂性理论',
    color: '#F87171',
    description: '一阶思维问"这个行动会导致什么？"，二阶思维问"这个结果又会导致什么？"。大多数人只看到直接影响（一阶），真正的智慧在于预见连锁反应（二阶、三阶效应）。',
    keyInsight: '几乎所有的意外后果，都是因为决策者没有进行足够的二阶推演。',
    questions: [
      {
        id: 'first_order',
        text: '这个决策最直接、最明显的结果是什么？（一阶效应）',
        type: 'textarea',
        placeholder: '例如：获得一份新工作、得到一笔资金...',
        weight: 0.20
      },
      {
        id: 'second_order_effects',
        text: '这些直接结果，又会进一步带来哪些影响？（二阶效应，列举2-3个）',
        type: 'textarea',
        placeholder: '例如：获得新工作→需要搬家→离开现有社交圈→孤独感增加/新机遇...',
        weight: 0.40
      },
      {
        id: 'unintended_consequences',
        text: '你认为这个决策最可能产生哪种意外后果？',
        type: 'select',
        options: ['几乎没有，影响范围很可控', '有一些间接影响，但可以管理', '有较多不确定的连锁效应', '存在可能颠覆预期的重大变数'],
        weight: 0.40
      }
    ],
    scoreFormula: (answers) => {
      const consecScore = { 0: 85, 1: 65, 2: 45, 3: 30 };
      const base = consecScore[answers.unintended_consequences] ?? 50;
      const depth = ((answers.second_order_effects || '').length > 50 ? 15 : 5);
      return Math.min(100, Math.round(base + depth));
    }
  },
  {
    id: 'loss_aversion',
    name: '损失厌恶校正',
    icon: '⚖️',
    source: '丹尼尔·卡尼曼 / 阿莫斯·特沃斯基',
    sourceFull: '卡尼曼与特沃斯基《前景理论》（1979年诺贝尔经济学奖基础研究）',
    discipline: '行为经济学',
    color: '#A78BFA',
    description: '人类对损失的厌恶程度是对同等收益渴望的2-2.5倍。这意味着我们常常过度规避风险，放弃了很多实际上值得尝试的机会。损失厌恶校正帮你重新校准风险感知。',
    keyInsight: '如果你因为害怕损失而犹豫不决，你的潜意识可能在把风险放大了2倍。',
    questions: [
      {
        id: 'worst_case',
        text: '如果这个决策失败，最坏的结果是什么？这个结果是否是你真的无法承受的？',
        type: 'select',
        options: ['最坏情况我完全可以接受，可以东山再起', '最坏情况有些痛苦，但不会致命', '最坏情况会严重影响生活，但仍可恢复', '最坏情况是灾难性的，无法承受'],
        weight: 0.40
      },
      {
        id: 'regret_asymmetry',
        text: '如果你选择"不行动/保持现状"，10年后你会更后悔"做了这个决定"还是"没有做这个决定"？',
        type: 'scale',
        scaleMin: '更后悔做了（行动的遗憾）',
        scaleMax: '更后悔没做（不行动的遗憾）',
        weight: 0.35
      },
      {
        id: 'risk_calibration',
        text: '你对这个决策的风险感知，与客观概率相比，你认为：',
        type: 'select',
        options: ['我的风险感知比较客观', '我可能有些过度担忧（高估了风险）', '我可能过于乐观（低估了风险）', '我不确定自己的风险感知是否准确'],
        weight: 0.25
      }
    ],
    scoreFormula: (answers) => {
      const worstScore = { 0: 90, 1: 70, 2: 45, 3: 15 };
      const w = (worstScore[answers.worst_case] ?? 50) * 0.40;
      const regret = ((answers.regret_asymmetry || 5) / 10) * 100 * 0.35;
      const riskScore = { 0: 70, 1: 60, 2: 50, 3: 40 };
      const r = (riskScore[answers.risk_calibration] ?? 55) * 0.25;
      return Math.round(w + regret + r);
    }
  }
];

// 理论分类标签
const THEORY_DISCIPLINES = {
  '认知心理学': '#7C6FF7',
  '哲学 / 物理学思维': '#5B8DEF',
  '存在主义心理学 / 积极心理学': '#A78BFA',
  '行为心理学 / 决策科学': '#34D399',
  '经济学': '#FBBF24',
  '概率论 / 统计学': '#60A5FA',
  '系统思维 / 复杂性理论': '#F87171',
  '行为经济学': '#A78BFA'
};

// 综合报告的文字建议生成
function generateInsight(theoryId, score, answers) {
  const insights = {
    cognitive_bias: {
      high: '你的认知偏见意识较强，在这个决策中思维相对清晰理性。',
      medium: '你的决策中存在一些认知偏见，建议特别注意确认偏见和沉没成本的影响。',
      low: '检测到较强的认知偏见倾向，强烈建议在做出最终决定前，主动寻求不同意见。'
    },
    first_principles: {
      high: '你的分析建立在扎实的事实基础上，而非假设。决策根基稳固。',
      medium: '你的分析混合了事实与假设，建议进一步区分并验证关键假设。',
      low: '当前决策可能过度依赖未经验证的假设。尝试用第一性原理重新推演。'
    },
    values_alignment: {
      high: '这个决策与你的核心价值观高度一致，长期满意度有保障。',
      medium: '决策与价值观存在一定张力，建议明确具体的妥协点是否可以接受。',
      low: '这个决策与你的价值观存在较明显的冲突，需要认真权衡是否会带来长期遗憾。'
    },
    ten_ten_ten: {
      high: '从短中长期看，这个决策都呈现积极前景，时间维度分析结果一致。',
      medium: '短期与长期之间存在一定落差，确保你做的是对长期有利的选择。',
      low: '短期诱惑可能正在影响你的长期判断，重新审视10年维度的影响。'
    },
    opportunity_cost: {
      high: '当前方案相比替代方案具有明显优势，机会成本较低。',
      medium: '存在一定机会成本，建议对替代方案做更系统的评估再决定。',
      low: '替代方案的价值可能被低估了，建议认真重新评估你放弃的选项。'
    },
    bayesian: {
      high: '你的判断有充分的证据支持，概率评估较为可靠。',
      medium: '证据基础尚不完善，建议收集更多数据再做决定，或对不确定性保持明确预期。',
      low: '当前决策的证据基础薄弱，成功概率不确定性较高，需要建立风险缓冲。'
    },
    second_order: {
      high: '你对这个决策的连锁效应有清晰认识，系统性风险较低。',
      medium: '部分二阶效应尚未清晰，建议进一步推演关键的连锁影响。',
      low: '存在较多未被评估的连锁效应，意外后果风险较高，建议深入推演。'
    },
    loss_aversion: {
      high: '你的风险感知较为客观，不存在明显的过度损失厌恶。',
      medium: '存在一定程度的损失厌恶偏差，避免让恐惧主导理性判断。',
      low: '你可能因为损失厌恶而过度回避了一个值得尝试的机会，建议重新评估真实风险。'
    }
  };
  const level = score >= 65 ? 'high' : score >= 40 ? 'medium' : 'low';
  return insights[theoryId]?.[level] || '';
}

// 生成综合建议
function generateOverallAdvice(scores) {
  const avgScore = Object.values(scores).reduce((s, v) => s + v, 0) / Object.keys(scores).length;
  const lowScoreTheories = Object.entries(scores)
    .filter(([, v]) => v < 40)
    .map(([k]) => THEORIES.find(t => t.id === k)?.name)
    .filter(Boolean);

  if (avgScore >= 70) {
    return {
      level: 'positive',
      title: '综合评估：可以推进',
      text: `你的决策在多维度分析中表现良好（综合得分 ${Math.round(avgScore)}/100）。各项指标显示这是一个经过充分思考的选择。${lowScoreTheories.length ? `建议特别关注：${lowScoreTheories.join('、')}这几个维度。` : ''}`,
      color: '#34D399'
    };
  } else if (avgScore >= 50) {
    return {
      level: 'caution',
      title: '综合评估：谨慎推进',
      text: `你的决策存在一些值得关注的风险点（综合得分 ${Math.round(avgScore)}/100）。${lowScoreTheories.length ? `以下维度需要重点关注：${lowScoreTheories.join('、')}。` : ''}建议在这些方面进一步思考后再做决定。`,
      color: '#FBBF24'
    };
  } else {
    return {
      level: 'warning',
      title: '综合评估：建议暂缓',
      text: `多个维度显示这个决策存在重大风险（综合得分 ${Math.round(avgScore)}/100）。${lowScoreTheories.length ? `特别是${lowScoreTheories.join('、')}等方面存在明显问题。` : ''}强烈建议在采取行动前进行更深入的分析和准备。`,
      color: '#F87171'
    };
  }
}
