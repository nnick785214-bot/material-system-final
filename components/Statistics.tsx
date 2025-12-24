'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { BarChart3, TrendingUp, Image, Video, CheckCircle, Clock } from 'lucide-react'

interface Stats {
  totalMaterials: number
  totalImages: number
  totalVideos: number
  usedMaterials: number
  unusedMaterials: number
  todayUploads: number
  weekUploads: number
  monthUploads: number
}

export default function Statistics() {
  const [stats, setStats] = useState<Stats>({
    totalMaterials: 0,
    totalImages: 0,
    totalVideos: 0,
    usedMaterials: 0,
    unusedMaterials: 0,
    todayUploads: 0,
    weekUploads: 0,
    monthUploads: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStatistics()
  }, [])

  async function loadStatistics() {
    setLoading(true)
    try {
      // 獲取所有素材
      const { data: allMaterials, error } = await supabase
        .from('materials')
        .select('file_type, is_used, created_at')

      if (error) throw error

      if (!allMaterials) {
        setLoading(false)
        return
      }

      // 計算統計數據
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

      const newStats: Stats = {
        totalMaterials: allMaterials.length,
        totalImages: allMaterials.filter(m => m.file_type === 'image').length,
        totalVideos: allMaterials.filter(m => m.file_type === 'video').length,
        usedMaterials: allMaterials.filter(m => m.is_used).length,
        unusedMaterials: allMaterials.filter(m => !m.is_used).length,
        todayUploads: allMaterials.filter(m => new Date(m.created_at) >= todayStart).length,
        weekUploads: allMaterials.filter(m => new Date(m.created_at) >= weekStart).length,
        monthUploads: allMaterials.filter(m => new Date(m.created_at) >= monthStart).length,
      }

      setStats(newStats)
    } catch (error) {
      console.error('載入統計失敗:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const usageRate = stats.totalMaterials > 0 
    ? ((stats.usedMaterials / stats.totalMaterials) * 100).toFixed(1)
    : '0'

  const statCards = [
    {
      title: '總素材數',
      value: stats.totalMaterials,
      icon: BarChart3,
      color: 'blue',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
    },
    {
      title: '圖片素材',
      value: stats.totalImages,
      icon: Image,
      color: 'purple',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
    },
    {
      title: '影片素材',
      value: stats.totalVideos,
      icon: Video,
      color: 'pink',
      bgColor: 'bg-pink-50',
      textColor: 'text-pink-600',
    },
    {
      title: '已使用',
      value: stats.usedMaterials,
      icon: CheckCircle,
      color: 'red',
      bgColor: 'bg-red-50',
      textColor: 'text-red-600',
    },
    {
      title: '未使用',
      value: stats.unusedMaterials,
      icon: Clock,
      color: 'green',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
    },
    {
      title: '使用率',
      value: `${usageRate}%`,
      icon: TrendingUp,
      color: 'orange',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">系統統計</h2>

        {/* 統計卡片網格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <div
                key={card.title}
                className={`${card.bgColor} rounded-lg p-6 border border-${card.color}-100`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-600">{card.title}</h3>
                  <Icon className={`h-8 w-8 ${card.textColor}`} />
                </div>
                <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>
              </div>
            )
          })}
        </div>

        {/* 上傳趨勢 */}
        <div className="border-t pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">上傳趨勢</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">今日上傳</p>
              <p className="text-2xl font-bold text-gray-900">{stats.todayUploads}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">本週上傳</p>
              <p className="text-2xl font-bold text-gray-900">{stats.weekUploads}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">本月上傳</p>
              <p className="text-2xl font-bold text-gray-900">{stats.monthUploads}</p>
            </div>
          </div>
        </div>

        {/* 使用狀況分析 */}
        <div className="border-t pt-6 mt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">使用狀況</h3>
          <div className="bg-gray-50 rounded-lg p-6">
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">已使用素材</span>
                <span className="font-medium text-gray-900">{stats.usedMaterials} / {stats.totalMaterials}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${usageRate}%` }}
                ></div>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-4">
              {stats.unusedMaterials > 0 
                ? `還有 ${stats.unusedMaterials} 個素材尚未使用，可供團隊取用`
                : '所有素材都已被使用'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
