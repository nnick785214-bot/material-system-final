-- ==========================================
-- 素材管理系統 - Supabase 資料庫設定
-- ==========================================

-- 1. 啟用必要的擴充功能
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 2. 建立使用者角色表
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'uploader', 'viewer')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 3. 建立素材群組表
CREATE TABLE IF NOT EXISTS material_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 建立素材主表
CREATE TABLE IF NOT EXISTS materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('image', 'video')),
    file_url TEXT NOT NULL,
    thumbnail_url TEXT,
    file_size BIGINT,
    group_id UUID REFERENCES material_groups(id) ON DELETE SET NULL,
    is_used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMPTZ,
    used_by UUID REFERENCES auth.users(id),
    embedding vector(512),
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 建立素材使用歷史表
CREATE TABLE IF NOT EXISTS material_usage_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('marked_used', 'marked_unused')),
    performed_by UUID REFERENCES auth.users(id),
    performed_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

-- 6. 建立索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_materials_number ON materials(material_number);
CREATE INDEX IF NOT EXISTS idx_materials_group ON materials(group_id);
CREATE INDEX IF NOT EXISTS idx_materials_is_used ON materials(is_used);
CREATE INDEX IF NOT EXISTS idx_materials_uploaded_by ON materials(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_materials_created_at ON materials(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_material_usage_history_material_id ON material_usage_history(material_id);

-- 7. 建立向量相似度搜尋索引
CREATE INDEX IF NOT EXISTS idx_materials_embedding ON materials USING ivfflat (embedding vector_cosine_ops);

-- 8. 建立自動更新 updated_at 的函數
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 9. 建立觸發器
CREATE TRIGGER update_materials_updated_at
    BEFORE UPDATE ON materials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_material_groups_updated_at
    BEFORE UPDATE ON material_groups
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 10. 設定 Row Level Security (RLS)
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_usage_history ENABLE ROW LEVEL SECURITY;

-- 11. 建立 RLS 政策

-- user_roles 政策
CREATE POLICY "Users can view their own role"
    ON user_roles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
    ON user_roles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- materials 政策
CREATE POLICY "Anyone can view materials"
    ON materials FOR SELECT
    USING (true);

CREATE POLICY "Uploaders and admins can insert materials"
    ON materials FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid() AND role IN ('admin', 'uploader')
        )
    );

CREATE POLICY "Uploaders and admins can update materials"
    ON materials FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid() AND role IN ('admin', 'uploader')
        )
    );

CREATE POLICY "Admins can delete materials"
    ON materials FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- material_groups 政策
CREATE POLICY "Anyone can view material groups"
    ON material_groups FOR SELECT
    USING (true);

CREATE POLICY "Uploaders and admins can manage groups"
    ON material_groups FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid() AND role IN ('admin', 'uploader')
        )
    );

-- material_usage_history 政策
CREATE POLICY "Anyone can view usage history"
    ON material_usage_history FOR SELECT
    USING (true);

CREATE POLICY "System can insert usage history"
    ON material_usage_history FOR INSERT
    WITH CHECK (true);

-- 12. 建立自動生成素材編號的函數
CREATE OR REPLACE FUNCTION generate_material_number()
RETURNS TEXT AS $$
DECLARE
    new_number TEXT;
    counter INT;
BEGIN
    -- 取得今天的日期 (格式: YYYYMMDD)
    SELECT TO_CHAR(NOW(), 'YYYYMMDD') INTO new_number;
    
    -- 計算今天已有多少素材
    SELECT COUNT(*) INTO counter
    FROM materials
    WHERE material_number LIKE new_number || '%';
    
    -- 組合編號: YYYYMMDD-0001
    new_number := new_number || '-' || LPAD((counter + 1)::TEXT, 4, '0');
    
    RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- 13. 建立自動設定素材編號的觸發器
CREATE OR REPLACE FUNCTION set_material_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.material_number IS NULL OR NEW.material_number = '' THEN
        NEW.material_number := generate_material_number();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_material_number_trigger
    BEFORE INSERT ON materials
    FOR EACH ROW
    EXECUTE FUNCTION set_material_number();

-- 14. 建立記錄使用狀態變更的觸發器
CREATE OR REPLACE FUNCTION log_material_usage()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_used != OLD.is_used THEN
        INSERT INTO material_usage_history (material_id, action, performed_by, notes)
        VALUES (
            NEW.id,
            CASE WHEN NEW.is_used THEN 'marked_used' ELSE 'marked_unused' END,
            auth.uid(),
            NULL
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER log_material_usage_trigger
    AFTER UPDATE ON materials
    FOR EACH ROW
    EXECUTE FUNCTION log_material_usage();

-- ==========================================
-- 設定完成！
-- ==========================================
