import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get('image') as File

    if (!image) {
      return NextResponse.json(
        { error: '沒有上傳圖片' },
        { status: 400 }
      )
    }

    // 生成臨時檔名
    const fileExt = image.name.split('.').pop()
    const fileName = `temp-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`

    // 上傳到 materials bucket (臨時檔案)
    const { data, error } = await supabaseAdmin.storage
      .from('materials')
      .upload(`temp/${fileName}`, image, {
        contentType: image.type,
        upsert: false,
      })

    if (error) throw error

    // 獲取公開 URL
    const { data: urlData } = supabaseAdmin.storage
      .from('materials')
      .getPublicUrl(`temp/${fileName}`)

    return NextResponse.json({
      success: true,
      imageUrl: urlData.publicUrl,
      fileName,
    })

  } catch (error: any) {
    console.error('上傳臨時圖片失敗:', error)
    return NextResponse.json(
      { error: error.message || '上傳失敗' },
      { status: 500 }
    )
  }
}
