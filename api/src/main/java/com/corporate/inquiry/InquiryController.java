package com.corporate.inquiry;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.common.ProblemDetail;
import io.swagger.v3.oas.annotations.*;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.*;
import io.swagger.v3.oas.annotations.responses.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
public class InquiryController {
    public static final String INQUIRIES = "/api/v1/inquiries";
    public static final String HEALTH = "/api/v1/public/health";
    private final InquiryFacade facade;

    public InquiryController(InquiryFacade facade) {
        this.facade = facade;
    }

    @Operation(operationId = "createInquiry")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Stored or replayed", content = @Content(mediaType = "application/json", schema = @Schema(implementation = InquiryReceipt.class))),
        @ApiResponse(responseCode = "400", description = "HTTP 400", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "403", description = "HTTP 403", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "413", description = "HTTP 413", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "415", description = "HTTP 415", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "422", description = "HTTP 422", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "429", description = "HTTP 429", headers = @Header(name = "Retry-After", schema = @Schema(type = "string")), content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "500", description = "HTTP 500", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class))),
        @ApiResponse(responseCode = "503", description = "HTTP 503", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    })
    @PostMapping(path = INQUIRIES, consumes = "application/json", produces = "application/json")
    public ResponseEntity<InquiryReceipt> createInquiry(
        @Parameter(schema = @Schema(type = "string", format = "uuid"))
        @RequestHeader(value = "Idempotency-Key", required = false) String rawKey,
        @Valid @RequestBody InquiryRequest body
    ) {
        if (rawKey == null || rawKey.isBlank()) {
            throw new ApiFailure(HttpStatus.BAD_REQUEST, "Idempotency-Key header is required.");
        }

        UUID key;
        try {
            key = UUID.fromString(rawKey);
            if (!key.toString().equalsIgnoreCase(rawKey)) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException invalid) {
            throw new ApiFailure(HttpStatus.BAD_REQUEST, "Idempotency-Key must be a valid UUID.");
        }

        InquiryReceipt receipt = facade.submit(key, body);
        return ResponseEntity.status(HttpStatus.CREATED)
            .cacheControl(CacheControl.noStore())
            .body(receipt);
    }

    public record Health(@NotNull @Schema(allowableValues = {"UP"}) String status) {}

    @Operation(operationId = "publicHealth")
    @ApiResponse(responseCode = "200", description = "Available", content = @Content(mediaType = "application/json", schema = @Schema(implementation = Health.class)))
    @GetMapping(path = HEALTH, produces = "application/json")
    public Health publicHealth() {
        return new Health("UP");
    }
}
