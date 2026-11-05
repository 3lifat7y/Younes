/**
 * Authentication and authorization data contracts
 * Derived strictly from AuthController endpoints and DEC-12 (Single Shared System PIN)
 */

export interface LoginRequest {
  pin: string;
}

export interface LoginResponseDto {
  token: string;
  username: string;
  role: string;
  expiresAtUtc: string;
}

export interface DecodedToken {
  sub?: string;
  name?: string;
  role?: string;
  exp?: number;
  nbf?: number;
  iat?: number;
  iss?: string;
  aud?: string;
}
