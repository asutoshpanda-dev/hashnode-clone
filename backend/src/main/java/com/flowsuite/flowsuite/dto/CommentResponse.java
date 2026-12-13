package com.flowsuite.flowsuite.dto;

import com.flowsuite.flowsuite.model.Comment;
import java.time.LocalDateTime;

public record CommentResponse(Long id, String body, Long authorId, String authorName, LocalDateTime createdAt) {

    public static CommentResponse from(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getBody(),
                comment.getAuthor().getId(),
                comment.getAuthor().getFullName(),
                comment.getCreatedAt());
    }
}
