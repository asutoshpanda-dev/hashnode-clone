package com.flowsuite.flowsuite;

import com.flowsuite.flowsuite.dto.CommentResponse;
import com.flowsuite.flowsuite.dto.CreateCommentRequest;
import com.flowsuite.flowsuite.dto.PostResponse;
import com.flowsuite.flowsuite.service.BlogService;
import com.flowsuite.flowsuite.service.EngagementService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FeedAndEngagementTest extends AbstractServiceTest {

    @Autowired private BlogService blogService;
    @Autowired private EngagementService engagementService;

    @Test
    void draftsAreHiddenFromFeed() {
        Long author = newUser("Ana");
        newPost(author, "Secret Draft", List.of(), false);
        newPost(author, "Public Post", List.of(), true);

        List<String> titles = blogService.feed(null, null, 0, 10).items().stream()
                .map(post -> post.title())
                .toList();
        assertTrue(titles.contains("Public Post"));
        assertFalse(titles.contains("Secret Draft"));
    }

    @Test
    void tagFilterIgnoresCase() {
        Long author = newUser("Ana");
        newPost(author, "Java Tips", List.of("java"), true);
        newPost(author, "Python Tips", List.of("python"), true);

        var page = blogService.feed("JAVA", null, 0, 10);
        assertEquals(1, page.totalItems());
        assertEquals("Java Tips", page.items().get(0).title());
    }

    @Test
    void titleSearchIgnoresCase() {
        Long author = newUser("Ana");
        newPost(author, "Learning Spring Boot", List.of(), true);
        newPost(author, "Cooking Pasta", List.of(), true);

        var page = blogService.feed(null, "spring BOOT", 0, 10);
        assertEquals(1, page.totalItems());
        assertEquals("Learning Spring Boot", page.items().get(0).title());
    }

    @Test
    void likingTwiceCountsOnceAndUnlikeRemovesIt() {
        Long author = newUser("Ana");
        Long reader = newUser("Ben");
        PostResponse post = newPost(author, "Likeable", List.of(), true);

        engagementService.like(reader, post.id());
        engagementService.like(reader, post.id());
        assertEquals(1, blogService.getPublished(post.slug(), reader).likeCount());
        assertTrue(blogService.getPublished(post.slug(), reader).likedByMe());

        engagementService.unlike(reader, post.id());
        assertEquals(0, blogService.getPublished(post.slug(), reader).likeCount());
        assertFalse(blogService.getPublished(post.slug(), reader).likedByMe());
    }

    @Test
    void draftCannotBeLiked() {
        Long author = newUser("Ana");
        Long reader = newUser("Ben");
        PostResponse draft = newPost(author, "Not Yet", List.of(), false);

        assertStatus(404, () -> engagementService.like(reader, draft.id()));
    }

    @Test
    void onlyCommentAuthorOrPostAuthorCanDeleteComment() {
        Long author = newUser("Ana");
        Long commenter = newUser("Ben");
        Long stranger = newUser("Cy");
        PostResponse post = newPost(author, "Discuss", List.of(), true);

        CommentResponse comment = engagementService.addComment(
                commenter, post.id(), new CreateCommentRequest("Nice post"));
        assertEquals(1, blogService.getPublished(post.slug(), null).commentCount());

        assertStatus(403, () -> engagementService.deleteComment(stranger, comment.id()));

        engagementService.deleteComment(author, comment.id());
        assertTrue(blogService.comments(post.slug()).isEmpty());
    }

    @Test
    void unknownSlugReturns404() {
        assertStatus(404, () -> blogService.getPublished("no-such-post", null));
    }
}
