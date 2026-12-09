package pl.szczatki.works;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.web.ApiException;
import pl.szczatki.works.WorkJson.Detail;
import pl.szczatki.works.WorkJson.Gallery;
import pl.szczatki.works.WorkJson.Home;

@RestController
@RequestMapping("/api")
public class PublicController {

	private final WorkService works;

	public PublicController(WorkService works) {
		this.works = works;
	}

	@GetMapping("/home")
	public Home home() {
		return new Home(works.recent());
	}

	@GetMapping("/works")
	public Gallery gallery(@RequestParam(defaultValue = "0") int page) {
		if (page < 0) {
			throw new ApiException(400, "VALIDATION");
		}
		return works.gallery(page);
	}

	@GetMapping("/works/{slug}")
	public Detail work(@PathVariable String slug) {
		return works.detail(slug);
	}
}
