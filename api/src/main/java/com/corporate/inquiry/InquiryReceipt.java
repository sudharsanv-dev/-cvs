package com.corporate.inquiry;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record InquiryReceipt(@NotNull UUID referenceId) {}
