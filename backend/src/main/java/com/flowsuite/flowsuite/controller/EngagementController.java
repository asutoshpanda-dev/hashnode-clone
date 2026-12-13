package com.flowsuite.flowsuite.controller;

import com.flowsuite.flowsuite.dto.CommentResponse;
import com.flowsuite.flowsuite.dto.CreateCommentRequest;
import com.flowsuite.flowsuite.service.EngagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Likes and comments need a logged-in user
@RestController
public class EngagementController {

    private final EngagementService engagementService;

    public EngagementController(EngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @PutMapping("/api/posts/{postId}/like")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void like(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        engagementService.like(userId, postId);
    }

    @DeleteMapping("/api/posts/{postId}/like")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlike(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        engagementService.unlike(userId, postId);
    }

    @PostMapping("/api/posts/{postId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse comment(@AuthenticationPrincipal Long userId,
                                   @PathVariable Long postId,
                                   @Valid @RequestBody CreateCommentRequest request) {
        return engagementService.addComment(userId, postId, request);
    }

    @DeleteMapping("/api/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@AuthenticationPrincipal Long userId, @PathVariable Long commentId) {
        engagementService.deleteComment(userId, commentId);
    }
}
