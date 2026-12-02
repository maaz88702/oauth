# Backend configuration

## Password reset email

Configure these values in `backend/.env`; never commit SMTP credentials:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
FRONTEND_URL=http://localhost:3000
```

For local development, use a local SMTP catcher or test account. Port 465 uses implicit TLS; other ports use STARTTLS when supported. In production, `FRONTEND_URL` must be the public HTTPS origin.

Reset links contain a one-time token in the URL fragment. The server stores only its SHA-256 digest, accepts it for 15 minutes, and invalidates earlier outstanding reset links when issuing a new one. Reset requests and attempts are rate-limited per backend process; deployments running multiple backend instances should configure a shared `express-rate-limit` store.
