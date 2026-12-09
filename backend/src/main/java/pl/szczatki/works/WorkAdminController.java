package pl.szczatki.works;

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

import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;
import pl.szczatki.works.WorkJson.AdminItem;
import pl.szczatki.works.WorkJson.AdminWork;
import pl.szczatki.works.WorkJson.Form;

@RestController
@RequestMapping("/api/admin/works")
public class WorkAdminController {

	private final WorkService works;
	private final Images images;

	public WorkAdminController(WorkService works, Images images) {
		this.works = works;
		this.images = images;
	}

	@GetMapping
	public List<AdminItem> list() {
		return works.adminList();
	}

	@GetMapping("/{id}")
	public AdminWork get(@PathVariable UUID id) {
		return works.adminGet(id);
	}

	@PostMapping
	public ResponseEntity<AdminWork> create(@RequestBody Form form) {
		return ResponseEntity.status(201).body(works.create(form));
	}

	@PutMapping("/{id}")
	public AdminWork update(@PathVariable UUID id, @RequestBody Form form) {
		return works.update(id, form);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		works.delete(id).forEach(images::delete);
		return ResponseEntity.noContent().build();
	}

	// one file per request, takes a few seconds
	@PostMapping("/{id}/images")
	public ResponseEntity<ImageView> upload(@PathVariable UUID id, @RequestParam MultipartFile file) throws IOException {
		works.mustExist(id);
		UUID imageId = UUID.randomUUID();
		Images.Saved saved = images.save(imageId, file);
		try {
			return ResponseEntity.status(201).body(works.addImage(id, imageId, saved));
		} catch (RuntimeException e) {
			images.delete(saved.originalFile());
			throw e;
		}
	}

	@PutMapping("/{id}/images/{imageId}/main")
	public ResponseEntity<Void> setMain(@PathVariable UUID id, @PathVariable UUID imageId) {
		works.setMain(id, imageId);
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{id}/images/{imageId}")
	public ResponseEntity<Void> deleteImage(@PathVariable UUID id, @PathVariable UUID imageId) {
		images.delete(works.deleteImage(id, imageId));
		return ResponseEntity.noContent().build();
	}
}
