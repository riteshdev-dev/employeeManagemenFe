export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  roleId?: number;
  isSuperAdmin?: boolean;
  is_active?: number;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}
