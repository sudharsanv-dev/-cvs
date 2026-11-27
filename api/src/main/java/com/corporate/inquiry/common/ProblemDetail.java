package com.corporate.inquiry.common;

import java.util.List;
import java.util.UUID;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;

public record ProblemDetail(
    @NotNull String type,
    @NotNull String title,
    @NotNull int status,
    @NotNull String detail,
    @NotNull String instance,
    @NotNull String traceId,
    @NotNull List<FieldError> errors
) {
    public record FieldError(@NotNull String field, @NotNull String message) {}

    public static org.springframework.http.ProblemDetail of(
        HttpStatus status,
        String detail,
        String path,
        List<FieldError> errors
    ) {
        var problem = org.springframework.http.ProblemDetail.forStatusAndDetail(status, detail);
        problem.setInstance(java.net.URI.create(path));
        problem.setProperty("traceId", UUID.randomUUID().toString());
        problem.setProperty("errors", errors);
        return problem;
    }
}
