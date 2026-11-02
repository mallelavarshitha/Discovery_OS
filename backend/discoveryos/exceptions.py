"""
DiscoveryOS Custom DRF Exception Handler

Standardizes API error responses into a consistent, machine- and human-readable schema:
{
    "error": "Short, human-readable error summary",
    "detail": "Detailed message, dictionary of field validation errors, or exception string",
    "code": "ERROR_IDENTIFIER_CODE",
    "status_code": 400
}
"""

import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    ValidationError,
    NotAuthenticated,
    AuthenticationFailed,
    PermissionDenied,
    NotFound,
    MethodNotAllowed,
    Throttled,
)
from django.http import Http404
from django.core.exceptions import PermissionDenied as DjangoPermissionDenied

logger = logging.getLogger('discoveryos.exceptions')


def custom_exception_handler(exc, context):
    """
    Custom exception handler for Django REST Framework.
    Intercepts DRF and Django exceptions, normalizes the payload structure,
    and logs server errors.
    """
    # Call REST framework's default exception handler first to get the standard response
    response = exception_handler(exc, context)

    # Extract request context if available
    request = context.get('request')
    view = context.get('view')
    view_name = view.__class__.__name__ if view else 'UnknownView'
    path = request.path if request else 'UnknownPath'
    method = request.method if request else 'UnknownMethod'

    if response is not None:
        # Standard DRF exception occurred
        status_code = response.status_code
        data = response.data

        # Determine error code and message
        error_code = 'API_ERROR'
        error_title = 'An error occurred while processing your request.'

        if isinstance(exc, ValidationError):
            error_code = 'VALIDATION_ERROR'
            error_title = 'Invalid input data. Please check your submission.'
        elif isinstance(exc, (NotAuthenticated, AuthenticationFailed)):
            error_code = 'AUTHENTICATION_REQUIRED'
            error_title = 'Authentication credentials were not provided or have expired.'
        elif isinstance(exc, (PermissionDenied, DjangoPermissionDenied)):
            error_code = 'PERMISSION_DENIED'
            error_title = 'You do not have permission to perform this action.'
        elif isinstance(exc, (NotFound, Http404)):
            error_code = 'RESOURCE_NOT_FOUND'
            error_title = 'The requested resource could not be found.'
        elif isinstance(exc, MethodNotAllowed):
            error_code = 'METHOD_NOT_ALLOWED'
            error_title = f'HTTP {method} is not permitted on this endpoint.'
        elif isinstance(exc, Throttled):
            error_code = 'RATE_LIMIT_EXCEEDED'
            error_title = f'Request limit exceeded. Available in {getattr(exc, "wait", "a few")} seconds.'

        # Standardize detail representation
        if isinstance(data, dict):
            if 'detail' in data and len(data) == 1:
                detail_val = str(data['detail'])
            else:
                detail_val = data
        elif isinstance(data, list):
            detail_val = data
        else:
            detail_val = str(data)

        # Build clean standardized response envelope
        normalized_data = {
            'error': error_title,
            'detail': detail_val,
            'code': error_code,
            'status_code': status_code,
        }

        # Log client errors as warnings
        if status_code >= 400:
            logger.warning(
                f"[DRF {status_code}] {method} {path} | View: {view_name} | Code: {error_code} | Exc: {str(exc)}"
            )

        response.data = normalized_data
        return response

    # Unhandled 500 server error
    logger.exception(
        f"[DRF 500 SERVER ERROR] {method} {path} | View: {view_name} | Exc: {str(exc)}"
    )

    return Response(
        {
            'error': 'Internal server error occurred.',
            'detail': 'Our scientific AI computing engine encountered an unexpected error. Please try again shortly.',
            'code': 'INTERNAL_SERVER_ERROR',
            'status_code': status.HTTP_500_INTERNAL_SERVER_ERROR,
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR
    )
