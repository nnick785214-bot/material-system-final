import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { extractImageEmbedding } from '@/lib/replicate'

export async function POST(request: NextRequest) {
  try {
    const { materialId, imageUrl } = await request.json()

    if (!materialId || !imageUrl) {
      return NextResponse.json(
        { error: '缺少必要參數' },
        { status: 400 }
      )
    }

    // 使用 Replicate CLIP 提取特徵向量
    const embedding = await extractImageEmbedding(imageUrl)

    // 將特徵向量存入資料庫
    const { error } = await supabaseAdmin
      .from('materials')
      .update({ embedding })
      .eq('id', materialId)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: '特徵向量提取成功',
    })

  } catch (error: any) {
    console.error('提取特徵向量失敗:', error)
    return NextResponse.json(
      { error: error.message || '提取特徵向量失敗' },
      { status: 500 }
    )
  }
}
