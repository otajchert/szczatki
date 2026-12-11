package pl.szczatki.events;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, UUID> {

	Optional<Event> findBySlug(String slug);

	boolean existsBySlug(String slug);
}
