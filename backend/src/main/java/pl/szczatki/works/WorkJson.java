package pl.szczatki.works;

import java.util.List;
import java.util.UUID;

import pl.szczatki.events.Event;
import pl.szczatki.events.EventJson;
import pl.szczatki.media.ImageView;

// request / response shapes
public final class WorkJson {

	private WorkJson() {
	}

	// eventIds null = links stay as they are
	public record Form(String titlePl, String titleEn, String descriptionPl, String descriptionEn, Integer year,
			Long typeId, List<String> authors, String techniquePl, String techniqueEn, String dimensions,
			List<String> eventIds) {
	}

	public record AdminItem(UUID id, String slug, String titlePl, String titleEn, int year, long imageCount,
			String thumb, Long typeId, List<UUID> eventIds, boolean missingPl, boolean missingEn) {
	}

	public record AdminWork(UUID id, String slug, String titlePl, String titleEn, String descriptionPl,
			String descriptionEn, int year, Long typeId, List<String> authors, String techniquePl, String techniqueEn,
			String dimensions, List<ImageView> images, List<UUID> eventIds) {
	}

	// on the admin event page
	public record AdminLink(UUID id, String titlePl, String titleEn) {
	}

	public record Tile(String slug, String titlePl, String titleEn, int year, ImageView image) {
	}

	public record Detail(String slug, String titlePl, String titleEn, String descriptionPl, String descriptionEn,
			int year, List<String> authors, String techniquePl, String techniqueEn, String dimensions,
			List<ImageView> images, List<EventJson.Link> events) {
	}

	public record Gallery(List<Tile> items, int page, boolean hasMore) {
	}

	// gallery filter, null = all
	public record Filter(String event, Integer year, UUID author) {
	}

	public record Filters(List<EventOption> events, List<Integer> years, List<AuthorOption> authors) {
	}

	// status: past ones go under "Archiwum" in the dropdown
	public record EventOption(String slug, String titlePl, String titleEn, Event.Status status) {
	}

	public record AuthorOption(UUID id, String name) {
	}

	public record Home(List<EventJson.Tile> featuredEvents, List<Tile> recentWorks) {
	}
}
