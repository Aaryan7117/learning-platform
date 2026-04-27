# Security Implementation — Cryptography & Network Security

## 1. Authentication Flow

```
┌──────────┐     POST /api/auth/register      ┌──────────┐
│  Client   │ ─────────────────────────────── → │  Server   │
│ (React)   │                                   │ (FastAPI) │
│           │ ← ─── { access_token, user } ─── │           │
└──────────┘                                    └──────────┘
                                                     │
                                                     ▼
                                              ┌──────────────┐
                                              │ password      │
                                              │ → bcrypt.hash │
                                              │ → store hash  │
                                              │               │
                                              │ JWT created:  │
                                              │ {sub, role,   │
                                              │  exp, iat}    │
                                              │ → HS256 sign  │
                                              └──────────────┘
```

## 2. Password Security

### Algorithm: bcrypt (via passlib)
- **Salt**: Automatically generated per-password (128-bit)
- **Work Factor**: Default 12 rounds (2^12 = 4096 iterations)
- **Output**: 60-character hash string

### Why bcrypt?
1. **Adaptive**: Work factor can be increased as hardware improves
2. **Salt built-in**: Prevents rainbow table attacks
3. **Slow by design**: Resists brute-force attacks (~100ms per hash)

### Implementation
```python
from passlib.hash import bcrypt

# Registration
hashed = bcrypt.hash("user_password")  # $2b$12$...

# Login verification
is_valid = bcrypt.verify("attempt", hashed)  # True/False
```

## 3. JWT (JSON Web Tokens)

### Token Structure
```
Header.Payload.Signature

Header:  { "alg": "HS256", "typ": "JWT" }
Payload: { "sub": "user_id", "role": "teacher", "exp": 1714..., "iat": 1714... }
Signature: HMAC-SHA256(base64(header) + "." + base64(payload), SECRET_KEY)
```

### Security Properties
| Property | Implementation |
|----------|---------------|
| **Integrity** | HS256 signature prevents tampering |
| **Expiration** | `exp` claim auto-expires tokens (24h default) |
| **Identity** | `sub` claim carries user ID |
| **Authorization** | `role` claim enables RBAC without DB lookup |
| **Confidentiality** | Tokens are NOT encrypted — don't put secrets in payload |

### Token Lifecycle
1. User authenticates → server creates JWT → sent to client
2. Client stores in `localStorage`
3. Every API request includes `Authorization: Bearer <token>`
4. Server validates signature + expiration on every request
5. Logout: client deletes token from localStorage

## 4. Role-Based Access Control (RBAC)

### Roles
| Role | Permissions |
|------|------------|
| **teacher** | Create/delete content, manage DSL rules, view all analytics, view all students |
| **student** | View content, submit quizzes, view own progress, view own analytics |

### Implementation
```python
def require_role(role: str):
    async def _check(user = Depends(get_current_user)):
        if user["role"] != role:
            raise HTTPException(403, "Requires '{role}' role")
        return user
    return _check

# Usage
@router.post("/content")
async def create_content(user = Depends(require_role("teacher"))):
    ...
```

## 5. WebSocket Security
- WebSocket connections include `student_id` or `teacher_id` in the URL path
- In production, the upgrade request should include the JWT for verification
- Current demo mode trusts the ID in the URL for simplicity

## 6. Security Considerations

### Implemented
- ✅ Password hashing with bcrypt (salted, slow)
- ✅ JWT with HMAC-SHA256 signature
- ✅ Token expiration (24 hours)
- ✅ Role-based access control
- ✅ CORS configuration
- ✅ Input validation (Pydantic models)

### Production Recommendations
- 🔒 Use HTTPS for all communication
- 🔒 Implement refresh tokens for long sessions
- 🔒 Rate limiting on auth endpoints
- 🔒 JWT in HttpOnly cookies (not localStorage) to prevent XSS
- 🔒 WebSocket authentication via token query parameter
- 🔒 Content Security Policy headers
- 🔒 SQL injection prevention (parameterized queries via Supabase)
