package com.flowsuite.flowsuite.dto;

import com.flowsuite.flowsuite.model.Post;
import com.flowsuite.flowsuite.model.Tag;
import java.time.LocalDateTime;
import java.util.List;

public record PostResponse(
        Long id,
        String title,
        String slug,
        String body,
        String status,
        List<String> tags,
        Long authorId,
        String authorName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime publishedAt
) {

    // Must be called inside a transaction, because the author and tags are loaded lazily
    public static PostResponse from(Post post) {
        List<String> tagNames = post.getTags().stream()
                .map(Tag::getName)
                .sorted()
                .toList();
        return new PostResponse(
                post.getId(),
                post.getTitle(),
                post.getSlug(),
                post.getBody(),
                post.getStatus().name(),
                tagNames,
                post.getAuthor().getId(),
                post.getAuthor().getFullName(),
                post.getCreatedAt(),
                post.getUpdatedAt(),
                post.getPublishedAt());
    }
}
