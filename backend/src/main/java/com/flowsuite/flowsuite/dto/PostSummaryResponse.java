package com.flowsuite.flowsuite.dto;

import com.flowsuite.flowsuite.model.Post;
import com.flowsuite.flowsuite.model.Tag;
import java.time.LocalDateTime;
import java.util.List;

// Short version of a post, used in feeds and author lists
public record PostSummaryResponse(
        Long id,
        String title,
        String slug,
        String excerpt,
        List<String> tags,
        Long authorId,
        String authorName,
        LocalDateTime publishedAt
) {

    public static PostSummaryResponse from(Post post) {
        String body = post.getBody();
        String excerpt = body.length() > 200 ? body.substring(0, 200) + "..." : body;
        List<String> tagNames = post.getTags().stream()
                .map(Tag::getName)
                .sorted()
                .toList();
        return new PostSummaryResponse(
                post.getId(),
                post.getTitle(),
                post.getSlug(),
                excerpt,
                tagNames,
                post.getAuthor().getId(),
                post.getAuthor().getFullName(),
                post.getPublishedAt());
    }
}
