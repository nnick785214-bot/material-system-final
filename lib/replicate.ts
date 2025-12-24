import Replicate from 'replicate'

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN!,
})

/**
 * 使用 CLIP 模型提取圖像特徵向量
 * @param imageUrl 圖片 URL
 * @returns 512 維的特徵向量
 */
export async function extractImageEmbedding(imageUrl: string): Promise<number[]> {
  try {
    const output = await replicate.run(
      "andreasjansson/clip-features:75b33f253f7714a281ad3e9b28f63e3232d583716ef6718f2e46641077ea040a",
      {
        input: {
          inputs: imageUrl
        }
      }
    ) as any

    // CLIP 返回的是一個嵌入向量
    if (Array.isArray(output) && output.length > 0) {
      return output[0]
    }
    
    throw new Error('無法從 CLIP 模型獲取嵌入向量')
  } catch (error) {
    console.error('提取圖像嵌入向量失敗:', error)
    throw error
  }
}

/**
 * 計算兩個向量之間的餘弦相似度
 * @param vecA 向量 A
 * @param vecB 向量 B
 * @returns 相似度分數 (0-1)
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('向量維度不匹配')
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i]
    normA += vecA[i] * vecA[i]
    normB += vecB[i] * vecB[i]
  }

  normA = Math.sqrt(normA)
  normB = Math.sqrt(normB)

  if (normA === 0 || normB === 0) {
    return 0
  }

  return dotProduct / (normA * normB)
}

/**
 * 在資料庫中搜尋相似圖片
 * @param embedding 查詢圖片的嵌入向量
 * @param threshold 相似度閾值 (預設 0.85)
 * @param limit 返回結果數量限制
 */
export interface SimilarMaterial {
  id: string
  material_number: string
  title: string
  file_url: string
  thumbnail_url?: string
  is_used: boolean
  similarity: number
}

/**
 * 格式化檔案大小顯示
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes) return '未知'
  
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  
  return `${size.toFixed(2)} ${units[unitIndex]}`
}
