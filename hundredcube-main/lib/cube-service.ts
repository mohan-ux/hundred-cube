// Cube service for managing user cubes
import { cubeApi } from './api';

export interface Cube {
  id: number;
  userId: number;
  position: number;
  contentType: string;
  contentData: string;
  caption: string;
  createdAt: string;
  updatedAt: string;
}

export interface CubeStats {
  totalCubes: number;
  usedCubes: number;
}

// Get all cubes for the current user
export async function getUserCubes(): Promise<Cube[]> {
  try {
    const cubes = await cubeApi.getCubes();
    return cubes.map(cube => ({
      id: cube.id,
      userId: cube.user_id,
      position: cube.position,
      contentType: cube.content_type,
      contentData: cube.content_data,
      caption: cube.caption,
      createdAt: cube.created_at,
      updatedAt: cube.updated_at,
    }));
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to fetch cubes');
  }
}

// Create a new cube
export async function createCube(position: number, contentType: string, contentData: string, caption?: string): Promise<Cube> {
  try {
    const cube = await cubeApi.createCube(position, contentType, contentData, caption);
    return {
      id: cube.id,
      userId: cube.user_id,
      position: cube.position,
      contentType: cube.content_type,
      contentData: cube.content_data,
      caption: cube.caption,
      createdAt: cube.created_at,
      updatedAt: cube.updated_at,
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to create cube');
  }
}

// Update an existing cube by position
export async function updateCube(position: number, contentType: string, contentData: string, caption?: string): Promise<Cube> {
  try {
    const cube = await cubeApi.updateCube(position, contentType, contentData, caption)
    return {
      id: cube.id,
      userId: cube.user_id,
      position: cube.position,
      contentType: cube.content_type,
      contentData: cube.content_data,
      caption: cube.caption,
      createdAt: cube.created_at,
      updatedAt: cube.updated_at,
    }
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to update cube')
  }
}

// Upload an image for a cube
export async function uploadCubeImage(file: File): Promise<string> {
  try {
    const result = await cubeApi.uploadCubeImage(file);
    return result.file_path;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to upload image');
  }
}

// Delete a cube
export async function deleteCube(id: number): Promise<boolean> {
  try {
    return await cubeApi.deleteCube(id);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to delete cube');
  }
}

// Get cube statistics for the current user
export async function getCubeStats(): Promise<CubeStats> {
  try {
    const user = await import('./auth-service').then(m => m.loadUser());
    const cubes = await getUserCubes();
    
    return {
      totalCubes: user.cubeCountLimit,
      usedCubes: cubes.length,
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to get cube stats');
  }
}