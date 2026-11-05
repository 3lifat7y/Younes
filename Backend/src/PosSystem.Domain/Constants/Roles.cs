namespace PosSystem.Domain.Constants;

/// <summary>
/// Authoritative role definitions for Younes Perfumes & Cosmetics POS.
/// The system has exactly one single role: Admin.
/// </summary>
public static class Roles
{
    public const string Admin = "Admin";

    public static readonly IReadOnlyCollection<string> All = new[] { Admin };
}
