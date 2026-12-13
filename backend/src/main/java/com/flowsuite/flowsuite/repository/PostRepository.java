package com.flowsuite.flowsuite.repository;

import com.flowsuite.flowsuite.model.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long> {

    boolean existsBySlug(String slug);

    List<Post> findByAuthorIdOrderByUpdatedAtDesc(Long authorId);

    Optional<Post> findBySlugAndStatus(String slug, Post.Status status);

    Page<Post> findByAuthorIdAndStatusOrderByPublishedAtDesc(Long authorId, Post.Status status, Pageable pageable);

    long countByAuthorIdAndStatus(Long authorId, Post.Status status);

    // Each filter is optional: a null tag or search text means "don't filter by it"
    @Query(value = """
            select p from Post p
            where p.status = :status
              and (:tag is null or p.id in (select pt.id from Post pt join pt.tags t where t.name = :tag))
              and (:q is null or lower(p.title) like lower(concat('%', :q, '%')))
            order by p.publishedAt desc
            """,
            countQuery = """
            select count(p) from Post p
            where p.status = :status
              and (:tag is null or p.id in (select pt.id from Post pt join pt.tags t where t.name = :tag))
              and (:q is null or lower(p.title) like lower(concat('%', :q, '%')))
            """)
    Page<Post> search(@Param("status") Post.Status status,
                      @Param("tag") String tag,
                      @Param("q") String q,
                      Pageable pageable);
}
