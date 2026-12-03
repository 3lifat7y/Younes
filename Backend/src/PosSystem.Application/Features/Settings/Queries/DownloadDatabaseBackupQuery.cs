using MediatR;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Application.Features.Settings.Queries;

public record DownloadDatabaseBackupQuery : IRequest<DatabaseBackupResult>;

public class DownloadDatabaseBackupQueryHandler : IRequestHandler<DownloadDatabaseBackupQuery, DatabaseBackupResult>
{
    private readonly IDatabaseBackupService _backupService;

    public DownloadDatabaseBackupQueryHandler(IDatabaseBackupService backupService)
    {
        _backupService = backupService;
    }

    public Task<DatabaseBackupResult> Handle(DownloadDatabaseBackupQuery request, CancellationToken cancellationToken)
    {
        return _backupService.CreateBackupAsync(cancellationToken);
    }
}
