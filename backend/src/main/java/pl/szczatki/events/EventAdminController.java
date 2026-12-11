package pl.szczatki.events;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import pl.szczatki.events.EventJson.AdminEvent;
import pl.szczatki.events.EventJson.AdminItem;
import pl.szczatki.events.EventJson.Form;
import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;

@RestController
@RequestMapping("/api/admin/events")
public class EventAdminController {

	private final EventService events;
	private final Images images;

	public EventAdminController(EventService events, Images images) {
		this.events = events;
		this.images = images;
	}

	@GetMapping
	public List<AdminItem> list() {
		return events.adminList();
	}

	@GetMapping("/{id}")
	public AdminEvent get(@PathVariable UUID id) {
		return events.adminGet(id);
	}

	@PostMapping
	public ResponseEntity<AdminEvent> create(@RequestBody Form form) {
		return ResponseEntity.status(201).body(events.create(form));
	}

	@PutMapping("/{id}")
	public AdminEvent update(@PathVariable UUID id, @RequestBody Form form) {
		return events.update(id, form);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		deleteFile(events.delete(id));
		return ResponseEntity.noContent().build();
	}

	// replaces the old poster
	@PostMapping("/{id}/poster")
	public ResponseEntity<ImageView> poster(@PathVariable UUID id, @RequestParam MultipartFile file) throws IOException {
		events.mustExist(id);
		UUID imageId = UUID.randomUUID();
		Images.Saved saved = images.save(imageId, file);
		EventService.NewPoster result;
		try {
			result = events.setPoster(id, imageId, saved);
		} catch (RuntimeException e) {
			images.delete(saved.originalFile());
			throw e;
		}
		deleteFile(result.oldFile());
		return ResponseEntity.status(201).body(result.image());
	}

	@DeleteMapping("/{id}/poster")
	public ResponseEntity<Void> deletePoster(@PathVariable UUID id) {
		deleteFile(events.deletePoster(id));
		return ResponseEntity.noContent().build();
	}

	private void deleteFile(String originalFile) {
		if (originalFile != null) {
			images.delete(originalFile);
		}
	}
}
