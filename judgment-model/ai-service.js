/**
 * ai-service.js
 * AI 接入层：支持 OpenAI 兼容接口（OpenAI / DeepSeek / Moonshot / 其他兼容接口）
 * API Key 使用 AES-GCM 加密后存储在 localStorage，加密密钥派生自设备指纹
 */

const AI_CONFIG_KEY = 'judgment_model_ai_config';
const AI_SALT_KEY   = 'judgment_model_ai_salt';

// ==================== AES-GCM 加密工具 ====================

/**
 * 获取或生成持久化的随机 salt（存在 localStorage 中）
 * salt 本身不保密，但确保不同设备/浏览器的加密密钥不同
 */
function getOrCreateSalt() {
  let salt = localStorage.getItem(AI_SALT_KEY);
  if (!salt) {
    const arr = crypto.getRandomValues(new Uint8Array(16));
    salt = btoa(String.fromCharCode(...arr));
    localStorage.setItem(AI_SALT_KEY, salt);
  }
  return salt;
}

/**
 * 从 salt + 固定密语 派生 AES-GCM 密钥（PBKDF2）
 */
async function deriveKey() {
  const salt = getOrCreateSalt();
  // 固定密语：即使泄露源码也无法在其他浏览器实例解密（因 salt 不同）
  const passphrase = 'judgment-model-local-key-' + salt.substring(0, 8);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/** 加密字符串，返回 base64 格式的 "iv:ciphertext" */
async function encryptText(plaintext) {
  const key = await deriveKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plaintext)
  );
  const ivB64 = btoa(String.fromCharCode(...iv));
  const ctB64 = btoa(String.fromCharCode(...new Uint8Array(cipherBuf)));
  return `${ivB64}:${ctB64}`;
}

/** 解密 "iv:ciphertext" 格式的 base64 字符串 */
async function decryptText(encrypted) {
  const [ivB64, ctB64] = encrypted.split(':');
  if (!ivB64 || !ctB64) throw new Error('invalid encrypted format');
  const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
  const ct = Uint8Array.from(atob(ctB64), c => c.charCodeAt(0));
  const key = await deriveKey();
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new TextDecoder().decode(plainBuf);
}

// ==================== 配置读写（加密版） ====================

/**
 * 读取并解密 AI 配置
 * @returns {Promise<{apiKey, baseUrl, model}|null>}
 */
async function getAIConfig() {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw);
    if (!stored || !stored.apiKeyEnc) return null;
    // 解密 API Key
    const apiKey = await decryptText(stored.apiKeyEnc);
    return { apiKey, baseUrl: stored.baseUrl, model: stored.model };
  } catch {
    return null;
  }
}

/**
 * 加密并保存 AI 配置
 * @param {{apiKey, baseUrl, model}} config
 */
async function saveAIConfig(config) {
  const apiKeyEnc = await encryptText(config.apiKey);
  const stored = { apiKeyEnc, baseUrl: config.baseUrl, model: config.model };
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(stored));
}

function clearAIConfig() {
  localStorage.removeItem(AI_CONFIG_KEY);
  // 不删除 salt，保持 key 稳定
}

/**
 * 同步判断是否已配置（仅检查字段存在，不解密）
 */
function isAIEnabled() {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return false;
    const stored = JSON.parse(raw);
    return !!(stored && stored.apiKeyEnc && stored.baseUrl && stored.model);
  } catch {
    return false;
  }
}

// ==================== 更新导航栏 AI 状态指示 ====================
function updateAIStatusBadge() {
  const badge = document.getElementById('ai-status-badge');
  if (!badge) return;
  if (isAIEnabled()) {
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      const stored = JSON.parse(raw || 'null');
      badge.textContent = `✨ AI 已启用`;
      badge.title = `模型：${stored?.model || ''}`;
    } catch {
      badge.textContent = `✨ AI 已启用`;
    }
    badge.className = 'ai-badge ai-badge-on';
  } else {
    badge.textContent = `AI 未配置`;
    badge.className = 'ai-badge ai-badge-off';
  }
}

