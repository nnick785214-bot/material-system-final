'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Search, Upload, AlertTriangle, CheckCircle, X, Image as ImageIcon } from 'lucide-react'
import { formatFileSize } from '@/lib/replicate'

interface SimilarMaterial {
  id: string
  material_number: string
  title: string
  file_url: string
  thumbnail_url?: string
  is_used: boolean
  similarity: number
  created_at: string
}

export default function SearchByImage() {
  const [searchImage, setSearchImage] = useState<string | null>(null)
  const [searchFile, setSearchFile] = useState<File | null>(null)
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<SimilarMaterial[]>([])
  const [hasSearched, setHasSearched] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      setSearchFile(file)
      setSearchImage(URL.createObjectURL(file))
      setResults([])
      setHasSearched(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const clearSearch = () => {
    if (searchImage) {
      URL.revokeObjectURL(searchImage)
    }
    setSearchImage(null)
    setSearchFile(null)
    setResults([])
    setHasSearched(false)
  }

  const performSearch = async () => {
    if (!searchFile || !searchImage) {
      alert('請先上傳圖片')
      return
    }

    setSearching(true)
    setHasSearched(false)

    try {
      // 1. 上傳圖片到臨時儲存
      const formData = new FormData()
      formData.append('image', searchFile)

      const uploadResponse = await fetch('/api/upload-temp-image', {
        method: 'POST',
        body: formData,
      })

      if (!uploadResponse.ok) throw new Error('圖片上傳失敗')

      const { imageUrl } = await uploadResponse.json()

      // 2. 執行相似度搜尋
      const searchResponse = await fetch('/api/search-similar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl }),
      })

      if (!searchResponse.ok) throw new Error('搜尋失敗')

      const { results: similarResults } = await searchResponse.json()
      setResults(similarResults)
      setHasSearched(true)

    } catch (error: any) {
      console.error('搜尋失敗:', error)
      alert(error.message || '搜尋過程發生錯誤')
    } finally {
      setSearching(false)
    }
  }

  const highSimilarityResults = results.filter(r => r.similarity >= 0.85)
  const hasDuplicates = highSimilarityResults.length > 0

  return (
    <div className="space-y-6">
      {/* 上傳區域 */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">以圖搜圖 - 防重複檢查</h2>
        <p className="text-sm text-gray-600 mb-4">
          上傳圖片以檢查素材庫中是否已存在相似的素材，相似度超過 85% 將視為重複
        </p>

        {!searchImage ? (
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            {isDragActive ? (
              <p className="text-blue-600 font-medium">放開以上傳圖片...</p>
            ) : (
              <div>
                <p className="text-gray-700 font-medium mb-2">拖放圖片到這裡，或點擊選擇圖片</p>
                <p className="text-sm text-gray-500">支援 JPG, PNG, GIF 格式，最大 10MB</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* 圖片預覽 */}
            <div className="relative">
              <img
                src={searchImage}
                alt="搜尋圖片"
                className="w-full max-h-96 object-contain bg-gray-100 rounded-lg"
              />
              <button
                onClick={clearSearch}
                className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5 text-gray-600" />
              </button>
            </div>

            {/* 搜尋按鈕 */}
            <button
              onClick={performSearch}
              disabled={searching}
              className="w-full flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {searching ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                  正在分析圖片...
                </>
              ) : (
                <>
                  <Search className="h-5 w-5 mr-2" />
                  開始搜尋相似素材
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* 搜尋結果 */}
      {hasSearched && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">搜尋結果</h3>

          {results.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
              <p className="text-lg font-medium text-gray-900 mb-2">未發現重複素材！</p>
              <p className="text-sm text-gray-600">這張圖片在素材庫中沒有相似的內容，可以安全使用</p>
            </div>
          ) : (
            <div>
              {/* 警告訊息 */}
              {hasDuplicates && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
                  <AlertTriangle className="h-6 w-6 text-red-600 mr-3 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-900 mb-1">⚠️ 發現高度相似的素材！</p>
                    <p className="text-sm text-red-700">
                      找到 {highSimilarityResults.length} 個相似度超過 85% 的素材，建議避免重複使用
                    </p>
                  </div>
                </div>
              )}

              {/* 結果列表 */}
              <div className="space-y-4">
                <p className="text-sm text-gray-600">找到 {results.length} 個相似素材 (依相似度排序)</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.map((result) => (
                    <div
                      key={result.id}
                      className={`
                        border rounded-lg p-4 
                        ${result.similarity >= 0.85 
                          ? 'border-red-300 bg-red-50' 
                          : 'border-gray-200 bg-white'
                        }
                      `}
                    >
                      <div className="flex space-x-4">
                        {/* 縮圖 */}
                        <div className="flex-shrink-0 w-24 h-24 bg-gray-100 rounded overflow-hidden">
                          <img
                            src={result.thumbnail_url || result.file_url}
                            alt={result.title}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* 資訊 */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-medium text-gray-900 truncate">{result.title}</h4>
                            <span
                              className={`
                                ml-2 px-2 py-1 text-xs font-bold rounded
                                ${result.similarity >= 0.95 
                                  ? 'bg-red-600 text-white' 
                                  : result.similarity >= 0.85 
                                  ? 'bg-orange-500 text-white' 
                                  : 'bg-blue-500 text-white'
                                }
                              `}
                            >
                              {(result.similarity * 100).toFixed(1)}%
                            </span>
                          </div>

                          <div className="space-y-1 text-sm text-gray-600">
                            <p className="font-mono text-xs">{result.material_number}</p>
                            <p className="flex items-center">
                              狀態: {result.is_used ? (
                                <span className="ml-1 text-red-600 font-medium">已使用</span>
                              ) : (
                                <span className="ml-1 text-green-600 font-medium">未使用</span>
                              )}
                            </p>
                          </div>

                          <a
                            href={result.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-block text-xs text-blue-600 hover:underline"
                          >
                            查看原圖 →
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
