export interface APIUser {
  ID: number;
  Email: string;
  PasswordHash: string;
  Username: string;
  IsPaid: boolean;
  IsCreator: boolean;
  Description: string;
  CubeCountLimit: number;
  MaxImageUploads: number;
  ImageUploads: number;
  ProfilePicture: string;
  CreatedAt: string;
  UpdatedAt: string;
}

export interface User {
  id: number
  email: string
  isPaid: boolean
  cubeCountLimit: number
  username?: string
  isCreator?: boolean
  description?: string
  profilePicture?: string
  imageUploads?: number
  maxImageUploads?: number
}

export interface UserPlanDetails {
  plan: string;
  cube_count_limit: number;
  image_uploads: number;
  max_image_uploads: number;
  username: string;
  email: string;
}

export const transformAPIUserToUser = (apiUser: APIUser): User => {
  return {
    id: apiUser.ID,
    username: apiUser.Username,
    email: apiUser.Email,
    isPaid: apiUser.IsPaid,
    isCreator: apiUser.IsCreator,
    description: apiUser.Description || "No description available",
    cubeCountLimit: apiUser.CubeCountLimit,
    maxImageUploads: apiUser.MaxImageUploads,
    imageUploads: apiUser.ImageUploads,
    profilePicture: apiUser.ProfilePicture || "/placeholder.svg?height=100&width=100",
  };
};
