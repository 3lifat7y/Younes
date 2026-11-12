using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Auth.Commands.ChangePassword;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;

namespace PosSystem.IntegrationTests;

public class MultiUserAuthEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private readonly CustomWebApplicationFactory _factory;

    public MultiUserAuthEndpointTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Login_WithValidPhoneAndPassword_ShouldReturn_200Ok_AndJwtTokenWithSections()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = "01004799796",
            password = "Admin@123456"
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();

        payload.Should().NotBeNull();
        payload!.Token.Should().NotBeNullOrWhiteSpace();
        payload.Role.Should().Be(Roles.Admin);
        payload.FullName.Should().Be("المدير العام");
        payload.PhoneNumber.Should().Be("01004799796");
        payload.AssignedSections.Should().Contain(Sections.Sales);
        payload.AssignedSections.Should().Contain(Sections.Products);
    }

    [Fact]
    public async Task Login_WithEgyptianFormatVariants_ShouldNormalizeAndSucceed()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = "+201004799796",
            password = "Admin@123456"
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("123")]
    [InlineData("02012345678")]
    [InlineData("not-a-number")]
    public async Task Login_WithMalformedPhone_ShouldReturn_400BadRequest(string malformedPhone)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = malformedPhone,
            password = "Admin@123456"
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Login_WithNonExistentPhone_ShouldReturn_401Unauthorized()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = "01199999999",
            password = "Admin@123456"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ShouldReturn_401Unauthorized()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = "01004799796",
            password = "WrongPassword123!"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WithDeactivatedUser_ShouldReturn_401Unauthorized()
    {
        // Create deactivated user
        using (var scope = _factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

            var deactivated = new AppUser(
                "deactivated_user",
                "01099887766",
                "مستخدم معطل",
                hasher.HashPassword("Pass@123456"),
                Roles.User);
            deactivated.Deactivate();

            context.AppUsers.Add(deactivated);
            await context.SaveChangesAsync();
        }

        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = "01099887766",
            password = "Pass@123456"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ChangePassword_AndLoginWithNewPassword_ShouldSucceed()
    {
        // 1. Create a distinct test user
        string phone = "01188776655";
        string oldPass = "InitialPass@123";
        string newPass = "NewSecurePass@456";

        using (var scope = _factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

            var user = new AppUser("test_pwd_change", phone, "مستخدم تجريبي", hasher.HashPassword(oldPass), Roles.User);
            context.AppUsers.Add(user);
            await context.SaveChangesAsync();
        }

        // 2. Login with old password
        var loginRes = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = phone,
            password = oldPass
        });
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var loginPayload = await loginRes.Content.ReadFromJsonAsync<LoginResponseDto>();
        var token = loginPayload!.Token;

        // 3. Change password
        using var changeReq = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/change-password");
        changeReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        changeReq.Content = JsonContent.Create(new ChangePasswordCommand(oldPass, newPass, newPass));

        var changeRes = await _client.SendAsync(changeReq);
        changeRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 4. Login with old password should now fail
        var failedLogin = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = phone,
            password = oldPass
        });
        failedLogin.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // 5. Login with new password should succeed
        var successLogin = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            phoneNumber = phone,
            password = newPass
        });
        successLogin.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
