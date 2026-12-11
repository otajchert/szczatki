package pl.szczatki.works;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorkRepository extends JpaRepository<Work, UUID> {

	Optional<Work> findBySlug(String slug);

	boolean existsBySlug(String slug);

	boolean existsByTypeId(Long typeId);

	long countByTypeId(Long typeId);

	boolean existsByAuthorsId(UUID authorId);

	long countByAuthorsId(UUID authorId);

	List<Work> findAllByOrderByCreatedAtDescIdDesc();

	// with photos = has a main image
	List<Work> findTop8ByMainMediaIdNotNullOrderByCreatedAtDescIdDesc();

	Slice<Work> findByMainMediaIdNotNull(Pageable pageable);

	List<Work> findByEventsId(UUID eventId, Sort sort);

	List<Work> findByEventsIdAndMainMediaIdNotNull(UUID eventId, Sort sort);

	// [event id, count]
	@Query("select e.id, count(w) from Work w join w.events e group by e.id")
	List<Object[]> countPerEvent();

	// [work id, event id], for the admin list
	@Query("select w.id, e.id from Work w join w.events e")
	List<Object[]> eventLinks();

	// [type id, count]
	@Query("select w.type.id, count(w) from Work w group by w.type.id")
	List<Object[]> countPerType();

	// [author id, count]
	@Query("select a.id, count(w) from Work w join w.authors a group by a.id")
	List<Object[]> countPerAuthor();
}
