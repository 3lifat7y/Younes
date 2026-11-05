namespace PosSystem.Application.Common.Interfaces;

/// <summary>
/// Service responsible for secure deterministic blind index hashing for Cashier PINs
/// using HMAC-SHA256 with a protected server-side pepper key.
/// </summary>
public interface IPinSecurityService
{
    /// <summary>
    /// Computes a deterministic HMAC-SHA256 blind lookup hash for the given PIN using the server-side pepper.
    /// This enables O(1) indexed lookups and transactional unique constraint enforcement at the database level
    /// without ever exposing plaintext PINs or relying on insecure unsalted hashes.
    /// </summary>
    string ComputePinLookupHash(string pin);
}
