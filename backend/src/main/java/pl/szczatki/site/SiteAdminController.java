package pl.szczatki.site;

import java.io.IOException;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;
import pl.szczatki.site.SiteService.PageForm;
import pl.szczatki.site.SiteService.PageView;
import pl.szczatki.site.SiteService.Settings;

@RestController
@RequestMapping("/api/admin")
public class SiteAdminController {

	private final SiteService site;
	private final Images images;

	public SiteAdminController(SiteService site, Images images) {
		this.site = site;
		this.images = images;
	}

	@GetMapping("/pages/about")
	public PageView about() {
		return site.about(true);
	}

	@PutMapping("/pages/about")
	public PageView saveAbout(@RequestBody PageForm form) {
		return site.saveAbout(form);
	}

	@PostMapping("/pages/about/photo")
	public ResponseEntity<ImageView> photo(@RequestParam MultipartFile file) throws IOException {
		UUID imageId = UUID.randomUUID();
		Images.Saved saved = images.save(imageId, file);
		SiteService.NewPhoto result;
		try {
			result = site.setPhoto(imageId, saved);
		} catch (RuntimeException e) {
			images.delete(saved.originalFile());
			throw e;
		}
		if (result.oldFile() != null) {
			images.delete(result.oldFile());
		}
		return ResponseEntity.status(201).body(result.image());
	}

	@DeleteMapping("/pages/about/photo")
	public ResponseEntity<Void> deletePhoto() {
		String file = site.deletePhoto();
		if (file != null) {
			images.delete(file);
		}
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/settings")
	public Settings settings() {
		return site.settings();
	}

	@PutMapping("/settings")
	public Settings saveSettings(@RequestBody Settings form) {
		return site.saveSettings(form);
	}
}
