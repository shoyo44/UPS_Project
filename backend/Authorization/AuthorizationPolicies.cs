namespace UpsEmployeePortal.Api.Authorization;

public static class AuthorizationPolicies
{
    public const string AdminOnly = "AdminOnly";
    public const string EmployeeOnly = "EmployeeOnly";
    public const string NoteOwner = "NoteOwner";
}
