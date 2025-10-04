import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from 'recharts'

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

export default function Analytics() {
  const client = useClient()
  const [events, setEvents] = useState([])
  const [alerts, setAlerts] = useState([])

  // Demo: generate synthetic CTR/CVR from predictions or random data
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const impressions = Math.floor(100 + Math.random()*900)
        const clicks = Math.floor(impressions * (0.01 + Math.random()*0.2))
        const conversions = Math.floor(clicks * (0.01 + Math.random()*0.3))
        const { data } = await client.post('/api/fraud/predict', { campaign_id: 1, impressions, clicks, conversions })
        const ctr = impressions ? clicks / impressions : 0
        const cvr = clicks ? conversions / clicks : 0
        const point = { t: new Date().toLocaleTimeString(), ctr, cvr, prob: data.fraud_probability }
        setEvents(prev => [...prev.slice(-29), point])
        if (data.fraud_probability > 0.7) {
          setAlerts(prev => [{ ts: new Date().toLocaleTimeString(), prob: data.fraud_probability }, ...prev].slice(0, 20))
        }
      } catch {}
    }, 2000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-1">Monitor campaign performance and fraud detection metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            Real-time monitoring
          </div>
          <div className="flex items-center space-x-2 text-sm text-green-600">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span>Live</span>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat-card animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-label">Total Events</p>
              <p className="stat-value">{events.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-label">Active Alerts</p>
              <p className="stat-value">{alerts.length}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-label">Avg CTR</p>
              <p className="stat-value">
                {events.length > 0 ? `${(events.reduce((sum, e) => sum + e.ctr, 0) / events.length * 100).toFixed(1)}%` : '0%'}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-label">Avg CVR</p>
              <p className="stat-value">
                {events.length > 0 ? `${(events.reduce((sum, e) => sum + e.cvr, 0) / events.length * 100).toFixed(1)}%` : '0%'}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* CTR & CVR Chart */}
        <div className="lg:col-span-2 chart-container animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="chart-title">Performance Metrics</h2>
              <p className="text-sm text-gray-600">Click-through rate and conversion rate over time</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-600">CTR</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">CVR</span>
              </div>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={events}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="t" hide />
                <YAxis domain={[0, 1]} tickFormatter={(v)=>`${Math.round(v*100)}%`} />
                <Tooltip 
                  formatter={(v)=>typeof v==='number'?`${(v*100).toFixed(1)}%`:v}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Line type="monotone" dataKey="ctr" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="cvr" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fraud Alerts */}
        <div className="chart-container animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="chart-title">Fraud Alerts</h2>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
              <span className="text-xs text-gray-500">Live</span>
            </div>
          </div>
          <div className="max-h-80 overflow-auto">
            {alerts.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-sm text-gray-500">No fraud alerts detected</p>
                <p className="text-xs text-gray-400 mt-1">System is monitoring for suspicious activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((a, i) => (
                  <div key={i} className="bg-red-50 border border-red-200 rounded-lg p-4 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm font-medium text-red-800">High Risk</span>
                      </div>
                      <span className="text-xs text-red-600 font-mono">
                        {(a.prob*100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-red-600">
                      {a.ts}
                    </div>
                    <div className="mt-2 w-full bg-red-200 rounded-full h-2">
                      <div 
                        className="bg-red-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${a.prob * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fraud Probability Chart */}
      <div className="chart-container animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="chart-title">Fraud Probability Trend</h2>
            <p className="text-sm text-gray-600">Real-time fraud detection probability over time</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600">
              Risk Level: 
              <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                alerts.length > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}>
                {alerts.length > 0 ? 'High' : 'Low'}
              </span>
            </div>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={events}>
              <defs>
                <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="t" hide />
              <YAxis domain={[0, 1]} />
              <Tooltip 
                formatter={(value) => [`${(value * 100).toFixed(1)}%`, 'Fraud Probability']}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="prob" 
                stroke="#ef4444" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorProb)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}



