-- Create the grid_cells table for storing pixel grid content
CREATE TABLE IF NOT EXISTS grid_cells (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL CHECK (content_type IN ('image', 'link', 'text', 'empty')),
  content_data TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  position INTEGER NOT NULL UNIQUE
);

-- Create an index on position for faster queries
CREATE INDEX IF NOT EXISTS idx_grid_cells_position ON grid_cells(position);

-- Create an index on created_at for ordering
CREATE INDEX IF NOT EXISTS idx_grid_cells_created_at ON grid_cells(created_at);
