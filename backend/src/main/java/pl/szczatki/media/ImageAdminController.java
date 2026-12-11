package pl.szczatki.media;

import static pl.szczatki.works.WorkService.clean;
import static pl.szczatki.works.WorkService.tooLong;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.web.ApiException;

// photo descriptions (alt) for any photo: works, posters, about us
@RestController
@RequestMapping("/api/admin/images")
public class ImageAdminController {

	public record AltForm(String altPl, String altEn) {
	}

	private final MediaRepository media;

	public ImageAdminController(MediaRepository media) {
		this.media = media;
	}

	@PutMapping("/{id}")
	public ImageView alt(@PathVariable UUID id, @RequestBody AltForm form) {
		Media m = media.findById(id).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
		String pl = clean(form.altPl());
		String en = clean(form.altEn());
		if (tooLong(pl, 300) || tooLong(en, 300)) {
			throw new ApiException(400, "VALIDATION", List.of("alt"));
		}
		m.setAltPl(pl);
		m.setAltEn(en);
		return ImageView.forAdmin(media.save(m));
	}
}
