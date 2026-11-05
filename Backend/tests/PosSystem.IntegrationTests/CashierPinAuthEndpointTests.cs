using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
using PosSystem.Application.Features.Auth.Commands.CashierPinLogin;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;
using Xunit;

namespace PosSystem.IntegrationTests;

public class CashierPinAuthEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public CashierPinAuthEndpointTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task CashierPinLogin_WithValidPin_ShouldReturn_200Ok_AndCashierRole()
    {
        await ResetCashierPinAsync("123456");

        // "123456" is seeded for cashier1 in Development/Testing
        var request = new CashierPinLoginCommand("123456");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", request);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var result = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        result.Should().NotBeNull();
        result!.Token.Should().NotBeNullOrWhiteSpace();
        result.Role.Should().Be(Roles.Cashier);
        result.Username.Should().Be("cashier1");
    }

    [Theory]
    [InlineData("12345")]       // 5 digits
    [InlineData("123456789")]   // 9 digits
    [InlineData("abcdef")]      // Non-numeric
    [InlineData("123 456")]     // Spaces
    public async Task CashierPinLogin_WithMalformedPin_ShouldReturn_400BadRequest(string malformedPin)
    {
        var request = new CashierPinLoginCommand(malformedPin);

        var response = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", request);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task CashierPinLogin_WithIncorrectPin_ShouldReturn_401Unauthorized()
    {
        var request = new CashierPinLoginCommand("999999");

        var response = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", request);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CashierPinLogin_AfterFiveFailedAttempts_ShouldLockoutAccount()
    {
        try
        {
            await ResetCashierPinAsync("123456");

            // 5 consecutive wrong attempts
            for (int i = 0; i < 5; i++)
            {
                var wrongResponse = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("888888"));
                wrongResponse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
            }

            // Even with the correct PIN, access must now be locked out
            var correctResponse = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("123456"));
            correctResponse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
            var content = await correctResponse.Content.ReadAsStringAsync();
            content.Should().Contain("locked");
        }
        finally
        {
            await ResetCashierPinAsync("123456");
        }
    }

    [Fact]
    public async Task CashierSession_FromPinLogin_CannotAccessAdminEndpoints_Returns403()
    {
        // 1. Authenticate cashier via PIN
        await ResetCashierPinAsync("654321");

        var pinResponse = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("654321"));
        pinResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var authResult = await pinResponse.Content.ReadFromJsonAsync<LoginResponseDto>();

        // 2. Attempt to cancel a purchase (Admin-only operation)
        var cancelRequest = CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/purchases/1/cancel",
            authResult!.Token,
            new { CancellationReason = "Unauthorized attempt" });

        var cancelResponse = await _client.SendAsync(cancelRequest);

        // Assert: Cashier PIN session is strictly forbidden from Admin endpoints
        cancelResponse.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ChangeCashierPin_FullLifecycle_ShouldUpdatePinAndAllowLoginWithNewPin()
    {
        // 1. Admin sets initial PIN "112233" for cashier1 (Id: 2)
        await ResetCashierPinAsync("112233");

        // 2. Login via PIN "112233"
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("112233"));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var loginDto = await loginRes.Content.ReadFromJsonAsync<LoginResponseDto>();

        // 3. Change PIN to "445566"
        var changeReq = CreateAuthorizedRequest(
            HttpMethod.Put,
            "/api/v1/settings/cashier-pin",
            loginDto!.Token,
            new ChangeCashierPinRequest("112233", "445566"));
        var changeRes = await _client.SendAsync(changeReq);
        changeRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 4. Verify old PIN "112233" is rejected
        var oldLoginRes = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("112233"));
        oldLoginRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // 5. Verify new PIN "445566" succeeds
        var newLoginRes = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("445566"));
        newLoginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var newLoginDto = await newLoginRes.Content.ReadFromJsonAsync<LoginResponseDto>();
        newLoginDto.Should().NotBeNull();
        newLoginDto!.Role.Should().Be(Roles.Cashier);
    }

    [Fact]
    public async Task ChangeCashierPin_WithIncorrectCurrentPin_ShouldReturn_400BadRequest()
    {
        // 1. Reset PIN to known state
        await ResetCashierPinAsync("778899");

        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/cashier-pin", new CashierPinLoginCommand("778899"));
        var loginDto = await loginRes.Content.ReadFromJsonAsync<LoginResponseDto>();

        // 2. Attempt change with wrong current PIN
        var changeReq = CreateAuthorizedRequest(
            HttpMethod.Put,
            "/api/v1/settings/cashier-pin",
            loginDto!.Token,
            new ChangeCashierPinRequest("000000", "998877"));

        var changeRes = await _client.SendAsync(changeReq);
        changeRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private async Task ResetCashierPinAsync(string pin)
    {
        var adminToken = await AuthenticateAdminAsync();
        var req = CreateAuthorizedRequest(
            HttpMethod.Put,
            "/api/v1/settings/cashier-pin/2",
            adminToken,
            new AdminResetCashierPinRequest(pin));
        await _client.SendAsync(req);
    }

    private async Task<string> AuthenticateAdminAsync()
    {
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new { Username = "admin", Password = "Admin@123456" });
        var dto = await loginRes.Content.ReadFromJsonAsync<LoginResponseDto>();
        return dto!.Token;
    }

    private static HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string uri, string token, object? body = null)
    {
        var request = new HttpRequestMessage(method, uri);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
        {
            request.Content = JsonContent.Create(body);
        }
        return request;
    }
}
