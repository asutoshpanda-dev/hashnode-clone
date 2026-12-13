package com.flowsuite.flowsuite.service;

import com.flowsuite.flowsuite.dto.AuthorResponse;
import com.flowsuite.flowsuite.dto.CommentResponse;
import com.flowsuite.flowsuite.dto.PageResponse;
import com.flowsuite.flowsuite.dto.PostSummaryResponse;
import com.flowsuite.flowsuite.dto.PublicPostResponse;
import com.flowsuite.flowsuite.model.Post;
import com.flowsuite.flowsuite.model.Tag;
import com.flowsuite.flowsuite.model.User;
import com.flowsuite.flowsuite.repository.CommentRepository;
import com.flowsuite.flowsuite.repository.PostLikeRepository;
import com.flowsuite.flowsuite.repository.PostRepository;
import com.flowsuite.flowsuite.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Locale;

// Public, read-only queries. Only published posts are ever returned.
@Service
public class BlogService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_SEARCH_LENGTH = 100;

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final PostLikeRepository postLikeRepository;
    private final CommentRepository commentRepository;

    public BlogService(PostRepository postRepository,
                       UserRepository userRepository,
                       PostLikeRepository postLikeRepository,
                       CommentRepository commentRepository) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.postLikeRepository = postLikeRepository;
        this.commentRepository = commentRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<PostSummaryResponse> feed(String tag, String q, int page, int size) {
        String cleanTag = blankToNull(tag);
        if (cleanTag != null) {
            cleanTag = cleanTag.toLowerCase(Locale.ROOT);
        }
        String cleanQuery = blankToNull(q);
        if (cleanQuery != null && cleanQuery.length() > MAX_SEARCH_LENGTH) {
            cleanQuery = cleanQuery.substring(0, MAX_SEARCH_LENGTH);
        }

        Page<Post> result = postRepository.search(
                Post.Status.PUBLISHED, cleanTag, cleanQuery, pageRequest(page, size));
        return PageResponse.from(result, PostSummaryResponse::from);
    }

    // viewerId is null for anonymous visitors
    @Transactional(readOnly = true)
    public PublicPostResponse getPublished(String slug, Long viewerId) {
        Post post = publishedBySlug(slug);
        boolean likedByMe = viewerId != null
                && postLikeRepository.existsByPostIdAndUserId(post.getId(), viewerId);
        List<String> tagNames = post.getTags().stream()
                .map(Tag::getName)
                .sorted()
                .toList();

        return new PublicPostResponse(
                post.getId(),
                post.getTitle(),
                post.getSlug(),
                post.getBody(),
                tagNames,
                post.getAuthor().getId(),
                post.getAuthor().getFullName(),
                post.getPublishedAt(),
                postLikeRepository.countByPostId(post.getId()),
                likedByMe,
                commentRepository.countByPostId(post.getId()));
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> comments(String slug) {
        Post post = publishedBySlug(slug);
        return commentRepository.findByPostIdOrderByCreatedAtAsc(post.getId()).stream()
                .map(CommentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AuthorResponse author(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Author not found"));
        long count = postRepository.countByAuthorIdAndStatus(userId, Post.Status.PUBLISHED);
        return new AuthorResponse(user.getId(), user.getFullName(), count);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostSummaryResponse> authorPosts(Long userId, int page, int size) {
        Page<Post> result = postRepository.findByAuthorIdAndStatusOrderByPublishedAtDesc(
                userId, Post.Status.PUBLISHED, pageRequest(page, size));
        return PageResponse.from(result, PostSummaryResponse::from);
    }

    private Post publishedBySlug(String slug) {
        return postRepository.findBySlugAndStatus(slug, Post.Status.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    }

    private static Pageable pageRequest(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return PageRequest.of(Math.max(page, 0), safeSize);
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
