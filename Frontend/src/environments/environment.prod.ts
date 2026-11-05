/**
 * Production environment configuration for Younes Perfumes & Cosmetics POS System
 * Reference: BACKEND-MINIMAL-ENVIRONMENT-VARIABLES.md & Implementation Plans
 */
export const environment = {
  production: true,
  /**
   * Production API endpoint placeholder.
   * In containerized / reverse-proxy deployments, relative path '/api/v1' is used,
   * or fully qualified production domain (e.g. 'https://pos.younes.com/api/v1').
   */
  apiBaseUrl: '/api/v1',
  /**
   * Timezone pinned for all retail calendar and reporting intervals
   */
  timeZone: 'Africa/Cairo',
  /**
   * Inactivity Auto-Lock threshold: 10 minutes (600,000 ms) per DEC-13
   */
  inactivityTimeoutMs: 600000
};
