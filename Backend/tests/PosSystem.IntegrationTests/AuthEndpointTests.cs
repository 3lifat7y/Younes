using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
using PosSystem.Application.Features.Auth.Commands.ChangePassword;
using PosSystem.Application.Features.Auth.Commands.ChangeUsername;
using PosSystem.Application.Features.Auth.Commands.Login;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;
using Xunit;

namespace PosSystem.IntegrationTests;

public class AuthEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public AuthEndpointTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Login_WithValidAdminCredentials_ShouldReturn_TokenAndAdminRole()
    {
        var command = new LoginCommand("admin", "Admin@123456");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", command);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        payload.Should().NotBeNull();
        payload!.Token.Should().NotBeNullOrWhiteSpace();
        payload.Username.Should().Be("admin");
        payload.Role.Should().Be(Roles.Admin);
    }

    [Fact]
    public async Task Login_WithSharedPin_ShouldReturn_TokenAndAdminRole()
    {
        var request = new UnifiedLoginRequest(Pin: "123456");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        payload.Should().NotBeNull();
        payload!.Token.Should().NotBeNullOrWhiteSpace();
        payload.Username.Should().Be("System");
        payload.Role.Should().Be(Roles.Admin);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ShouldReturn_401Unauthorized()
    {
        var command = new LoginCommand("admin", "WrongPassword!999");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", command);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetCurrentUser_WithoutToken_ShouldReturn_401Unauthorized()
    {
        var response = await _client.GetAsync("/api/v1/auth/me");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetCurrentUser_WithValidToken_ShouldReturn_UserProfile()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/auth/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var user = await response.Content.ReadFromJsonAsync<UserProfileDto>();
        user.Should().NotBeNull();
        user!.Role.Should().Be(Roles.Admin);
        user.IsActive.Should().BeTrue();
    }

    [Fact]
    public async Task ChangeUsername_WithUniqueName_ShouldReturn_204NoContent()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var originalUsername = "admin";
        var newUsername = "admin_renamed_" + Guid.NewGuid().ToString("N")[..6];

        using (var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-username")
        {
            Content = JsonContent.Create(new ChangeUsernameCommand(newUsername))
        })
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var response = await _client.SendAsync(request);
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        }

        // Verify login with new username succeeds
        var loginResponse = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginCommand(newUsername, "Admin@123456"));
        loginResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var newToken = (await loginResponse.Content.ReadFromJsonAsync<LoginResponseDto>())!.Token;

        // Restore original username
        using (var restoreRequest = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-username")
        {
            Content = JsonContent.Create(new ChangeUsernameCommand(originalUsername))
        })
        {
            restoreRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", newToken);
            await _client.SendAsync(restoreRequest);
        }
    }

    [Fact]
    public async Task ChangeUsername_WithExistingName_ShouldReturn_409Conflict()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        // Attempting to change username to own existing name
        using var requestSame = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-username")
        {
            Content = JsonContent.Create(new ChangeUsernameCommand("admin"))
        };
        requestSame.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var responseSame = await _client.SendAsync(requestSame);
        responseSame.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task ChangePassword_WithCorrectCurrentAndValidNewPassword_ShouldReturn_204NoContent()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password")
        {
            Content = JsonContent.Create(new ChangePasswordCommand("Admin@123456", "NewAdminSecret@2026"))
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Verify can login with new password
        var loginResponse = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginCommand("admin", "NewAdminSecret@2026"));
        loginResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        // Restore password for other tests
        var newToken = (await loginResponse.Content.ReadFromJsonAsync<LoginResponseDto>())!.Token;
        using var restoreRequest = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password")
        {
            Content = JsonContent.Create(new ChangePasswordCommand("NewAdminSecret@2026", "Admin@123456"))
        };
        restoreRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", newToken);
        await _client.SendAsync(restoreRequest);
    }

    [Fact]
    public async Task ChangePassword_WithIncorrectCurrentPassword_ShouldReturn_400BadRequest()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password")
        {
            Content = JsonContent.Create(new ChangePasswordCommand("WrongPassword@123", "NewSecretPass@123"))
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task ChangePassword_WithWeakPassword_ShouldReturn_400BadRequest()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password")
        {
            Content = JsonContent.Create(new ChangePasswordCommand("Admin@123456", "weak"))
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private async Task<string> AuthenticateAsync(string username, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginCommand(username, password));
        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return payload!.Token;
    }
}