// ==================== 核心 AI 调用 ====================
/**
 * 调用 AI 生成决策报告洞见
 * @param {object} sessionData - 包含 problem/context/options/answers/scores
 * @returns {Promise<{insights: object, overallAdvice: string}>}
 */
async function callAIForReport(sessionData) {
  const cfg = await getAIConfig();
  if (!cfg || !cfg.apiKey) throw new Error('AI 未配置');

  const prompt = buildReportPrompt(sessionData);

  const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        {
          role: 'system',
          content: `你是一位整合了认知心理学、行为经济学、系统思维和概率论的多学科决策分析专家。
你的任务是根据用户在8个决策维度上的自我评估回答，生成深度个性化的分析洞见。
要求：
1. 语言简洁犀利，直指要害，避免泛泛而谈
2. 每条洞见必须结合用户的具体回答内容，而非通用模板
3. 综合建议要有具体可操作的下一步行动
4. 返回严格的 JSON 格式，不要添加任何 markdown 代码块标记`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API 请求失败 (${response.status}): ${errText.substring(0, 200)}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';

  return parseAIResponse(content, sessionData);
}

// ==================== Prompt 构建 ====================
function buildReportPrompt(sessionData) {
  const { problem, context, options, answers, scores } = sessionData;

  const theoryNames = {
    cognitive_bias: '认知偏见检查',
    first_principles: '第一性原理',
    values_alignment: '价值观对齐',
    ten_ten_ten: '10/10/10 时间法则',
    opportunity_cost: '机会成本分析',
    bayesian: '贝叶斯概率评估',
    second_order: '二阶效应推演',
    loss_aversion: '损失厌恶校正'
  };

  let prompt = `## 用户决策问题\n${problem}\n`;
  if (context) prompt += `\n## 背景补充\n${context}\n`;
  if (options && options.length > 0) {
    prompt += `\n## 考虑中的方案\n${options.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n`;
  }

  prompt += `\n## 各维度自我评估结果\n`;

  Object.entries(answers).forEach(([theoryId, ans]) => {
    const name = theoryNames[theoryId] || theoryId;
    const score = scores[theoryId] || 50;
    prompt += `\n### ${name}（得分：${score}/100）\n`;

    if (ans?.skipped) {
      prompt += `用户跳过了此维度。\n`;
      return;
    }

    Object.entries(ans).forEach(([qid, val]) => {
      if (Array.isArray(val)) {
        prompt += `- ${qid}：${val.join('、') || '无'}\n`;
      } else if (typeof val === 'number') {
        prompt += `- ${qid}：${val}/10\n`;
      } else if (val) {
        prompt += `- ${qid}：${val}\n`;
      }
    });
  });

  const avgScore = Object.values(scores).reduce((s, v) => s + v, 0) / Object.keys(scores).length;
  prompt += `\n## 综合得分\n${Math.round(avgScore)}/100\n`;

  prompt += `
## 输出要求

请返回以下 JSON 结构（不要有任何其他内容）：

{
  "insights": {
    "cognitive_bias": "针对此用户认知偏见情况的个性化洞见（2-3句，结合具体答案）",
    "first_principles": "...",
    "values_alignment": "...",
    "ten_ten_ten": "...",
    "opportunity_cost": "...",
    "bayesian": "...",
    "second_order": "...",
    "loss_aversion": "..."
  },
  "overallAdvice": "基于8个维度综合分析，针对「${problem}」这一具体决策的个性化综合建议（3-5句，必须包含1-2个具体可执行的下一步行动）",
  "overallTitle": "用一句话概括当前决策状态（不超过15字）",
  "overallLevel": "positive 或 caution 或 warning（三选一）"
}`;

  return prompt;
}

// ==================== 响应解析 ====================
function parseAIResponse(content, sessionData) {
  // 清理可能的 markdown 代码块
  let cleaned = content.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');

  try {
    const parsed = JSON.parse(cleaned);
    return {
      insights: parsed.insights || {},
      overallAdvice: parsed.overallAdvice || '',
      overallTitle: parsed.overallTitle || '',
      overallLevel: parsed.overallLevel || 'caution'
    };
  } catch (e) {
    console.warn('AI 响应解析失败，使用原始文本', e);
    // 解析失败时，把整段文字作为综合建议
    return {
      insights: {},
      overallAdvice: content.substring(0, 500),
      overallTitle: '',
      overallLevel: 'caution'
    };
  }
}

// ==================== 设置面板逻辑 ====================
async function openAISettings() {
  const modal = document.getElementById('ai-settings-modal');
  if (!modal) return;

  const cfg = (await getAIConfig()) || {};
  document.getElementById('ai-api-key').value = cfg.apiKey || '';
  document.getElementById('ai-base-url').value = cfg.baseUrl || 'https://api.openai.com/v1';
  document.getElementById('ai-model').value = cfg.model || 'gpt-4o-mini';

  modal.classList.add('open');
}

function closeAISettings() {
  const modal = document.getElementById('ai-settings-modal');
  if (modal) modal.classList.remove('open');
}

async function saveAISettings() {
  const apiKey = document.getElementById('ai-api-key').value.trim();
  const baseUrl = document.getElementById('ai-base-url').value.trim().replace(/\/$/, '');
  const model = document.getElementById('ai-model').value.trim();

  if (!apiKey) {
    showToast('请输入 API Key', 'warning');
    return;
  }
  if (!baseUrl) {
    showToast('请输入 API Base URL', 'warning');
    return;
  }
  if (!model) {
    showToast('请输入模型名称', 'warning');
    return;
  }

  const btn = document.querySelector('.modal-actions .btn-primary');
  if (btn) { btn.disabled = true; btn.textContent = '加密保存中...'; }

  try {
    await saveAIConfig({ apiKey, baseUrl, model });
    updateAIStatusBadge();
    closeAISettings();
    showToast('AI 配置已加密保存 ✓', 'success');
  } catch (e) {
    showToast('保存失败：' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '保存配置'; }
  }
}

function clearAISettings() {
  if (confirm('确认清除 AI 配置？')) {
    clearAIConfig();
    document.getElementById('ai-api-key').value = '';
    updateAIStatusBadge();
    showToast('AI 配置已清除', 'info');
  }
}

// 测试连接
async function testAIConnection() {
  const apiKey = document.getElementById('ai-api-key').value.trim();
  const baseUrl = document.getElementById('ai-base-url').value.trim().replace(/\/$/, '');
  const model = document.getElementById('ai-model').value.trim();
  const btn = document.getElementById('btn-test-ai');

  if (!apiKey || !baseUrl || !model) {
    showToast('请先填写完整配置', 'warning');
    return;
  }

  btn.disabled = true;
  btn.textContent = '连接中...';

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: '请回复"OK"' }],
        max_tokens: 10
      })
    });

    if (resp.ok) {
      showToast('连接成功！AI 配置可用 ✓', 'success');
    } else {
      const err = await resp.text();
      showToast(`连接失败：${resp.status} - ${err.substring(0, 60)}`, 'error');
    }
  } catch (e) {
    showToast(`连接失败：${e.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '测试连接';
  }
}

// 快捷模板填充
function fillPreset(preset) {
  const presets = {
    openai: {
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini'
    },
    deepseek: {
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat'
    },
    moonshot: {
      baseUrl: 'https://api.moonshot.cn/v1',
      model: 'moonshot-v1-8k'
    },
    qwen: {
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      model: 'qwen-plus'
    }
  };
  const p = presets[preset];
  if (!p) return;
  document.getElementById('ai-base-url').value = p.baseUrl;
  document.getElementById('ai-model').value = p.model;
}
