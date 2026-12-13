package com.flowsuite.flowsuite;

import com.flowsuite.flowsuite.dto.PostRequest;
import com.flowsuite.flowsuite.dto.PostResponse;
import com.flowsuite.flowsuite.dto.SignupRequest;
import com.flowsuite.flowsuite.service.AuthService;
import com.flowsuite.flowsuite.service.PostService;
import org.junit.jupiter.api.function.Executable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

// Runs against an in-memory H2 database, so no MySQL or application.properties is needed.
// Each test runs in a transaction that is rolled back afterwards, so tests don't affect each other.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:hashnode;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.jwt.secret=aGFzaG5vZGUtdGVzdC1zZWNyZXQta2V5LTMyLWJ5dGVzISE=",
        "app.jwt.access-token-minutes=15",
        "app.jwt.refresh-token-days=14",
        "app.frontend-url=http://localhost:3000"
})
@Transactional
abstract class AbstractServiceTest {

    @Autowired protected AuthService authService;
    @Autowired protected PostService postService;

    // Creates a user through the real signup code and returns the user id
    protected Long newUser(String fullName) {
        String email = UUID.randomUUID() + "@test.dev";
        return authService.signup(new SignupRequest(fullName, email, "password123")).userId();
    }

    protected PostResponse newPost(Long authorId, String title, List<String> tags, boolean publish) {
        PostResponse post = postService.create(authorId, new PostRequest(title, "Body of " + title, tags));
        if (publish) {
            return postService.setPublished(authorId, post.id(), true);
        }
        return post;
    }

    protected void assertStatus(int expectedStatus, Executable action) {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, action);
        assertEquals(expectedStatus, ex.getStatusCode().value());
    }
}
