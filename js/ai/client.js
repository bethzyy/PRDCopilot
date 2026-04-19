// AI API Client — 流式/非流式调用
export async function callChatAPI(apiEndpoint, apiKey, apiModel, messages, onChunk, maxTokens) {
  const useStream = !!onChunk;
  const resp = await fetch(apiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
    body: JSON.stringify({ model: apiModel || 'glm-4-airx', messages, max_tokens: maxTokens || 800, temperature: 0.6, stream: useStream }),
  });
  if (!resp.ok) {
    let errMsg = 'API返回 ' + resp.status;
    try { const errData = await resp.json(); errMsg += ': ' + (errData.error && errData.error.message || JSON.stringify(errData)); } catch (e) {}
    throw new Error(errMsg);
  }
  if (!useStream) {
    const data = await resp.json();
    return (data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '');
  }
  // SSE streaming
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data:')) continue;
      const dataStr = trimmed.slice(5).trim();
      if (dataStr === '[DONE]') continue;
      try {
        const json = JSON.parse(dataStr);
        const delta = json.choices && json.choices[0] && json.choices[0].delta;
        if (delta) {
          const content = delta.content || '';
          if (content) { full += content; onChunk(content); }
        }
      } catch (e) {}
    }
  }
  // 流式为空时非流式重试
  if (!full.trim()) {
    console.warn('[AI] 流式返回为空，非流式重试');
    try {
      const resp2 = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({ model: apiModel || 'glm-4-airx', messages, max_tokens: maxTokens || 800, temperature: 0.6, stream: false }),
      });
      if (resp2.ok) {
        const data2 = await resp2.json();
        full = data2.choices && data2.choices[0] && data2.choices[0].message ? data2.choices[0].message.content : '';
        if (full) onChunk(full);
      }
    } catch (e) { console.error('[AI] 非流式重试失败:', e); }
  }
  return full;
}

export function isReasoningModel(apiModel) {
  return /glm-5|deepseek-r1|o1|o3/.test(apiModel || '');
}
