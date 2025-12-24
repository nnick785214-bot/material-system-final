'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Material } from '@/lib/supabase'
import { Search, Filter, CheckCircle, Circle, Calendar, User, Hash, Play } from 'lucide-react'
import { formatFileSize } from '@/lib/replicate'
import { format } from 'date-fns'

interface MaterialLibraryProps {
  userRole: string
}

export default function MaterialLibrary({ userRole }: MaterialLibraryProps) {
  const [materials, setMaterials] = useState<Material[]>([])
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterUsed, setFilterUsed] = useState<'all' | 'used' | 'unused'>('all')
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all')

  useEffect(() => {
    loadMaterials()
  }, [])

  useEffect(() => {
    filterMaterials()
  }, [materials, searchTerm, filterUsed, filterType])

  async function loadMaterials() {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setMaterials(data || [])
    } catch (error) {
      console.error('載入素材失敗:', error)
    } finally {
      setLoading(false)
    }
  }

  function filterMaterials() {
    let filtered = [...materials]

    // 搜尋過濾
    if (searchTerm) {
      filtered = filtered.filter(m =>
        m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.material_number.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // 使用狀態過濾
    if (filterUsed !== 'all') {
      filtered = filtered.filter(m => 
        filterUsed === 'used' ? m.is_used : !m.is_used
      )
    }

    // 檔案類型過濾
    if (filterType !== 'all') {
      filtered = filtered.filter(m => m.file_type === filterType)
    }

    setFilteredMaterials(filtered)
  }

  async function toggleUsedStatus(material: Material) {
    try {
      const { error } = await supabase
        .from('materials')
        .update({
          is_used: !material.is_used,
          used_at: !material.is_used ? new Date().toISOString() : null,
        })
        .eq('id', material.id)

      if (error) throw error

      // 更新本地狀態
      setMaterials(prev =>
        prev.map(m =>
          m.id === material.id
            ? { ...m, is_used: !m.is_used, used_at: !m.is_used ? new Date().toISOString() : null }
            : m
        )
      )
    } catch (error) {
      console.error('更新狀態失敗:', error)
      alert('更新失敗')
    }
  }

  const canEdit = ['admin', 'uploader'].includes(userRole)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 搜尋與篩選 */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 搜尋框 */}
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜尋編號或標題..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* 使用狀態篩選 */}
          <div>
            <select
              value={filterUsed}
              onChange={(e) => setFilterUsed(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">全部狀態</option>
              <option value="unused">未使用</option>
              <option value="used">已使用</option>
            </select>
          </div>

          {/* 檔案類型篩選 */}
          <div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">全部類型</option>
              <option value="image">圖片</option>
              <option value="video">影片</option>
            </select>
          </div>
        </div>

        {/* 統計資訊 */}
        <div className="mt-4 flex items-center space-x-6 text-sm text-gray-600">
          <span>總數: {materials.length}</span>
          <span>未使用: {materials.filter(m => !m.is_used).length}</span>
          <span>已使用: {materials.filter(m => m.is_used).length}</span>
          <span className="text-blue-600">顯示: {filteredMaterials.length}</span>
        </div>
      </div>

      {/* 素材網格 */}
      {filteredMaterials.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-500">沒有找到符合的素材</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map((material) => (
            <div
              key={material.id}
              className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* 素材預覽 */}
              <div className="relative aspect-video bg-gray-100">
                {material.file_type === 'image' ? (
                  <img
                    src={material.thumbnail_url || material.file_url}
                    alt={material.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Play className="h-16 w-16 text-gray-400" />
                  </div>
                )}

                {/* 使用狀態標籤 */}
                <div className="absolute top-2 right-2">
                  {material.is_used ? (
                    <span className="inline-flex items-center px-2 py-1 bg-red-500 text-white text-xs font-medium rounded">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      已使用
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 bg-green-500 text-white text-xs font-medium rounded">
                      <Circle className="h-3 w-3 mr-1" />
                      未使用
                    </span>
                  )}
                </div>
              </div>

              {/* 素材資訊 */}
              <div className="p-4">
                <h3 className="font-medium text-gray-900 mb-2 truncate">{material.title}</h3>

                <div className="space-y-1 text-sm text-gray-600">
                  <div className="flex items-center">
                    <Hash className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="font-mono">{material.material_number}</span>
                  </div>

                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                    <span>{format(new Date(material.created_at), 'yyyy-MM-dd HH:mm')}</span>
                  </div>

                  {material.file_size && (
                    <div className="flex items-center">
                      <span className="text-gray-400 mr-2">大小:</span>
                      <span>{formatFileSize(material.file_size)}</span>
                    </div>
                  )}
                </div>

                {/* 操作按鈕 */}
                {canEdit && (
                  <div className="mt-4 flex space-x-2">
                    <button
                      onClick={() => toggleUsedStatus(material)}
                      className={`
                        flex-1 px-3 py-2 text-sm font-medium rounded-lg
                        ${material.is_used
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }
                      `}
                    >
                      {material.is_used ? '標記為未使用' : '標記為已使用'}
                    </button>

                    <a
                      href={material.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50"
                    >
                      查看
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
