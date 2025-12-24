-- ==========================================
-- 素材管理系統 - Storage Buckets 設定
-- ==========================================

-- 1. 建立 materials bucket (存放原始素材)
INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', true)
ON CONFLICT (id) DO NOTHING;

-- 2. 建立 thumbnails bucket (存放縮圖)
INSERT INTO storage.buckets (id, name, public)
VALUES ('thumbnails', 'thumbnails', true)
ON CONFLICT (id) DO NOTHING;

-- 3. 設定 materials bucket 的 RLS 政策

-- 允許所有人讀取
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'materials');

-- 允許上傳者和管理員上傳
CREATE POLICY "Uploaders can upload"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'materials' AND
    EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid() AND role IN ('admin', 'uploader')
    )
);

-- 允許上傳者和管理員更新
CREATE POLICY "Uploaders can update"
ON storage.objects FOR UPDATE
USING (
    bucket_id = 'materials' AND
    EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid() AND role IN ('admin', 'uploader')
    )
);

-- 允許管理員刪除
CREATE POLICY "Admins can delete"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'materials' AND
    EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid() AND role = 'admin'
    )
);

-- 4. 設定 thumbnails bucket 的 RLS 政策

-- 允許所有人讀取縮圖
CREATE POLICY "Public Access for Thumbnails"
ON storage.objects FOR SELECT
USING (bucket_id = 'thumbnails');

-- 允許系統自動上傳縮圖
CREATE POLICY "System can upload thumbnails"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'thumbnails');

-- ==========================================
-- Storage 設定完成！
-- ==========================================
