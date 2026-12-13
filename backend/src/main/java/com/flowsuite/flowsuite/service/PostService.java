package com.flowsuite.flowsuite.service;

import com.flowsuite.flowsuite.dto.PostRequest;
import com.flowsuite.flowsuite.dto.PostResponse;
import com.flowsuite.flowsuite.model.Post;
import com.flowsuite.flowsuite.model.Tag;
import com.flowsuite.flowsuite.model.User;
import com.flowsuite.flowsuite.repository.PostRepository;
import com.flowsuite.flowsuite.repository.TagRepository;
import com.flowsuite.flowsuite.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final TagRepository tagRepository;
    private final UserRepository userRepository;

    public PostService(PostRepository postRepository, TagRepository tagRepository, UserRepository userRepository) {
        this.postRepository = postRepository;
        this.tagRepository = tagRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public PostResponse create(Long userId, PostRequest request) {
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        String title = request.title().trim();
        Post post = new Post(author, title, uniqueSlug(title), request.body());
        post.replaceTags(resolveTags(request.tags()));
        return PostResponse.from(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public List<PostResponse> listMine(Long userId) {
        return postRepository.findByAuthorIdOrderByUpdatedAtDesc(userId).stream()
                .map(PostResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PostResponse getMine(Long userId, Long postId) {
        return PostResponse.from(findOwned(userId, postId));
    }

    @Transactional
    public PostResponse update(Long userId, Long postId, PostRequest request) {
        Post post = findOwned(userId, postId);
        post.update(request.title().trim(), request.body());
        post.replaceTags(resolveTags(request.tags()));
        return PostResponse.from(post);
    }

    @Transactional
    public void delete(Long userId, Long postId) {
        postRepository.delete(findOwned(userId, postId));
    }

    @Transactional
    public PostResponse setPublished(Long userId, Long postId, boolean publish) {
        Post post = findOwned(userId, postId);
        if (publish) {
            post.publish();
        } else {
            post.unpublish();
        }
        return PostResponse.from(post);
    }

    private Post findOwned(Long userId, Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        if (!post.getAuthor().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own posts");
        }
        return post;
    }

    // Tags are stored in lowercase, so "Java" and " java " are the same tag
    private Set<Tag> resolveTags(List<String> rawTags) {
        Set<Tag> tags = new HashSet<>();
        if (rawTags == null) {
            return tags;
        }

        Set<String> names = new LinkedHashSet<>();
        for (String raw : rawTags) {
            if (raw == null) {
                continue;
            }
            String name = raw.trim().toLowerCase(Locale.ROOT);
            if (!name.isEmpty()) {
                names.add(name);
            }
        }

        for (String name : names) {
            Tag tag = tagRepository.findByName(name)
                    .orElseGet(() -> tagRepository.save(new Tag(name)));
            tags.add(tag);
        }
        return tags;
    }

    // Builds a URL-friendly slug from the title, adding -2, -3 and so on if it's already used
    private String uniqueSlug(String title) {
        String base = slugify(title);
        String slug = base;
        int suffix = 2;
        while (postRepository.existsBySlug(slug)) {
            slug = base + "-" + suffix;
            suffix++;
        }
        return slug;
    }

    static String slugify(String title) {
        String slug = title.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.isEmpty()) {
            return "post";
        }
        return slug.length() > 200 ? slug.substring(0, 200) : slug;
    }
}
