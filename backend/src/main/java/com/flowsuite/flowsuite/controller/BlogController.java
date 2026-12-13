package com.flowsuite.flowsuite.controller;

import com.flowsuite.flowsuite.dto.AuthorResponse;
import com.flowsuite.flowsuite.dto.CommentResponse;
import com.flowsuite.flowsuite.dto.PageResponse;
import com.flowsuite.flowsuite.dto.PostSummaryResponse;
import com.flowsuite.flowsuite.dto.PublicPostResponse;
import com.flowsuite.flowsuite.service.BlogService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Public read-only API: anyone can read, no login needed (see SecurityConfig)
@RestController
@RequestMapping("/api/blog")
public class BlogController {

    private final BlogService blogService;

    public BlogController(BlogService blogService) {
        this.blogService = blogService;
    }

    @GetMapping("/posts")
    public PageResponse<PostSummaryResponse> feed(@RequestParam(required = false) String tag,
                                                  @RequestParam(required = false) String q,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "10") int size) {
        return blogService.feed(tag, q, page, size);
    }

    // userId is set when the visitor sends a valid token, so the page can show "liked by you"
    @GetMapping("/posts/{slug}")
    public PublicPostResponse post(@PathVariable String slug, @AuthenticationPrincipal Long userId) {
        return blogService.getPublished(slug, userId);
    }

    @GetMapping("/posts/{slug}/comments")
    public List<CommentResponse> comments(@PathVariable String slug) {
        return blogService.comments(slug);
    }

    @GetMapping("/authors/{authorId}")
    public AuthorResponse author(@PathVariable Long authorId) {
        return blogService.author(authorId);
    }

    @GetMapping("/authors/{authorId}/posts")
    public PageResponse<PostSummaryResponse> authorPosts(@PathVariable Long authorId,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "10") int size) {
        return blogService.authorPosts(authorId, page, size);
    }
}
