# Architecture Rules

- Externally called APIs live under `src/routes/api/public/` and must validate their own shared-secret header because this prefix intentionally bypasses site authentication.