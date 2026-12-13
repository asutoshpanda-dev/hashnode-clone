package com.flowsuite.flowsuite.dto;

import java.time.LocalDateTime;
import java.util.List;

// A full published post, as shown on its own page
public record PublicPostResponse(
        Long id,
        String title,
        String slug,
        String body,
        List<String> tags,
        Long authorId,
        String authorName,
        LocalDateTime publishedAt,
        long likeCount,
        boolean likedByMe,
        long commentCount
) {
}
