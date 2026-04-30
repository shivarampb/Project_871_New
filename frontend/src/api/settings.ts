import client from './client'

export const getConfig = () => client.get('/config').then(r => r.data)
export const saveConfig = (data: object) => client.post('/config', data).then(r => r.data)
export const getStatus = () => client.get('/status').then(r => r.data)
export const testConnection = (provider?: string) =>
  client.post('/test-connection', { provider }).then(r => r.data)
