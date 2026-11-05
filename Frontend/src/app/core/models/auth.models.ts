/**
 * Authentication and authorization data contracts
 * Derived strictly from AuthController endpoints and DEC-12 (Shared System PIN)
 * Reference: Implementation-Plans/Frontend/17-API-INTEGRATION/FRONTEND-BACKEND-API-MAPPING.md
 */

export interface UnifiedLoginRequest {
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
