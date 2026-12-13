package com.flowsuite.flowsuite.controller;

import com.flowsuite.flowsuite.dto.PostRequest;
import com.flowsuite.flowsuite.dto.PostResponse;
import com.flowsuite.flowsuite.service.PostService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PostResponse create(@AuthenticationPrincipal Long userId, @Valid @RequestBody PostRequest request) {
        return postService.create(userId, request);
    }

    @GetMapping("/mine")
    public List<PostResponse> listMine(@AuthenticationPrincipal Long userId) {
        return postService.listMine(userId);
    }

    @GetMapping("/mine/{postId}")
    public PostResponse getMine(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        return postService.getMine(userId, postId);
    }

    @PutMapping("/{postId}")
    public PostResponse update(@AuthenticationPrincipal Long userId,
                               @PathVariable Long postId,
                               @Valid @RequestBody PostRequest request) {
        return postService.update(userId, postId, request);
    }

    @DeleteMapping("/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        postService.delete(userId, postId);
    }

    @PostMapping("/{postId}/publish")
    public PostResponse publish(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        return postService.setPublished(userId, postId, true);
    }

    @PostMapping("/{postId}/unpublish")
    public PostResponse unpublish(@AuthenticationPrincipal Long userId, @PathVariable Long postId) {
        return postService.setPublished(userId, postId, false);
    }
}
