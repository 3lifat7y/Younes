namespace PosSystem.Domain.Constants;

/// <summary>
/// Authoritative role definitions for Younes Perfumes & Cosmetics POS.
/// </summary>
public static class Roles
{
    public const string Admin = "Admin";
    public const string Cashier = "Cashier";

    public static readonly IReadOnlyCollection<string> All = new[] { Admin, Cashier };
}
