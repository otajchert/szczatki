package pl.szczatki.works;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import pl.szczatki.events.Event;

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

	// gallery, null filter = all
	@Query("""
			select w from Work w where w.mainMediaId is not null
			and (:year is null or w.year = :year)
			and (:event is null or w.id in (select w2.id from Work w2 join w2.events e where e.slug = :event))
			and (:author is null or w.id in (select w3.id from Work w3 join w3.authors a where a.id = :author))""")
	Slice<Work> gallery(String event, Integer year, UUID author, Pageable pageable);

	// filter values: only those with a visible work
	@Query("""
			select e from Event e where e.id in (select e2.id from Work w join w.events e2 where w.mainMediaId is not null)
			order by e.startDate desc, e.createdAt desc""")
	List<Event> eventsWithVisibleWorks();

	@Query("select distinct w.year from Work w where w.mainMediaId is not null order by w.year desc")
	List<Integer> yearsWithVisibleWorks();

	@Query("""
			select a from Author a where a.id in (select a2.id from Work w join w.authors a2 where w.mainMediaId is not null)
			order by a.name""")
	List<Author> authorsWithVisibleWorks();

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
