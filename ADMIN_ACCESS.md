# Administrative API access

Administrative API endpoints are protected by the authenticated user session and a server-side email allowlist. The browser cannot grant itself administrative privileges.

Configure `ADMIN_EMAILS` in the environment of the auth service (the process listening on port 4000):

```dotenv
ADMIN_EMAILS=admin@example.com,ops@example.com
```

Use the exact email addresses of existing, verified accounts. Separate multiple addresses with commas. Matching is case-insensitive and ignores surrounding whitespace.

If `ADMIN_EMAILS` is missing or empty, administrative endpoints fail closed with HTTP 503. A logged-in user not present in the allowlist receives HTTP 403. A missing or invalid session receives HTTP 401.

The public web server forwards the browser session cookie to the auth service for `/api/admin` requests. The auth service remains the authority for both session validation and administrator authorization.

Do not put `ADMIN_EMAILS` in frontend code or expose it through a `VITE_` variable. Configure it only in the server process environment.
