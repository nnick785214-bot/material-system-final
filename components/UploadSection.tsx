'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { supabase } from '@/lib/supabase'
import { Upload, X, CheckCircle, AlertCircle, Image as ImageIcon, Video } from 'lucide-react'

interface UploadFile {
  file: File
  preview: string
  status: 'pending' | 'uploading' | 'success' | 'error'
  error?: string
  materialNumber?: string
}

export default function UploadSection() {
  const [files, setFiles] = useState<UploadFile[]>([])
  const [title, setTitle] = useState('')
  const [groupId, setGroupId] = useState('')
  const [uploading, setUploading] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      status: 'pending' as const,
    }))
    setFiles(prev => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.webm']
    },
    maxSize: 100 * 1024 * 1024, // 100MB
  })

  const removeFile = (index: number) => {
    setFiles(prev => {
      const newFiles = [...prev]
      URL.revokeObjectURL(newFiles[index].preview)
      newFiles.splice(index, 1)
      return newFiles
    })
  }

  const uploadFiles = async () => {
    if (files.length === 0) {
      alert('請先選擇檔案')
      return
    }

    if (!title.trim()) {
      alert('請輸入素材標題')
      return
    }

    setUploading(true)

    for (let i = 0; i < files.length; i++) {
      const uploadFile = files[i]
      
      // 更新狀態為上傳中
      setFiles(prev => {
        const newFiles = [...prev]
        newFiles[i].status = 'uploading'
        return newFiles
      })

      try {
        // 1. 上傳檔案到 Storage
        const fileExt = uploadFile.file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `${fileName}`

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('materials')
          .upload(filePath, uploadFile.file)

        if (uploadError) throw uploadError

        // 2. 獲取公開 URL
        const { data: urlData } = supabase.storage
          .from('materials')
          .getPublicUrl(filePath)

        // 3. 判斷檔案類型
        const fileType = uploadFile.file.type.startsWith('image/') ? 'image' : 'video'

        // 4. 新增到資料庫
        const { data: session } = await supabase.auth.getSession()
        
        const { data: materialData, error: dbError } = await supabase
          .from('materials')
          .insert({
            title: title,
            file_type: fileType,
            file_url: urlData.publicUrl,
            file_size: uploadFile.file.size,
            group_id: groupId || null,
            uploaded_by: session.session?.user.id,
          })
          .select()
          .single()

        if (dbError) throw dbError

        // 5. 若是圖片，提取特徵向量 (背景處理)
        if (fileType === 'image') {
          // 呼叫 API 提取特徵向量
          fetch('/api/extract-embedding', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              materialId: materialData.id,
              imageUrl: urlData.publicUrl,
            }),
          }).catch(console.error) // 背景處理，不阻塞上傳流程
        }

        // 更新狀態為成功
        setFiles(prev => {
          const newFiles = [...prev]
          newFiles[i].status = 'success'
          newFiles[i].materialNumber = materialData.material_number
          return newFiles
        })

      } catch (error: any) {
        console.error('上傳失敗:', error)
        setFiles(prev => {
          const newFiles = [...prev]
          newFiles[i].status = 'error'
          newFiles[i].error = error.message || '上傳失敗'
          return newFiles
        })
      }
    }

    setUploading(false)
  }

  const allSuccess = files.every(f => f.status === 'success')
  const hasFiles = files.length > 0

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">上傳素材</h2>

        {/* 標題輸入 */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            素材標題 *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="請輸入素材標題"
          />
        </div>

        {/* 拖放上傳區 */}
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
            <p className="text-blue-600 font-medium">放開以上傳檔案...</p>
          ) : (
            <div>
              <p className="text-gray-700 font-medium mb-2">拖放檔案到這裡，或點擊選擇檔案</p>
              <p className="text-sm text-gray-500">支援圖片 (JPG, PNG, GIF) 和影片 (MP4, MOV) 格式，最大 100MB</p>
            </div>
          )}
        </div>

        {/* 檔案列表 */}
        {hasFiles && (
          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-medium text-gray-700">已選擇的檔案 ({files.length})</h3>
            {files.map((uploadFile, index) => (
              <div key={index} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                {/* 預覽 */}
                <div className="flex-shrink-0 w-16 h-16 bg-gray-200 rounded overflow-hidden">
                  {uploadFile.file.type.startsWith('image/') ? (
                    <img src={uploadFile.preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* 檔案資訊 */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{uploadFile.file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  {uploadFile.status === 'success' && uploadFile.materialNumber && (
                    <p className="text-xs text-green-600 font-medium mt-1">
                      編號: {uploadFile.materialNumber}
                    </p>
                  )}
                  {uploadFile.status === 'error' && (
                    <p className="text-xs text-red-600 mt-1">{uploadFile.error}</p>
                  )}
                </div>

                {/* 狀態圖示 */}
                <div className="flex-shrink-0">
                  {uploadFile.status === 'pending' && (
                    <button
                      onClick={() => removeFile(index)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                  {uploadFile.status === 'uploading' && (
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500"></div>
                  )}
                  {uploadFile.status === 'success' && (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  )}
                  {uploadFile.status === 'error' && (
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 上傳按鈕 */}
        {hasFiles && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => {
                files.forEach(f => URL.revokeObjectURL(f.preview))
                setFiles([])
                setTitle('')
              }}
              disabled={uploading}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 disabled:opacity-50"
            >
              清除全部
            </button>
            <button
              onClick={uploadFiles}
              disabled={uploading || allSuccess}
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? '上傳中...' : allSuccess ? '上傳完成' : '開始上傳'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
