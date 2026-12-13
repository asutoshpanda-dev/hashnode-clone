package com.flowsuite.flowsuite;

import com.flowsuite.flowsuite.dto.PostRequest;
import com.flowsuite.flowsuite.dto.PostResponse;
import com.flowsuite.flowsuite.service.BlogService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;

class PostRulesTest extends AbstractServiceTest {

    @Autowired private BlogService blogService;

    @Test
    void otherUserCannotEditPost() {
        Long author = newUser("Ana");
        Long stranger = newUser("Ben");
        PostResponse post = newPost(author, "My Post", List.of("java"), false);

        assertStatus(403, () -> postService.update(stranger, post.id(),
                new PostRequest("Hacked", "Changed by someone else", List.of())));
    }

    @Test
    void otherUserCannotDeletePost() {
        Long author = newUser("Ana");
        Long stranger = newUser("Ben");
        PostResponse post = newPost(author, "Keep Me", List.of(), true);

        assertStatus(403, () -> postService.delete(stranger, post.id()));
    }

    @Test
    void sameTitleGetsUniqueSlugs() {
        Long author = newUser("Ana");
        PostResponse first = newPost(author, "Hello World", List.of(), false);
        PostResponse second = newPost(author, "Hello World", List.of(), false);

        assertEquals("hello-world", first.slug());
        assertEquals("hello-world-2", second.slug());
    }

    @Test
    void tagsAreLowercasedAndDeduplicated() {
        Long author = newUser("Ana");
        PostResponse post = postService.create(author,
                new PostRequest("Tagged", "Body", List.of("Java", " java ", "Spring")));

        assertEquals(List.of("java", "spring"), post.tags());
    }

    @Test
    void publishAndUnpublishToggleStatus() {
        Long author = newUser("Ana");
        PostResponse post = newPost(author, "Toggle Me", List.of(), false);
        assertEquals("DRAFT", post.status());

        assertEquals("PUBLISHED", postService.setPublished(author, post.id(), true).status());
        assertEquals("DRAFT", postService.setPublished(author, post.id(), false).status());
    }

    @Test
    void missingPostReturns404() {
        Long author = newUser("Ana");
        assertStatus(404, () -> postService.getMine(author, 999_999L));
    }

    @Test
    void authorPageListsOnlyPublishedPosts() {
        Long author = newUser("Ana");
        newPost(author, "Draft One", List.of(), false);
        newPost(author, "Live One", List.of(), true);

        var page = blogService.authorPosts(author, 0, 10);
        assertEquals(1, page.totalItems());
        assertEquals("Live One", page.items().get(0).title());
        assertEquals(1, blogService.author(author).publishedPostCount());
    }
}
