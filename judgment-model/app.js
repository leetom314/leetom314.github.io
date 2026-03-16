/**
 * app.js
 * 决策模型核心逻辑：步骤状态机、报告生成、localStorage 历史管理
 */

// ==================== 全局状态 ====================
let sessionState = {
  sessionId: null,
  createdAt: null,
  problem: '',
  context: '',
  options: [],
  currentStep: -1, // -1=首页, 0-7=分析步骤, 8=报告页
  answers: {},
  scores: {},
  report: null
};

let currentPage = 'home'; // home | wizard | report | history | knowledge

// ==================== 页面路由 ====================
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.opacity = '0';
    p.style.transform = 'translateY(20px)';
  });
  const target = document.getElementById(`page-${page}`);
  if (target) {
    target.classList.add('active');
    setTimeout(() => {
      target.style.opacity = '1';
      target.style.transform = 'translateY(0)';
    }, 50);
  }
  currentPage = page;

  // 更新导航高亮
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.classList.toggle('nav-active', el.dataset.nav === page);
  });
}

// ==================== 开始分析 ====================
function startAnalysis() {
  const problemInput = document.getElementById('problem-input');
  const contextInput = document.getElementById('context-input');
  const problem = problemInput?.value?.trim();

  if (!problem) {
    shakeElement(problemInput);
    showToast('请先描述您的决策问题', 'warning');
    return;
  }

  // 收集方案选项
  const optionInputs = document.querySelectorAll('.option-input');
  const options = Array.from(optionInputs)
    .map(i => i.value.trim())
    .filter(Boolean);

  sessionState = {
    sessionId: generateId(),
    createdAt: new Date().toISOString(),
    problem,
    context: contextInput?.value?.trim() || '',
    options,
    currentStep: 0,
    answers: {},
    scores: {},
    report: null
  };

  // 更新向导页的问题摘要
  document.getElementById('wizard-problem-text').textContent = problem;

  showPage('wizard');
  renderStep(0);
}

// ==================== 步骤渲染 ====================
function renderStep(stepIndex) {
  const theory = THEORIES[stepIndex];
  if (!theory) return;

  sessionState.currentStep = stepIndex;

  // 更新进度条
  updateProgressBar(stepIndex);

  // 更新理论信息
  document.getElementById('step-icon').textContent = theory.icon;
  document.getElementById('step-name').textContent = theory.name;
  document.getElementById('step-source').textContent = theory.source;
  document.getElementById('step-discipline').textContent = theory.discipline;
  document.getElementById('step-description').textContent = theory.description;
  document.getElementById('step-key-insight').textContent = theory.keyInsight;
  document.getElementById('step-source-full').textContent = theory.sourceFull;

  // 设置进度步骤高亮颜色
  document.documentElement.style.setProperty('--step-color', theory.color);

  // 渲染问题区域
  const questionsContainer = document.getElementById('questions-container');
  questionsContainer.innerHTML = '';

  theory.questions.forEach((q, qi) => {
    const qEl = createQuestionElement(q, qi, stepIndex);
    questionsContainer.appendChild(qEl);
  });

  // 填充已有答案
  restoreAnswers(stepIndex);

  // 更新导航按钮
  document.getElementById('btn-prev').disabled = stepIndex === 0;
  document.getElementById('btn-next').textContent =
    stepIndex === THEORIES.length - 1 ? '生成报告 →' : '下一步 →';

  // 步骤切换动画
  animateStepIn(questionsContainer);

  // 更新侧边栏摘要
  updateSideSummary(stepIndex);
}

function createQuestionElement(q, qi, stepIndex) {
  const wrapper = document.createElement('div');
  wrapper.className = 'question-card';
  wrapper.style.animationDelay = `${qi * 0.1}s`;

  const label = document.createElement('label');
  label.className = 'question-label';
  label.textContent = `${qi + 1}. ${q.text}`;
  if (q.tip) {
    const tip = document.createElement('span');
    tip.className = 'question-tip';
    tip.innerHTML = `💡 ${q.tip}`;
    label.appendChild(tip);
  }
  wrapper.appendChild(label);

  let inputEl;

  switch (q.type) {
    case 'scale':
      inputEl = createScaleInput(q);
      break;
    case 'textarea':
      inputEl = createTextareaInput(q);
      break;
    case 'select':
      inputEl = createSelectInput(q);
      break;
    case 'checkbox':
      inputEl = createCheckboxInput(q);
      break;
    default:
      inputEl = document.createElement('div');
  }

  inputEl.dataset.qid = q.id;
  wrapper.appendChild(inputEl);
  return wrapper;
}

