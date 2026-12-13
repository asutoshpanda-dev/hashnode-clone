package com.flowsuite.flowsuite.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PostRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 10000) String body,
        @Size(max = 5) List<@Size(max = 30) String> tags
) {
}
