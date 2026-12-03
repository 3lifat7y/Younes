namespace PosSystem.Application.Common.Interfaces;

public record DatabaseBackupResult(byte[] Content, string FileName, string ContentType);

/// <summary>
/// Exports a complete portable snapshot of all database tables as a compressed ZIP archive.
/// </summary>
public interface IDatabaseBackupService
{
    Task<DatabaseBackupResult> CreateBackupAsync(CancellationToken cancellationToken = default);
}
