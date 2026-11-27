package com.corporate.inquiry.common;

import org.springframework.http.HttpStatus;

public final class ApiFailure extends RuntimeException {
    public final HttpStatus status;

    public ApiFailure(HttpStatus status, String detail) {
        super(detail);
        this.status = status;
    }
}
