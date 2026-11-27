package com.corporate.inquiry.common;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<org.springframework.http.ProblemDetail> invalid(MethodArgumentNotValidException failure, HttpServletRequest request) {
        var errors = failure.getBindingResult().getFieldErrors().stream()
            .map(error -> new ProblemDetail.FieldError(error.getField(), error.getDefaultMessage() != null ? error.getDefaultMessage() : "Invalid value."))
            .distinct().toList();
        return response(HttpStatus.BAD_REQUEST, "Check the indicated fields.", request, errors);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingRequestHeaderException.class})
    ResponseEntity<org.springframework.http.ProblemDetail> malformed(HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "Invalid request body or header.", request, List.of());
    }

    // Job application uploads (multipart).
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    ResponseEntity<org.springframework.http.ProblemDetail> tooLarge(HttpServletRequest request) {
        return response(HttpStatus.PAYLOAD_TOO_LARGE, "The CV must be 5 MB or smaller.", request, List.of());
    }

    @ExceptionHandler({org.springframework.web.multipart.MultipartException.class,
        org.springframework.web.multipart.support.MissingServletRequestPartException.class})
    ResponseEntity<org.springframework.http.ProblemDetail> badMultipart(HttpServletRequest request) {
        return response(HttpStatus.BAD_REQUEST, "Invalid application form.", request, List.of());
    }

    @ExceptionHandler(ApiFailure.class)
    ResponseEntity<org.springframework.http.ProblemDetail> rejected(ApiFailure failure, HttpServletRequest request) {
        return response(failure.status, failure.getMessage(), request, List.of());
    }

    @ExceptionHandler({DataAccessResourceFailureException.class, CannotCreateTransactionException.class, TransientDataAccessException.class})
    ResponseEntity<org.springframework.http.ProblemDetail> unavailable(HttpServletRequest request) {
        return response(HttpStatus.SERVICE_UNAVAILABLE, "Service temporarily unavailable.", request, List.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<org.springframework.http.ProblemDetail> unexpected(HttpServletRequest request) {
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "Could not process request.", request, List.of());
    }

    private ResponseEntity<org.springframework.http.ProblemDetail> response(
        HttpStatus status,
        String detail,
        HttpServletRequest request,
        List<ProblemDetail.FieldError> errors
    ) {
        return ResponseEntity.status(status)
            .contentType(MediaType.APPLICATION_PROBLEM_JSON)
            .cacheControl(CacheControl.noStore())
            .body(ProblemDetail.of(status, detail, request.getRequestURI(), errors));
    }
}
