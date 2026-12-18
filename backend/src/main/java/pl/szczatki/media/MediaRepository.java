package pl.szczatki.media;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MediaRepository extends JpaRepository<Media, UUID> {

	List<Media> findByOwnerTypeAndOwnerIdOrderBySortOrder(String ownerType, UUID ownerId);

	@Query("select coalesce(max(m.sortOrder), 0) from Media m where m.ownerType = :ownerType and m.ownerId = :ownerId")
	int maxSortOrder(String ownerType, UUID ownerId);

	@Query("select m.ownerId, count(m) from Media m where m.ownerType = :ownerType group by m.ownerId")
	List<Object[]> countPerOwner(String ownerType);

	default Media find(UUID id) {
		return id == null ? null : findById(id).orElse(null);
	}

	default String remove(UUID id) {
		Media m = find(id);
		if (m == null) {
			return null;
		}
		delete(m);
		return m.getOriginalFile();
	}
}
