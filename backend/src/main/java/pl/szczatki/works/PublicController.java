package pl.szczatki.works;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.events.EventService;
import pl.szczatki.web.ApiException;
import pl.szczatki.works.WorkJson.Detail;
import pl.szczatki.works.WorkJson.Filter;
import pl.szczatki.works.WorkJson.Filters;
import pl.szczatki.works.WorkJson.Gallery;
import pl.szczatki.works.WorkJson.Home;

@RestController
@RequestMapping("/api")
public class PublicController {

	private final WorkService works;
	private final EventService events;

	public PublicController(WorkService works, EventService events) {
		this.works = works;
		this.events = events;
	}

	@GetMapping("/home")
	public Home home() {
		return new Home(events.featured(), works.recent());
	}

	@GetMapping("/works")
	public Gallery gallery(@RequestParam(defaultValue = "0") int page, @RequestParam(required = false) String event,
			@RequestParam(required = false) String year, @RequestParam(required = false) String author) {
		if (page < 0) {
			throw new ApiException(400, "VALIDATION");
		}
		Filter filter;
		try {
			filter = new Filter(given(event), given(year) == null ? null : Integer.valueOf(year),
					given(author) == null ? null : UUID.fromString(author));
		} catch (IllegalArgumentException e) {
			// not a year / id at all: nothing matches
			return new Gallery(List.of(), page, false);
		}
		return works.gallery(page, filter);
	}

	@GetMapping("/filters")
	public Filters filters() {
		return works.filters();
	}

	@GetMapping("/works/{slug}")
	public Detail work(@PathVariable String slug) {
		return works.detail(slug);
	}

	// empty = not given
	private static String given(String s) {
		return s == null || s.isBlank() ? null : s;
	}
}
