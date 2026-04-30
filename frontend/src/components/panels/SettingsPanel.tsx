import { useState, useEffect } from 'react'
import { X, CheckCircle, XCircle, Loader } from 'lucide-react'
import { getConfig, saveConfig, testConnection } from '../../api/settings'

interface Props { onClose: () => void }

const PROVIDERS = ['glm', 'anthropic', 'openai', 'gemini', 'ollama', 'lmstudio']
const CLOUD_PROVIDERS = ['anthropic', 'openai', 'gemini', 'glm']
const LOCAL_PROVIDERS = ['ollama', 'lmstudio']

const PROVIDER_LABELS: Record<string, string> = {
  glm: 'GLM (ZhipuAI)',
  anthropic: 'Anthropic (Claude)',
  openai: 'OpenAI (GPT)',
  gemini: 'Google Gemini',
  ollama: 'Ollama (Local)',
  lmstudio: 'LM Studio (Local)',
}

const DEFAULT_MODELS: Record<string, string> = {
  glm: 'glm-4-plus',
  anthropic: 'claude-sonnet-4-5',
  openai: 'gpt-4o',
  gemini: 'gemini-2.5-flash',
  ollama: 'llama3',
  lmstudio: 'local-model',
}

export function SettingsPanel({ onClose }: Props) {
  const [config, setConfig] = useState<Record<string, any>>({})
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => { getConfig().then(setConfig) }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaveResult(null)
    try {
      await saveConfig(config)
      setSaveResult({ ok: true, msg: 'Settings saved successfully.' })
    } catch (e: any) {
      setSaveResult({ ok: false, msg: e.message ?? 'Failed to save settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const r = await testConnection(config.provider)
      setTestResult({ ok: r.ok, msg: r.ok ? `OK: ${r.response?.slice(0, 80)}` : (r.error || 'Failed') })
    } catch (e: any) {
      setTestResult({ ok: false, msg: e.message })
    } finally {
      setTesting(false)
    }
  }

  const setProviderField = (provider: string, field: string, value: string) =>
    setConfig(c => ({ ...c, [provider]: { ...c[provider], [field]: value } }))

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-navy-800 rounded-xl w-full max-w-lg border border-navy-700 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-navy-700">
          <h2 className="font-semibold text-white">LLM Provider Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Active Provider */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Active Provider</label>
            <select
              value={config.provider || 'glm'}
              onChange={e => setConfig(c => ({ ...c, provider: e.target.value }))}
              className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              {PROVIDERS.map(p => (
                <option key={p} value={p}>{PROVIDER_LABELS[p] ?? p}</option>
              ))}
            </select>
          </div>

          {/* Cloud providers — API key + model */}
          {CLOUD_PROVIDERS.map(p => (
            <div key={p} className="border border-navy-700 rounded-lg p-3 space-y-2">
              <div className="text-xs font-semibold text-accent uppercase tracking-wide">
                {PROVIDER_LABELS[p] ?? p}
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">API Key</label>
                <input
                  type="password"
                  value={config[p]?.api_key || ''}
                  onChange={e => setProviderField(p, 'api_key', e.target.value)}
                  placeholder="Enter API key"
                  className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Model</label>
                <input
                  value={config[p]?.model || ''}
                  onChange={e => setProviderField(p, 'model', e.target.value)}
                  placeholder={DEFAULT_MODELS[p] ?? ''}
                  className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          ))}

          {/* Local providers — URL + model */}
          {LOCAL_PROVIDERS.map(p => (
            <div key={p} className="border border-navy-700 rounded-lg p-3 space-y-2">
              <div className="text-xs font-semibold text-accent uppercase tracking-wide">
                {PROVIDER_LABELS[p] ?? p}
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Server URL</label>
                <input
                  value={config[p]?.url || ''}
                  onChange={e => setProviderField(p, 'url', e.target.value)}
                  placeholder={p === 'ollama' ? 'http://localhost:11434' : 'http://localhost:1234'}
                  className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Model</label>
                <input
                  value={config[p]?.model || ''}
                  onChange={e => setProviderField(p, 'model', e.target.value)}
                  placeholder={DEFAULT_MODELS[p] ?? ''}
                  className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          ))}

          {/* Fallback Chain */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Fallback Chain (comma-separated)</label>
            <input
              value={(config.fallback_chain || []).join(', ')}
              onChange={e => setConfig(c => ({
                ...c,
                fallback_chain: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean)
              }))}
              placeholder="glm, anthropic, openai, gemini, ollama"
              className="w-full bg-navy-900 border border-navy-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              If the active provider fails, the next one in this list is tried automatically.
            </p>
          </div>

          {/* Test result */}
          {testResult && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded text-sm ${testResult.ok ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
              {testResult.ok ? <CheckCircle size={14} /> : <XCircle size={14} />}
              {testResult.msg}
            </div>
          )}

          {/* Save result */}
          {saveResult && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded text-sm ${saveResult.ok ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
              {saveResult.ok ? <CheckCircle size={14} /> : <XCircle size={14} />}
              {saveResult.msg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-5 py-4 border-t border-navy-700">
          <button
            onClick={handleTest}
            disabled={testing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-700 hover:bg-navy-600 text-sm text-white transition-colors disabled:opacity-50"
          >
            {testing ? <Loader size={14} className="animate-spin" /> : null}
            Test Connection
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="ml-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm text-white font-medium transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
