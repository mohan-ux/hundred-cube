-- Insert the creator user (vimalsreal@gmail.com with Godly plan)
INSERT INTO users (
  username, 
  email, 
  password_hash, 
  plan, 
  image_uploads, 
  max_image_uploads, 
  cube_count, 
  profile_picture, 
  description, 
  is_creator
) VALUES (
  'vimal',
  'vimalsreal@gmail.com',
  '$2b$10$example.hash.for.password123', -- This should be properly hashed in production
  'paid',
  0,
  1000000,
  1000000,
  '/placeholder.svg?height=100&width=100',
  'Creator of HundredCube',
  true
) ON CONFLICT (email) DO UPDATE SET
  plan = 'paid',
  max_image_uploads = 1000000,
  cube_count = 1000000,
  is_creator = true,
  description = 'Creator of HundredCube';

-- Insert some sample paid users
INSERT INTO users (username, email, password_hash, plan, image_uploads, max_image_uploads, cube_count, profile_picture, description) VALUES
('sarah_designs', 'sarah@example.com', '$2b$10$example.hash', 'paid', 0, 1000000, 1000000, '/placeholder.svg?height=100&width=100', 'Digital Artist & Designer'),
('tech_guru', 'guru@example.com', '$2b$10$example.hash', 'paid', 0, 1000000, 1000000, '/placeholder.svg?height=100&width=100', 'Software Developer'),
('creative_mind', 'creative@example.com', '$2b$10$example.hash', 'paid', 0, 1000000, 1000000, '/placeholder.svg?height=100&width=100', 'Content Creator'),
('pixel_artist', 'pixel@example.com', '$2b$10$example.hash', 'paid', 0, 1000000, 1000000, '/placeholder.svg?height=100&width=100', 'Pixel Art Specialist')
ON CONFLICT (username) DO NOTHING;

-- Initialize empty cubes for vimal (first 1000 cubes)
DO $$
DECLARE
    vimal_user_id UUID;
    i INTEGER;
BEGIN
    SELECT id INTO vimal_user_id FROM users WHERE email = 'vimalsreal@gmail.com';
    
    IF vimal_user_id IS NOT NULL THEN
        FOR i IN 0..999 LOOP
            INSERT INTO cubes (user_id, position, content_type, content_data, caption)
            VALUES (vimal_user_id, i, 'empty', '', '')
            ON CONFLICT (user_id, position) DO NOTHING;
        END LOOP;
    END IF;
END $$;
