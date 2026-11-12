using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Users.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;

namespace PosSystem.IntegrationTests;

public class UserManagementEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private readonly CustomWebApplicationFactory _factory;

    public UserManagementEndpointTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task NonAdminUser_CallingUserManagement_ShouldReturn_403Forbidden()
    {
        // 1. Create a regular cashier user
        string phone = "01155667788";
        string password = "CashierPass@123";

        using (var scope = _factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

            var cashier = new AppUser("cashier_regular", phone, "كاشير عادي", hasher.HashPassword(password), Roles.User);
            context.AppUsers.Add(cashier);
            await context.SaveChangesAsync();
        }

        var token = await GetUserTokenAsync(phone, password);

        // 2. Regular user tries GET /api/v1/users
        using var req = new HttpRequestMessage(HttpMethod.Get, "/api/v1/users");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var res = await _client.SendAsync(req);

        res.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task AdminUser_FullUserManagementLifecycle_ShouldSucceed()
    {
        var adminToken = await GetUserTokenAsync("01004799796", "Admin@123456");

        // 1. Get available sections
        using var sectionsReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/users/sections");
        sectionsReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        var sectionsRes = await _client.SendAsync(sectionsReq);
        sectionsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var sections = await sectionsRes.Content.ReadFromJsonAsync<List<SectionMetadataDto>>();
        sections.Should().NotBeNull();
        sections.Should().Contain(s => s.Key == Sections.Sales);

        // 2. Create user with Sales & Products
        string userPhone = "01288991122";
        string initialPass = "UserInitial@123";
        using var createReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/users");
        createReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        createReq.Content = JsonContent.Create(new
        {
            fullName = "سارة كاشير",
            phoneNumber = userPhone,
            password = initialPass,
            assignedSections = new[] { Sections.Sales, Sections.Products }
        });
        var createRes = await _client.SendAsync(createReq);
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var createdUser = await createRes.Content.ReadFromJsonAsync<UserSummaryDto>();
        createdUser.Should().NotBeNull();
        createdUser!.FullName.Should().Be("سارة كاشير");
        createdUser.PhoneNumber.Should().Be(userPhone);
        createdUser.AssignedSections.Should().Contain(new[] { Sections.Sales, Sections.Products });

        int userId = createdUser.Id;

        // 3. Get User By ID
        using var getReq = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/users/{userId}");
        getReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        var getRes = await _client.SendAsync(getReq);
        getRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 4. Update User Profile
        string updatedPhone = "01288991133";
        using var updateReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/users/{userId}");
        updateReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        updateReq.Content = JsonContent.Create(new
        {
            fullName = "سارة أحمد محمود",
            phoneNumber = updatedPhone
        });
        var updateRes = await _client.SendAsync(updateReq);
        updateRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 5. Update Sections (add Inventory)
        using var updateSecReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/users/{userId}/sections");
        updateSecReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        updateSecReq.Content = JsonContent.Create(new
        {
            sections = new[] { Sections.Sales, Sections.Products, Sections.Inventory }
        });
        var updateSecRes = await _client.SendAsync(updateSecReq);
        updateSecRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var updatedSecUser = await updateSecRes.Content.ReadFromJsonAsync<UserSummaryDto>();
        updatedSecUser!.AssignedSections.Should().Contain(Sections.Inventory);

        // 6. Reset Password
        string resetPass = "NewResetPass@789";
        using var resetReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/users/{userId}/password");
        resetReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        resetReq.Content = JsonContent.Create(new { newPassword = resetPass });
        var resetRes = await _client.SendAsync(resetReq);
        resetRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Verify login with reset password
        var userToken = await GetUserTokenAsync(updatedPhone, resetPass);
        userToken.Should().NotBeNullOrWhiteSpace();

        // 7. Deactivate User
        using var deactReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/users/{userId}/status");
        deactReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        deactReq.Content = JsonContent.Create(new { isActive = false });
        var deactRes = await _client.SendAsync(deactReq);
        deactRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Verify deactivated user cannot log in
        var failedLogin = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = updatedPhone,
            password = resetPass
        });
        failedLogin.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AdminUser_AttemptingToDeactivateLastAdmin_ShouldReturn_400BadRequest()
    {
        var adminToken = await GetUserTokenAsync("01004799796", "Admin@123456");

        // Fetch current admin user ID
        using var meReq = new HttpRequestMessage(HttpMethod.Get, "/api/v1/auth/me");
        meReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        var meRes = await _client.SendAsync(meReq);
        var me = await meRes.Content.ReadFromJsonAsync<UserProfileDto>();

        // Try to deactivate the only active admin
        using var deactReq = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/users/{me!.Id}/status");
        deactReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        deactReq.Content = JsonContent.Create(new { isActive = false });
        var deactRes = await _client.SendAsync(deactReq);

        deactRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private async Task<string> GetUserTokenAsync(string phone, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = phone,
            password = password
        });

        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return payload!.Token;
    }
}
