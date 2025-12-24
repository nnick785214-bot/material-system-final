import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { extractImageEmbedding, cosineSimilarity } from '@/lib/replicate'
import type { Material } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { imageUrl } = await request.json()

    if (!imageUrl) {
      return NextResponse.json(
        { error: '缺少圖片 URL' },
        { status: 400 }
      )
    }

    // 1. 提取查詢圖片的特徵向量
    console.log('正在提取圖片特徵向量...')
    const queryEmbedding = await extractImageEmbedding(imageUrl)

    // 2. 從資料庫獲取所有圖片素材及其特徵向量
    console.log('正在從資料庫載入素材...')
    const { data: materials, error } = await supabaseAdmin
      .from('materials')
      .select('*')
      .eq('file_type', 'image')
      .not('embedding', 'is', null)

    if (error) throw error

    if (!materials || materials.length === 0) {
      return NextResponse.json({
        success: true,
        results: [],
        message: '資料庫中沒有可比對的圖片',
      })
    }

    // 3. 計算相似度
    console.log(`正在比對 ${materials.length} 張圖片...`)
    const similarities = materials.map((material: Material) => {
      const similarity = cosineSimilarity(queryEmbedding, material.embedding as number[])
      return {
        id: material.id,
        material_number: material.material_number,
        title: material.title,
        file_url: material.file_url,
        thumbnail_url: material.thumbnail_url,
        is_used: material.is_used,
        created_at: material.created_at,
        similarity: similarity,
      }
    })

    // 4. 排序並過濾 (只返回相似度 > 0.7 的結果)
    const sortedResults = similarities
      .filter(item => item.similarity > 0.7)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10) // 最多返回 10 個結果

    console.log(`找到 ${sortedResults.length} 個相似素材`)

    return NextResponse.json({
      success: true,
      results: sortedResults,
      total: sortedResults.length,
    })

  } catch (error: any) {
    console.error('搜尋相似素材失敗:', error)
    return NextResponse.json(
      { error: error.message || '搜尋失敗' },
      { status: 500 }
    )
  }
}
