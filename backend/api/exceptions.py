from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django.http import Http404
from django.core.exceptions import PermissionDenied


def custom_exception_handler(exc, context):
    """
    Custom exception handler to match exact response formats from specification
    """
    response = exception_handler(exc, context)
    
    if response is not None:
        # Handle 404
        if isinstance(exc, Http404) or response.status_code == 404:
            return Response(
                {"message": "Not Found", "code": 404},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Handle 403
        if isinstance(exc, PermissionDenied) or response.status_code == 403:
            return Response(
                {"message": "GET OUT!!!", "code": 403},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Handle 401
        if response.status_code == 401:
            return Response(
                {"message": "unauthorized", "code": 401},
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        # Handle 400 validation errors -> convert to 422 format
        if response.status_code == 400:
            errors = {}
            if hasattr(exc, 'detail'):
                if isinstance(exc.detail, dict):
                    errors = exc.detail
                elif isinstance(exc.detail, list):
                    errors = {'non_field_errors': exc.detail}
            
            # Format errors to match specification
            formatted_errors = {}
            for field, error_list in errors.items():
                if isinstance(error_list, list):
                    formatted_errors[field] = [str(err) for err in error_list]
                else:
                    formatted_errors[field] = [str(error_list)]
            
            return Response(
                {
                    "message": "Validation error",
                    "code": 422,
                    "errors": formatted_errors
                },
                status=422
            )
    
    # Handle 404 for non-API routes
    if isinstance(exc, Http404):
        return Response(
            {"message": "Not Found", "code": 404},
            status=status.HTTP_404_NOT_FOUND
        )
    
    return response

