export interface AuthRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  userId: number;
  email: string;
  token?: string;
}
