# Smoke test for the deployed Hashnode Clone.
# Creates a test user and post, checks likes, comments and public pages, then deletes the post.
# Run it after every deploy.
#
# Usage:
#   .\scripts\smoke-test.ps1 -ApiBase "https://YOUR-RENDER-URL" -FrontendUrl "https://YOUR-VERCEL-URL"

param(
    [Parameter(Mandatory = $true)]
    [string]$ApiBase,

    [string]$FrontendUrl = ""
)

$ErrorActionPreference = "Stop"
$ApiBase = $ApiBase.TrimEnd("/")
$FrontendUrl = $FrontendUrl.TrimEnd("/")

$script:passed = 0
$script:failed = 0
$state = @{}

$stamp = Get-Date -Format "yyyyMMddHHmmss"
$email = "smoke-$stamp@example.com"
$password = "SmokeTest-$stamp"
$title = "Smoke test $stamp"

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        $Body = $null,
        [string]$Token = ""
    )

    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }

    $params = @{
        Method     = $Method
        Uri        = "$ApiBase$Path"
        Headers    = $headers
        TimeoutSec = 120
    }
    if ($null -ne $Body) {
        $params["Body"] = ($Body | ConvertTo-Json -Depth 5)
        $params["ContentType"] = "application/json"
    }

    return Invoke-RestMethod @params
}

# Passes only when the call fails with the expected HTTP status
function Expect-Status {
    param(
        [int]$Expected,
        [string]$Method,
        [string]$Path,
        [string]$Token = ""
    )

    try {
        Invoke-Api -Method $Method -Path $Path -Token $Token | Out-Null
    } catch {
        $actual = [int]$_.Exception.Response.StatusCode
        if ($actual -ne $Expected) { throw "expected HTTP $Expected, got HTTP $actual" }
        return
    }
    throw "expected HTTP $Expected, but the call succeeded"
}

function Check {
    param(
        [string]$Name,
        [scriptblock]$Test
    )

    try {
        & $Test
        $script:passed++
        Write-Host ("PASS  " + $Name) -ForegroundColor Green
    } catch {
        $script:failed++
        Write-Host ("FAIL  " + $Name + " -> " + $_.Exception.Message) -ForegroundColor Red
    }
}

Write-Host "Testing $ApiBase" -ForegroundColor Cyan

Check "API is up and the public feed responds" {
    $feed = Invoke-Api -Method GET -Path "/api/blog/posts?page=0&size=5"
    if ($null -eq $feed.totalItems) { throw "unexpected response shape" }
}

Check "Swagger page loads" {
    $page = Invoke-WebRequest -Uri "$ApiBase/swagger-ui/index.html" -UseBasicParsing -TimeoutSec 120
    if ($page.StatusCode -ne 200) { throw "HTTP $($page.StatusCode)" }
}

Check "Sign up a test user" {
    $signup = Invoke-Api -Method POST -Path "/api/auth/signup" -Body @{
        fullName = "Smoke Tester"
        email    = $email
        password = $password
    }
    if (-not $signup.userId) { throw "no userId in response" }
}

Check "Log in" {
    $tokens = Invoke-Api -Method POST -Path "/api/auth/login" -Body @{
        email    = $email
        password = $password
    }
    $state.Token = $tokens.accessToken
    if (-not $state.Token) { throw "no accessToken in response" }
}

Check "Read my profile" {
    $me = Invoke-Api -Method GET -Path "/api/me" -Token $state.Token
    if ($me.email -ne $email) { throw "profile email does not match" }
}

Check "Create a draft post" {
    $post = Invoke-Api -Method POST -Path "/api/posts" -Token $state.Token -Body @{
        title = $title
        body  = "Written by the smoke test. Safe to ignore."
        tags  = @("smoke", "test")
    }
    $state.PostId = $post.id
    if (-not $state.PostId) { throw "no post id in response" }
}

Check "Publish the post" {
    $post = Invoke-Api -Method POST -Path "/api/posts/$($state.PostId)/publish" -Token $state.Token
    if ($post.status -ne "PUBLISHED") { throw "status is $($post.status)" }
    $state.Slug = $post.slug
}

Check "Post shows up in the public feed" {
    $feed = Invoke-Api -Method GET -Path ("/api/blog/posts?q=" + [uri]::EscapeDataString($title))
    if (-not ($feed.items | Where-Object { $_.id -eq $state.PostId })) { throw "post not found in feed" }
}

Check "Public post page loads by slug" {
    $post = Invoke-Api -Method GET -Path "/api/blog/posts/$($state.Slug)"
    if ($post.title -ne $title) { throw "title does not match" }
}

Check "Writes need a login (no token gets 401)" {
    Expect-Status -Expected 401 -Method PUT -Path "/api/posts/$($state.PostId)/like"
}

Check "Like the post" {
    Invoke-Api -Method PUT -Path "/api/posts/$($state.PostId)/like" -Token $state.Token | Out-Null
    $post = Invoke-Api -Method GET -Path "/api/blog/posts/$($state.Slug)" -Token $state.Token
    if ($post.likeCount -ne 1 -or -not $post.likedByMe) {
        throw "likeCount=$($post.likeCount), likedByMe=$($post.likedByMe)"
    }
}

Check "Comment on the post" {
    $comment = Invoke-Api -Method POST -Path "/api/posts/$($state.PostId)/comments" -Token $state.Token -Body @{
        body = "Smoke test comment"
    }
    $state.CommentId = $comment.id
    if (-not $state.CommentId) { throw "no comment id in response" }
}

Check "Comment shows in the public list" {
    $comments = Invoke-Api -Method GET -Path "/api/blog/posts/$($state.Slug)/comments"
    if (-not ($comments | Where-Object { $_.id -eq $state.CommentId })) { throw "comment not in list" }
}

Check "Delete the comment" {
    Invoke-Api -Method DELETE -Path "/api/comments/$($state.CommentId)" -Token $state.Token | Out-Null
}

Check "Unlike the post" {
    Invoke-Api -Method DELETE -Path "/api/posts/$($state.PostId)/like" -Token $state.Token | Out-Null
    $post = Invoke-Api -Method GET -Path "/api/blog/posts/$($state.Slug)"
    if ($post.likeCount -ne 0) { throw "likeCount is $($post.likeCount)" }
}

Check "Unpublished post disappears from the public site" {
    Invoke-Api -Method POST -Path "/api/posts/$($state.PostId)/unpublish" -Token $state.Token | Out-Null
    Expect-Status -Expected 404 -Method GET -Path "/api/blog/posts/$($state.Slug)"
}

Check "Delete the test post" {
    Invoke-Api -Method DELETE -Path "/api/posts/$($state.PostId)" -Token $state.Token | Out-Null
}

if ($FrontendUrl) {
    Check "Frontend home page loads" {
        $page = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing -TimeoutSec 120
        if ($page.StatusCode -ne 200) { throw "HTTP $($page.StatusCode)" }
    }

    Check "Frontend reaches the API through Vercel" {
        $feed = Invoke-RestMethod -Uri "$FrontendUrl/api/blog/posts?size=1" -TimeoutSec 120
        if ($null -eq $feed.totalItems) { throw "unexpected response shape" }
    }
}

Write-Host ""
Write-Host ("Passed: {0}   Failed: {1}" -f $script:passed, $script:failed) -ForegroundColor Cyan
if ($script:failed -gt 0) { exit 1 }
