using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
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
    public async Task Login_WithValidAdminCredentials_ShouldReturn_200Ok_TokenAndAdminRole()
    {
        var request = new LoginRequest("01004799796", "Admin@123456");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        payload.Should().NotBeNull();
        payload!.Token.Should().NotBeNullOrWhiteSpace();
        payload.Role.Should().Be(Roles.Admin);
        payload.ExpiresAtUtc.Should().BeAfter(DateTime.UtcNow);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ShouldReturn_401Unauthorized()
    {
        var request = new LoginRequest("01004799796", "WrongPassword123");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WithPinOnlyPayload_ShouldReturn_400BadRequest()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new { pin = "123456" });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Login_WithEmptyCredentials_ShouldReturn_400BadRequest()
    {
        var request = new LoginRequest("", "");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", request);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GetCurrentUser_WithoutToken_ShouldReturn_401Unauthorized()
    {
        var response = await _client.GetAsync("/api/v1/auth/me");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetCurrentUser_WithValidToken_ShouldReturn_UserProfileWithAdminRole()
    {
        var token = await AuthenticateAdminAsync();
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
    public async Task ObsoleteUsernamePasswordEndpoints_ShouldReturn_404NotFound()
    {
        var token = await AuthenticateAdminAsync();

        // Obsolete change-username endpoint
        using var userReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-username");
        userReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        userReq.Content = JsonContent.Create(new { newUsername = "newname" });
        var userRes = await _client.SendAsync(userReq);
        userRes.StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Obsolete cashier-pin alias endpoint
        var aliasRes = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new { pin = "123456" });
        aliasRes.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task SwaggerDocument_ShouldVerify_AuthenticationContracts()
    {
        // Fetch Swagger schema
        var response = await _client.GetAsync("/swagger/v1/swagger.json");
        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var json = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        // 1. Verify paths
        var paths = root.GetProperty("paths");
        var pathMap = paths.EnumerateObject().ToDictionary(p => p.Name.ToLowerInvariant(), p => p.Value);

        pathMap.ContainsKey("/api/v1/auth/login").Should().BeTrue();
        pathMap["/api/v1/auth/login"].TryGetProperty("post", out _).Should().BeTrue();
        pathMap.ContainsKey("/api/v1/auth/change-password").Should().BeTrue();

        // Verify obsolete paths are completely absent from Swagger
        pathMap.ContainsKey("/api/v1/auth/change-username").Should().BeFalse();
        pathMap.ContainsKey("/api/v1/auth/cashier-pin").Should().BeFalse();
        pathMap.ContainsKey("/api/v1/settings/cashier-pin").Should().BeFalse();
        pathMap.ContainsKey("/api/v1/settings/pin").Should().BeFalse();

        // 2. Verify Login request schema exists
        var components = root.GetProperty("components");
        var schemas = components.GetProperty("schemas");
        schemas.TryGetProperty("LoginRequest", out _).Should().BeTrue();
    }

    private async Task<string> AuthenticateAdminAsync()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("01004799796", "Admin@123456"));
        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return payload!.Token;
    }
}
