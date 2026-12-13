package com.flowsuite.flowsuite.service;

import com.flowsuite.flowsuite.dto.CommentResponse;
import com.flowsuite.flowsuite.dto.CreateCommentRequest;
import com.flowsuite.flowsuite.model.Comment;
import com.flowsuite.flowsuite.model.Post;
import com.flowsuite.flowsuite.model.PostLike;
import com.flowsuite.flowsuite.model.User;
import com.flowsuite.flowsuite.repository.CommentRepository;
import com.flowsuite.flowsuite.repository.PostLikeRepository;
import com.flowsuite.flowsuite.repository.PostRepository;
import com.flowsuite.flowsuite.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Likes and comments. Logged-in users only (see the controller and SecurityConfig).
@Service
public class EngagementService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final PostLikeRepository postLikeRepository;
    private final CommentRepository commentRepository;

    public EngagementService(PostRepository postRepository,
                             UserRepository userRepository,
                             PostLikeRepository postLikeRepository,
                             CommentRepository commentRepository) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.postLikeRepository = postLikeRepository;
        this.commentRepository = commentRepository;
    }

    // Liking twice is safe: the second call does nothing
    @Transactional
    public void like(Long userId, Long postId) {
        Post post = publishedPost(postId);
        if (postLikeRepository.existsByPostIdAndUserId(postId, userId)) {
            return;
        }
        User user = currentUser(userId);
        postLikeRepository.save(new PostLike(post, user));
    }

    // Unliking a post you haven't liked is also safe
    @Transactional
    public void unlike(Long userId, Long postId) {
        if (postRepository.findById(postId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        }
        postLikeRepository.deleteByPostIdAndUserId(postId, userId);
    }

    @Transactional
    public CommentResponse addComment(Long userId, Long postId, CreateCommentRequest request) {
        Post post = publishedPost(postId);
        User author = currentUser(userId);
        Comment comment = commentRepository.save(new Comment(post, author, request.body().trim()));
        return CommentResponse.from(comment);
    }

    // The comment's author and the post's author can both delete a comment
    @Transactional
    public void deleteComment(Long userId, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found"));

        boolean isCommentAuthor = comment.getAuthor().getId().equals(userId);
        boolean isPostAuthor = comment.getPost().getAuthor().getId().equals(userId);
        if (!isCommentAuthor && !isPostAuthor) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own comments");
        }
        commentRepository.delete(comment);
    }

    // Drafts can't be liked or commented on, so they look like they don't exist
    private Post publishedPost(Long postId) {
        return postRepository.findById(postId)
                .filter(post -> post.getStatus() == Post.Status.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    }

    private User currentUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
