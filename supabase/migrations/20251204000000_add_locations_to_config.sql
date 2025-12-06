ALTER TABLE attendance_config 
ADD COLUMN IF NOT EXISTS locations JSONB DEFAULT '[]'::jsonb;

NOTIFY pgrst, 'reload schema';