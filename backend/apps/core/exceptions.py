from rest_framework.views import exception_handler


def json_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    detail = response.data
    if isinstance(detail, dict) and "detail" in detail:
        message = detail["detail"]
        errors = None
    else:
        message = "Request could not be processed."
        errors = detail

    response.data = {
        "error": {
            "code": getattr(exc, "default_code", "request_error"),
            "message": str(message),
            "errors": errors,
        }
    }
    return response