function createScaleInput(q) {
  const container = document.createElement('div');
  container.className = 'scale-container';

  const labels = document.createElement('div');
  labels.className = 'scale-labels';
  labels.innerHTML = `<span>${q.scaleMin}</span><span>${q.scaleMax}</span>`;

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = '10';
  slider.value = '5';
  slider.className = 'scale-slider';
  slider.dataset.qid = q.id;

  const valueDisplay = document.createElement('div');
  valueDisplay.className = 'scale-value';
  valueDisplay.textContent = '5 / 10';

  slider.addEventListener('input', () => {
    valueDisplay.textContent = `${slider.value} / 10`;
    updateSliderBackground(slider);
  });

  updateSliderBackground(slider);
  container.appendChild(labels);
  container.appendChild(slider);
  container.appendChild(valueDisplay);
  return container;
}

function createTextareaInput(q) {
  const ta = document.createElement('textarea');
  ta.className = 'glass-input answer-textarea';
  ta.placeholder = q.placeholder || '请在此输入您的思考...';
  ta.rows = 4;
  ta.dataset.qid = q.id;

  const counter = document.createElement('div');
  counter.className = 'char-counter';
  counter.textContent = '0 字';

  ta.addEventListener('input', () => {
    counter.textContent = `${ta.value.length} 字`;
  });

  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  wrapper.appendChild(ta);
  wrapper.appendChild(counter);
  wrapper.dataset.qid = q.id;
  return wrapper;
}

