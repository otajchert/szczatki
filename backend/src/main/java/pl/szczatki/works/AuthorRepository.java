package pl.szczatki.works;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

// name compare ignores case through the db collation
public interface AuthorRepository extends JpaRepository<Author, UUID> {

	Optional<Author> findByName(String name);

	List<Author> findByNameContainingOrderByName(String part);

	List<Author> findAllByOrderByName();
}
