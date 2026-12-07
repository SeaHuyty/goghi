import jwt

ISSUER = "goghi-auth"


class InvalidToken(Exception):
    pass


def bearer_token(header: str | None) -> str | None:
    """Returns None when there is no Authorization header, "" when it is not a Bearer token."""
    if not header:
        return None
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer":
        return ""
    return token.strip()


def verify(token: str, secret: str) -> str:
    """Checks an access token from auth-service and returns its user id."""
    try:
        claims = jwt.decode(
            token,
            secret,
            algorithms=["HS256"],
            issuer=ISSUER,
            options={"require": ["sub", "iss", "exp"]},
        )
    except jwt.ExpiredSignatureError as e:
        raise InvalidToken("access token expired") from e
    except jwt.PyJWTError as e:
        raise InvalidToken("invalid access token") from e
    if not claims.get("sub"):
        raise InvalidToken("invalid access token")
    return claims["sub"]
