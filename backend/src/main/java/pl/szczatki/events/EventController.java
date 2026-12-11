package pl.szczatki.events;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.events.EventJson.Detail;
import pl.szczatki.events.EventJson.Lists;

@RestController
@RequestMapping("/api/events")
public class EventController {

	private final EventService events;

	public EventController(EventService events) {
		this.events = events;
	}

	@GetMapping
	public Lists list() {
		return events.lists();
	}

	@GetMapping("/{slug}")
	public Detail detail(@PathVariable String slug) {
		return events.detail(slug);
	}
}
