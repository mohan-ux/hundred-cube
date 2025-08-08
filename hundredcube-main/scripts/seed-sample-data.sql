-- Insert some sample data for demonstration
INSERT INTO grid_cells (id, content_type, content_data, caption, position) VALUES
('cell-5', 'text', 'Welcome to the pixel grid! Click any cell to add content.', 'Welcome message', 5),
('cell-12', 'link', 'https://github.com', 'Check out GitHub', 12),
('cell-23', 'text', 'This is a collaborative canvas where anyone can add content.', 'About this grid', 23),
('cell-34', 'link', 'https://vercel.com', 'Deploy with Vercel', 34),
('cell-45', 'text', 'Add images, links, or text to any cell. Hover to see captions!', 'Instructions', 45)
ON CONFLICT (position) DO NOTHING;
