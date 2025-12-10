from rest_framework import authentication
from rest_framework import exceptions
from rest_framework.authtoken.models import Token
from core.models import User


class BearerTokenAuthentication(authentication.BaseAuthentication):
    """
    Custom authentication class for Bearer token authentication
    """
    def authenticate(self, request):
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        
        if not auth_header.startswith('Bearer '):
            return None
        
        token_key = auth_header.split(' ')[1] if len(auth_header.split(' ')) > 1 else None
        
        if not token_key:
            return None
        
        try:
            token = Token.objects.get(key=token_key)
            user = token.user
        except Token.DoesNotExist:
            raise exceptions.AuthenticationFailed('Invalid token')
        
        if not user.is_active:
            raise exceptions.AuthenticationFailed('User inactive or deleted')
        
        return (user, token)

