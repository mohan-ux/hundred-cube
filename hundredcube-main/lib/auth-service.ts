// Authentication service using local storage for token management
import { authApi } from './api';

export interface User {
  id: number;
  email: string;
  isPaid: boolean;
  cubeCountLimit: number;
  maxImageUploads: number;
  imageUploads: number;
  username?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  error: string | null;
}

// Initialize auth state from local storage
export function getInitialAuthState(): AuthState {
  if (typeof window === 'undefined') {
    return {
      isAuthenticated: false,
      user: null,
      loading: true,
      error: null,
    };
  }

  const token = localStorage.getItem('auth_token');
  return {
    isAuthenticated: !!token,
    user: null,
    loading: !!token, // If we have a token, we'll need to load the user
    error: null,
  };
}

// Register a new user
export async function register(email: string, password: string, username?: string): Promise<User> {
  try {
    console.log("Registering user with email:", email, "username:", username);
    const { token } = await authApi.register(email, password, username);
    localStorage.setItem('auth_token', token);
    return await loadUser();
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Registration failed');
  }
}

// Login a user
export async function login(email: string, password: string): Promise<User> {
  try {
    const { token } = await authApi.login(email, password);
    localStorage.setItem('auth_token', token);
    return await loadUser();
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Login failed');
  }
}

// Logout the current user
export function logout(): void {
  localStorage.removeItem('auth_token');
}

// Load the current user's profile
export async function loadUser(): Promise<User> {
  try {
    const userData = await authApi.getProfile();
    return {
      id: userData.id,
      email: userData.email,
      isPaid: userData.isPaid,
      cubeCountLimit: userData.cubeCountLimit,
      maxImageUploads: userData.maxImageUploads || 0,
      imageUploads: userData.imageUploads || 0,
      username: userData.username,
    };
  } catch (error) {
    localStorage.removeItem('auth_token'); // Clear invalid token
    throw new Error(error instanceof Error ? error.message : 'Failed to load user');
  }
}

// Check if the user is authenticated
export function isAuthenticated(): boolean {
  return !!localStorage.getItem('auth_token');
}

// Get the authentication token
export function getAuthToken(): string | null {
  return localStorage.getItem('auth_token');
}