// API client for connecting to the backend

const API_BASE_URL = 'http://127.0.0.1:8080/api';

// Helper function to handle API responses
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'An error occurred');
  }
  return response.json();
}

// Authentication API
export const authApi = {
  // Register a new user
  register: async (email: string, password: string, username?: string) => {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, username }),
    });
    return handleResponse<{ token: string }>(response);
  },

  // Login a user
  login: async (email: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<{ token: string }>(response);
  },

  // Get the current user's profile
  getProfile: async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/user`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return handleResponse<any>(response);
  },
};

// Cube API
export const cubeApi = {
  // Get all cubes for the current user
  getCubes: async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/cubes`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return handleResponse<any[]>(response);
  },

  // Create a new cube
  createCube: async (position: number, contentType: string, contentData: string, caption?: string) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/cubes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ 
        position, 
        content_type: contentType, 
        content_data: contentData, 
        caption: caption || '' 
      }),
    });
    return handleResponse<any>(response);
  },

  // Upload an image for a cube
  uploadCubeImage: async (file: File) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_BASE_URL}/cubes/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    return handleResponse<{ file_path: string }>(response);
  },

  // Delete a cube
  deleteCube: async (id: number) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/cubes/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'An error occurred');
    }
    
    return true;
  },

  // Update an existing cube (matches backend PUT /api/cubes)
  updateCube: async (position: number, contentType: string, contentData: string, caption?: string) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/cubes`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ 
        position, 
        content_type: contentType, 
        content_data: contentData, 
        caption: caption || '' 
      }),
    });
    return handleResponse<any>(response);
  },
};

// Payment API
export const paymentApi = {
  // Create a payment order
  createOrder: async (amount: number) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/payment/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ amount }),
    });
    return handleResponse<{ order_id: string; amount: number; currency: string }>(response);
  },

  // Verify a payment
  verifyPayment: async (orderId: string, paymentId: string, signature: string) => {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE_URL}/payment/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ order_id: orderId, payment_id: paymentId, signature }),
    });
    return handleResponse<{ message: string }>(response);
  },
};