function createSelectInput(q) {
  const container = document.createElement('div');
  container.className = 'select-options';
  container.dataset.qid = q.id;

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'select-option-btn';
    btn.textContent = opt;
    btn.dataset.value = i;
    btn.addEventListener('click', () => {
      container.querySelectorAll('.select-option-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    container.appendChild(btn);
  });

  return container;
}

function createCheckboxInput(q) {
  const container = document.createElement('div');
  container.className = 'checkbox-grid';
  container.dataset.qid = q.id;

  q.options.forEach((opt) => {
    const label = document.createElement('label');
    label.className = 'checkbox-item';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = opt;
    cb.addEventListener('change', () => {
      const checked = container.querySelectorAll('input:checked');
      if (checked.length > 5) { cb.checked = false; }
      label.classList.toggle('checked', cb.checked);
    });

    label.appendChild(cb);
    label.appendChild(document.createTextNode(opt));
    container.appendChild(label);
  });

  return container;
}

// ==================== 答案收集与恢复 ====================
function collectAnswers(stepIndex) {
  const theory = THEORIES[stepIndex];
  const answers = {};

  theory.questions.forEach(q => {
    const el = document.querySelector(`[data-qid="${q.id}"]`);
    if (!el) return;

    switch (q.type) {
      case 'scale': {
        const slider = el.tagName === 'INPUT' ? el : el.querySelector('input[type=range]');
        answers[q.id] = slider ? parseInt(slider.value) : 5;
        break;
      }
      case 'textarea': {
        const ta = el.tagName === 'TEXTAREA' ? el : el.querySelector('textarea');
        answers[q.id] = ta ? ta.value.trim() : '';
        break;
      }
      case 'select': {
        const selected = el.querySelector('.select-option-btn.selected');
        answers[q.id] = selected ? parseInt(selected.dataset.value) : null;
        break;
      }
      case 'checkbox': {
        const checked = Array.from(el.querySelectorAll('input:checked')).map(c => c.value);
        answers[q.id] = checked;
        break;
      }
    }
  });

  sessionState.answers[theory.id] = answers;
  sessionState.scores[theory.id] = theory.scoreFormula(answers);
}

function restoreAnswers(stepIndex) {
  const theory = THEORIES[stepIndex];
  const saved = sessionState.answers[theory.id];
  if (!saved) return;

  theory.questions.forEach(q => {
    const el = document.querySelector(`[data-qid="${q.id}"]`);
    if (!el || saved[q.id] === undefined) return;

    switch (q.type) {
      case 'scale': {
        const slider = el.tagName === 'INPUT' ? el : el.querySelector('input[type=range]');
        if (slider) {
          slider.value = saved[q.id];
          slider.dispatchEvent(new Event('input'));
        }
        break;
      }
      case 'textarea': {
        const ta = el.tagName === 'TEXTAREA' ? el : el.querySelector('textarea');
        if (ta) { ta.value = saved[q.id]; ta.dispatchEvent(new Event('input')); }
        break;
      }
      case 'select': {
        const btn = el.querySelector(`[data-value="${saved[q.id]}"]`);
        if (btn) btn.classList.add('selected');
        break;
      }
      case 'checkbox': {
        const values = saved[q.id] || [];
        el.querySelectorAll('input[type=checkbox]').forEach(cb => {
          cb.checked = values.includes(cb.value);
          cb.closest('label')?.classList.toggle('checked', cb.checked);
        });
        break;
      }
    }
  });
}

// ==================== 步骤导航 ====================
function nextStep() {
  collectAnswers(sessionState.currentStep);

  if (sessionState.currentStep < THEORIES.length - 1) {
    renderStep(sessionState.currentStep + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    generateReport();
  }
}

function prevStep() {
  if (sessionState.currentStep > 0) {
    collectAnswers(sessionState.currentStep);
    renderStep(sessionState.currentStep - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function skipStep() {
  const theory = THEORIES[sessionState.currentStep];
  // 跳过时给一个中性默认分
  sessionState.scores[theory.id] = 50;
  sessionState.answers[theory.id] = { skipped: true };

  if (sessionState.currentStep < THEORIES.length - 1) {
    renderStep(sessionState.currentStep + 1);
  } else {
    generateReport();
  }
}

// ==================== 进度条 ====================
function updateProgressBar(currentStep) {
  const steps = document.querySelectorAll('.progress-step');
  steps.forEach((step, i) => {
    step.classList.remove('active', 'completed');
    if (i < currentStep) step.classList.add('completed');
    else if (i === currentStep) step.classList.add('active');
  });

  const progressFill = document.getElementById('progress-fill');
  if (progressFill) {
    const pct = (currentStep / (THEORIES.length - 1)) * 100;
    progressFill.style.width = `${pct}%`;
  }
}

// ==================== 侧边摘要 ====================
function updateSideSummary(currentStep) {
  const container = document.getElementById('side-summary');
  if (!container) return;

  container.innerHTML = '';
  for (let i = 0; i < currentStep; i++) {
    const t = THEORIES[i];
    const score = sessionState.scores[t.id];
    if (score === undefined) continue;

    const item = document.createElement('div');
    item.className = 'summary-item';
    const color = score >= 65 ? '#34D399' : score >= 40 ? '#FBBF24' : '#F87171';
    item.innerHTML = `
      <span class="summary-icon">${t.icon}</span>
      <span class="summary-name">${t.name}</span>
      <span class="summary-score" style="color:${color}">${score}</span>
    `;
    container.appendChild(item);
  }
}

// ==================== 报告生成 ====================
async function generateReport() {
  // 确保最后一步被收集
  if (sessionState.currentStep < THEORIES.length) {
    collectAnswers(sessionState.currentStep);
  }

  const scores = sessionState.scores;
  const avgScore = Object.values(scores).reduce((s, v) => s + v, 0) / Object.keys(scores).length;

  // 先用本地逻辑生成基础报告（确保离线也能用）
  const baseReport = {
    problem: sessionState.problem,
    context: sessionState.context,
    options: sessionState.options,
    scores,
    avgScore: Math.round(avgScore),
    overallAdvice: generateOverallAdvice(scores),
    insights: THEORIES.map(t => ({
      id: t.id,
      name: t.name,
      icon: t.icon,
      color: t.color,
      score: scores[t.id] || 50,
      skipped: sessionState.answers[t.id]?.skipped || false,
      insight: generateInsight(t.id, scores[t.id] || 50, sessionState.answers[t.id] || {}),
      aiGenerated: false
    })),
    createdAt: sessionState.createdAt,
    aiEnhanced: false
  };

  sessionState.report = baseReport;
  saveToHistory(baseReport, sessionState.sessionId);
  renderReport(baseReport);
  showPage('report');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // 如果 AI 已配置，异步增强报告内容
  if (typeof isAIEnabled === 'function' && isAIEnabled()) {
    enhanceReportWithAI(scores, avgScore);
  }
}

/**
 * 异步用 AI 增强报告（不阻塞页面展示）
 */
async function enhanceReportWithAI(scores, avgScore) {
  const aiBar = document.getElementById('ai-loading-bar');
  const aiSection = document.getElementById('ai-enhance-section');

  if (aiSection) aiSection.style.display = 'block';
  if (aiBar) { aiBar.style.width = '0%'; animateAIBar(aiBar); }

  try {
    const aiResult = await callAIForReport({
      problem: sessionState.problem,
      context: sessionState.context,
      options: sessionState.options,
      answers: sessionState.answers,
      scores
    });

    // 用 AI 结果更新报告内容
    const report = sessionState.report;

    // 更新各维度洞见
    report.insights = report.insights.map(insight => {
      const aiText = aiResult.insights?.[insight.id];
      if (aiText && !insight.skipped) {
        return { ...insight, insight: aiText, aiGenerated: true };
      }
      return insight;
    });

    // 更新综合建议
    if (aiResult.overallAdvice) {
      report.overallAdvice = {
        ...report.overallAdvice,
        text: aiResult.overallAdvice,
        title: aiResult.overallTitle || report.overallAdvice.title,
        level: aiResult.overallLevel || report.overallAdvice.level,
        color: { positive: '#34D399', caution: '#FBBF24', warning: '#F87171' }[aiResult.overallLevel] || report.overallAdvice.color
      };
    }

    report.aiEnhanced = true;
    sessionState.report = report;

    // 更新历史中的报告
    saveToHistory(report, sessionState.sessionId);

    // 重新渲染报告内容（局部更新）
    renderReportInsights(report);
    renderReportAdvice(report);
    showAIEnhancedBadge();

    if (aiSection) aiSection.style.display = 'none';
    showToast('✨ AI 深度分析已生成', 'success');

  } catch (e) {
    console.error('AI 增强失败', e);
    if (aiSection) aiSection.style.display = 'none';
    showToast(`AI 分析失败：${e.message.substring(0, 40)}`, 'error');
  }
}

function animateAIBar(bar) {
  let w = 0;
  const iv = setInterval(() => {
    w = Math.min(w + Math.random() * 8, 90);
    bar.style.width = `${w}%`;
    if (w >= 90) clearInterval(iv);
  }, 300);
}

function showAIEnhancedBadge() {
  const badge = document.getElementById('report-ai-badge');
  if (badge) { badge.style.display = 'inline-flex'; }
}

// 局部更新报告洞见（AI 增强后使用）
function renderReportInsights(report) {
  const insightsContainer = document.getElementById('report-insights');
  if (!insightsContainer) return;
  insightsContainer.innerHTML = '';
  report.insights
    .sort((a, b) => a.score - b.score)
    .forEach(insight => {
      const card = document.createElement('div');
      card.className = 'insight-card';
      card.style.borderLeftColor = insight.color;
      const scoreColor = insight.score >= 65 ? '#34D399' : insight.score >= 40 ? '#FBBF24' : '#F87171';
      const aiTag = insight.aiGenerated ? `<span class="ai-tag">✨ AI</span>` : '';
      card.innerHTML = `
        <div class="insight-header">
          <span class="insight-icon">${insight.icon}</span>
          <span class="insight-name">${insight.name}</span>
          ${aiTag}
          <span class="insight-score" style="color:${scoreColor}">${insight.skipped ? '跳过' : insight.score + '/100'}</span>
        </div>
        <p class="insight-text">${insight.skipped ? '此维度已跳过分析' : insight.insight}</p>
        <div class="insight-bar">
          <div class="insight-bar-fill" style="width:${insight.skipped ? 50 : insight.score}%;background:${scoreColor}"></div>
        </div>
      `;
      insightsContainer.appendChild(card);
    });
}

// 局部更新综合建议（AI 增强后使用）
function renderReportAdvice(report) {
  const adviceEl = document.getElementById('report-advice');
  if (!adviceEl) return;
  adviceEl.innerHTML = `
    <div class="advice-header" style="color:${report.overallAdvice.color}">
      ${getAdviceIcon(report.overallAdvice.level)} ${report.overallAdvice.title}
    </div>
    <p class="advice-text">${report.overallAdvice.text}</p>
  `;
}

function renderReport(report) {
  // 问题摘要
  document.getElementById('report-problem').textContent = report.problem;
  document.getElementById('report-date').textContent = new Date(report.createdAt).toLocaleString('zh-CN');
  document.getElementById('report-avg-score').textContent = report.avgScore;

  // 重置 AI 相关 UI
  const aiSection = document.getElementById('ai-enhance-section');
  if (aiSection) aiSection.style.display = 'none';
  const aiBadge = document.getElementById('report-ai-badge');
  if (aiBadge) {
    aiBadge.style.display = report.aiEnhanced ? 'inline-flex' : 'none';
  }

  // 综合建议
  renderReportAdvice(report);

  // 洞见卡片
  renderReportInsights(report);

  // 渲染雷达图
  setTimeout(() => {
    renderRadarChart(report.scores);
  }, 300);
}

function getAdviceIcon(level) {
  return { positive: '✅', caution: '⚠️', warning: '🔴' }[level] || '📊';
}

// ==================== localStorage 历史 ====================
const HISTORY_KEY = 'judgment_model_history';

function saveToHistory(report, sessionId) {
  const history = getHistory();
  const entry = {
    id: sessionId,
    problem: report.problem,
    avgScore: report.avgScore,
    overallLevel: report.overallAdvice.level,
    scores: report.scores,
    createdAt: report.createdAt,
    report
  };
  // 最多保存20条
  history.unshift(entry);
  if (history.length > 20) history.pop();
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function renderHistory() {
  const container = document.getElementById('history-list');
  if (!container) return;

  const history = getHistory();
  container.innerHTML = '';

  if (history.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>暂无历史记录</p><p>完成第一次决策分析后，记录将自动保存在这里。</p></div>';
    return;
  }

  history.forEach(entry => {
    const card = document.createElement('div');
    card.className = 'history-card';
    const levelColors = { positive: '#34D399', caution: '#FBBF24', warning: '#F87171' };
    const color = levelColors[entry.overallLevel] || '#60A5FA';
    const levelText = { positive: '可以推进', caution: '谨慎推进', warning: '建议暂缓' };

    card.innerHTML = `
      <div class="history-header">
        <span class="history-problem">${entry.problem.substring(0, 60)}${entry.problem.length > 60 ? '...' : ''}</span>
        <span class="history-badge" style="background:${color}20;color:${color}">${levelText[entry.overallLevel] || '已分析'}</span>
      </div>
      <div class="history-meta">
        <span>综合得分：<strong style="color:${color}">${entry.avgScore}/100</strong></span>
        <span>${new Date(entry.createdAt).toLocaleString('zh-CN')}</span>
      </div>
      <div class="history-scores-mini">
        ${THEORIES.map(t => {
          const s = entry.scores[t.id] || 0;
          const sc = s >= 65 ? '#34D399' : s >= 40 ? '#FBBF24' : '#F87171';
          return `<span title="${t.name}: ${s}分">${t.icon}<small style="color:${sc}">${s}</small></span>`;
        }).join('')}
      </div>
    `;

    card.addEventListener('click', () => {
      viewHistoryReport(entry);
    });

    container.appendChild(card);
  });
}

function viewHistoryReport(entry) {
  sessionState.report = entry.report;
  sessionState.scores = entry.scores;
  renderReport(entry.report);
  showPage('report');
}

function clearHistory() {
  if (confirm('确认清除所有历史记录？此操作不可撤销。')) {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    showToast('历史记录已清除', 'info');
  }
}

// ==================== 知识库渲染 ====================
function renderKnowledge() {
  const container = document.getElementById('knowledge-list');
  if (!container) return;

  container.innerHTML = '';
  THEORIES.forEach(t => {
    const card = document.createElement('div');
    card.className = 'knowledge-card';
    card.innerHTML = `
      <div class="knowledge-header" style="border-left:4px solid ${t.color}">
        <span class="knowledge-icon">${t.icon}</span>
        <div>
          <h3 class="knowledge-name">${t.name}</h3>
          <span class="knowledge-discipline" style="color:${t.color}">${t.discipline}</span>
        </div>
      </div>
      <p class="knowledge-source">📚 ${t.sourceFull}</p>
      <p class="knowledge-desc">${t.description}</p>
      <div class="knowledge-insight">
        <span class="insight-label">核心洞见</span>
        <p>${t.keyInsight}</p>
      </div>
    `;
    container.appendChild(card);
  });
}

// ==================== 工具函数 ====================
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function updateSliderBackground(slider) {
  const val = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.background = `linear-gradient(to right, var(--step-color, #7C6FF7) ${val}%, rgba(255,255,255,0.1) ${val}%)`;
}

function shakeElement(el) {
  if (!el) return;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 600);
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  const colors = { info: '#60A5FA', warning: '#FBBF24', success: '#34D399', error: '#F87171' };
  toast.style.background = colors[type] || colors.info;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function animateStepIn(container) {
  container.style.opacity = '0';
  container.style.transform = 'translateX(30px)';
  setTimeout(() => {
    container.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    container.style.opacity = '1';
    container.style.transform = 'translateX(0)';
  }, 50);
}

// 添加/删除方案输入
let optionCount = 2;
function addOption() {
  if (optionCount >= 5) { showToast('最多添加5个方案', 'warning'); return; }
  optionCount++;
  const container = document.getElementById('options-container');
  const div = document.createElement('div');
  div.className = 'option-row';
  div.innerHTML = `
    <span class="option-label">方案 ${optionCount}</span>
    <input type="text" class="option-input glass-input" placeholder="描述方案${optionCount}...">
    <button class="btn-icon remove-option" onclick="removeOption(this)">×</button>
  `;
  container.appendChild(div);
}

function removeOption(btn) {
  btn.closest('.option-row')?.remove();
  optionCount = Math.max(2, optionCount - 1);
  // 重新编号
  document.querySelectorAll('.option-label').forEach((el, i) => {
    el.textContent = `方案 ${i + 1}`;
  });
}

// 导出报告（简单文本格式）
function exportReport() {
  if (!sessionState.report) { showToast('没有可导出的报告', 'warning'); return; }
  const r = sessionState.report;
  let text = `# 决策分析报告\n\n`;
  text += `决策问题：${r.problem}\n`;
  text += `分析时间：${new Date(r.createdAt).toLocaleString('zh-CN')}\n`;
  text += `综合得分：${r.avgScore}/100\n\n`;
  text += `## 综合建议\n${r.overallAdvice.title}\n${r.overallAdvice.text}\n\n`;
  text += `## 各维度分析\n`;
  r.insights.forEach(i => {
    text += `\n### ${i.icon} ${i.name}（${i.score}/100）\n${i.insight}\n`;
  });

  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `决策报告-${r.problem.substring(0, 20)}-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('报告已导出', 'success');
}

// 重新开始
function restartAnalysis() {
  sessionState = { sessionId: null, createdAt: null, problem: '', context: '', options: [], currentStep: -1, answers: {}, scores: {}, report: null };
  document.getElementById('problem-input').value = '';
  document.getElementById('context-input').value = '';
  document.getElementById('options-container').querySelectorAll('.option-row').forEach((row, i) => {
    if (i >= 2) row.remove();
    else row.querySelector('.option-input').value = '';
  });
  optionCount = 2;
  showPage('home');
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  showPage('home');

  // 更新 AI 状态指示
  if (typeof updateAIStatusBadge === 'function') updateAIStatusBadge();

  // 绑定导航
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => {
      const page = el.dataset.nav;
      if (page === 'history') renderHistory();
      if (page === 'knowledge') renderKnowledge();
      showPage(page);
    });
  });

  // 绑定向导按钮
  document.getElementById('btn-next')?.addEventListener('click', nextStep);
  document.getElementById('btn-prev')?.addEventListener('click', prevStep);
  document.getElementById('btn-skip')?.addEventListener('click', skipStep);

  // 键盘快捷键
  document.addEventListener('keydown', (e) => {
    if (currentPage === 'wizard') {
      if (e.altKey && e.key === 'ArrowRight') nextStep();
      if (e.altKey && e.key === 'ArrowLeft') prevStep();
    }
  });

  // 理论展开/折叠说明
  const toggleDesc = document.getElementById('toggle-description');
  const descPanel = document.getElementById('description-panel');
  if (toggleDesc && descPanel) {
    toggleDesc.addEventListener('click', () => {
      const isOpen = descPanel.classList.toggle('open');
      toggleDesc.textContent = isOpen ? '收起 ▲' : '展开理论说明 ▼';
    });
  }
});
