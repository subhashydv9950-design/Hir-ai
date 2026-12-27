const configs = {
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: 'GEMINI_API_KEY', model: 'gemini-2.5-flash' },
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', model: 'llama-3.3-70b-versatile' },
  openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', key: 'OPENROUTER_API_KEY', model: 'openrouter/free' },
  ollama: { url: 'http://127.0.0.1:11434/v1/chat/completions', model: 'llama3.2' }
};
export function available(env = process.env) {
  return Object.keys(configs).filter(name => name === 'ollama' ? env.OLLAMA_ENABLED === 'true' : Boolean(env[configs[name].key]));
}
export async function chat(messages, provider = 'auto', { env = process.env, fetcher = fetch } = {}) {
  if (!Array.isArray(messages) || !messages.length || messages.length > 50 || messages.some(m => !['user','assistant','system'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 12000)) throw Object.assign(new Error('Invalid messages'), {status:400});
  if (provider !== 'auto' && !configs[provider]) throw Object.assign(new Error('Unknown provider'), {status:400});
  const candidates = provider === 'auto' ? available(env) : available(env).filter(n => n === provider);
  if (!candidates.length) throw Object.assign(new Error('No configured provider'), {status:503});
  for (const name of candidates) {
    const c = configs[name];
    try {
      const response = await fetcher(c.url, {method:'POST', headers:{'Content-Type':'application/json', ...(c.key ? {Authorization:'Bearer '+env[c.key]} : {})}, body:JSON.stringify({model:c.model,messages}), signal:AbortSignal.timeout(25000)});
      if (!response.ok) { if ([401,403,408,429].includes(response.status) || response.status >= 500) continue; throw Object.assign(new Error('Provider rejected request'), {status:400}); }
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.trim()) return {content,provider:name,model:data.model || c.model};
    } catch (error) { if (error.status === 400) throw error; }
  }
  throw Object.assign(new Error('AI providers unavailable. Please retry later.'), {status:503});
}
