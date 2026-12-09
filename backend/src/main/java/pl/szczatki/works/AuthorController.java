package pl.szczatki.works;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.web.ApiException;

// authors get created through the work form, no POST here
@RestController
@RequestMapping("/api/admin/authors")
public class AuthorController {

	public record NameForm(String name) {
	}

	public record AuthorView(UUID id, String name, long workCount) {
	}

	private final AuthorRepository authors;
	private final WorkRepository works;

	public AuthorController(AuthorRepository authors, WorkRepository works) {
		this.authors = authors;
		this.works = works;
	}

	@GetMapping
	public List<AuthorView> list(@RequestParam(required = false) String q) {
		Map<UUID, Long> counts = WorkService.counts(works.countPerAuthor());
		String part = WorkService.clean(q);
		List<Author> list = part == null ? authors.findAllByOrderByName() : authors.findByNameContainingOrderByName(part);
		return list.stream().map(a -> new AuthorView(a.getId(), a.getName(), counts.getOrDefault(a.getId(), 0L)))
				.toList();
	}

	// new name shows on every work
	@PutMapping("/{id}")
	public AuthorView rename(@PathVariable UUID id, @RequestBody NameForm form) {
		Author author = find(id);
		String name = WorkService.clean(form.name());
		if (name == null || WorkService.tooLong(name, 100)) {
			throw new ApiException(400, "VALIDATION", List.of("name"));
		}
		Optional<Author> same = authors.findByName(name);
		if (same.isPresent() && !same.get().getId().equals(id)) {
			throw new ApiException(409, "AUTHOR_EXISTS");
		}
		author.setName(name);
		authors.save(author);
		return new AuthorView(id, name, works.countByAuthorsId(id));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		Author author = find(id);
		if (works.existsByAuthorsId(id)) {
			throw new ApiException(409, "AUTHOR_IN_USE");
		}
		authors.delete(author);
		return ResponseEntity.noContent().build();
	}

	private Author find(UUID id) {
		return authors.findById(id).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
	}
}
