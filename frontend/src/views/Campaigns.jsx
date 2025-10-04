import React, { useEffect, useState } from 'react'
import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

function useClient() {
  const instance = axios.create({ baseURL: API_BASE })
  instance.interceptors.request.use(config => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  return instance
}

export default function Campaigns() {
  const client = useClient()
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ advertiser_id: '', name: '', budget: 0, targeting: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await client.get('/api/campaigns')
      setItems(data)
    } catch (e) { setError('Failed to load') } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.advertiser_id || !form.name) { setError('Missing fields'); return }
    try {
      await client.post('/api/campaigns', form)
      setForm({ advertiser_id: '', name: '', budget: 0, targeting: '' })
      await load()
    } catch (e) { setError('Create failed') }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaign Management</h1>
          <p className="text-gray-600 mt-1">Create and manage your advertising campaigns</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            {items.length} campaigns
          </div>
          <button 
            onClick={load} 
            className="btn-secondary"
            disabled={loading}
          >
            {loading ? (
              <div className="flex items-center space-x-2">
                <div className="loading-spinner"></div>
                <span>Loading...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Refresh</span>
              </div>
            )}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Create Campaign Form */}
        <div className="card animate-fade-in">
          <div className="card-header">
            <h2 className="card-title">Create New Campaign</h2>
            <p className="card-subtitle">Set up a new advertising campaign with targeting options</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="form-label">Advertiser ID</label>
              <input 
                placeholder="Enter advertiser ID" 
                className="form-input" 
                value={form.advertiser_id} 
                onChange={e=>setForm({...form, advertiser_id:e.target.value})} 
              />
            </div>
            <div>
              <label className="form-label">Campaign Name</label>
              <input 
                placeholder="Enter campaign name" 
                className="form-input" 
                value={form.name} 
                onChange={e=>setForm({...form, name:e.target.value})} 
              />
            </div>
            <div>
              <label className="form-label">Budget ($)</label>
              <input 
                type="number" 
                placeholder="Enter budget amount" 
                className="form-input" 
                value={form.budget} 
                onChange={e=>setForm({...form, budget:parseInt(e.target.value||0)})} 
              />
            </div>
            <div>
              <label className="form-label">Targeting Criteria</label>
              <textarea 
                placeholder="Enter targeting criteria (e.g., age, location, interests)" 
                className="form-input h-24 resize-none" 
                value={form.targeting} 
                onChange={e=>setForm({...form, targeting:e.target.value})} 
              />
            </div>
            {error && (
              <div className="alert alert-error">
                <div className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              </div>
            )}
            <button 
              type="submit" 
              className="btn-primary w-full"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="loading-spinner"></div>
                  <span>Creating...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Create Campaign</span>
                </div>
              )}
            </button>
          </form>
        </div>

        {/* Campaigns List */}
        <div className="card animate-fade-in">
          <div className="card-header">
            <h2 className="card-title">Active Campaigns</h2>
            <p className="card-subtitle">Monitor and manage your existing campaigns</p>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="loading-spinner mx-auto mb-4"></div>
                <p className="loading-text">Loading campaigns...</p>
              </div>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Budget</th>
                    <th>Advertiser</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-gray-500">
                        <div className="flex flex-col items-center space-y-2">
                          <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                          <p>No campaigns found</p>
                          <p className="text-sm">Create your first campaign to get started</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    items.map(c => (
                      <tr key={c.id}>
                        <td className="font-mono text-sm text-gray-500">#{c.id}</td>
                        <td>
                          <div className="font-medium text-gray-900">{c.name}</div>
                        </td>
                        <td>
                          <div className="font-semibold text-green-600">${c.budget.toLocaleString()}</div>
                        </td>
                        <td>
                          <div className="text-sm text-gray-600">{c.advertiser_id}</div>
                        </td>
                        <td>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Active
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}



