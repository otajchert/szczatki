package pl.szczatki.events;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import pl.szczatki.events.Event.Status;
import pl.szczatki.media.ImageView;
import pl.szczatki.works.WorkJson;

// request / response shapes
public final class EventJson {

	private EventJson() {
	}

	// dates as "2026-03-12" strings, checked by hand
	public record Form(String titlePl, String titleEn, String descriptionPl, String descriptionEn, String startDate,
			String endDate, String timeInfo, String venueName, String venueAddress, String externalUrl) {
	}

	public record AdminItem(UUID id, String slug, String titlePl, String titleEn, LocalDate startDate,
			LocalDate endDate, Status status, String thumb, long workCount, boolean missingPl, boolean missingEn) {
	}

	public record AdminEvent(UUID id, String slug, String titlePl, String titleEn, String descriptionPl,
			String descriptionEn, LocalDate startDate, LocalDate endDate, String timeInfo, String venueName,
			String venueAddress, String externalUrl, Status status, ImageView poster, List<WorkJson.AdminLink> works) {
	}

	public record Tile(String slug, String titlePl, String titleEn, LocalDate startDate, LocalDate endDate,
			String timeInfo, String venueName, Status status, ImageView poster) {
	}

	public record Detail(String slug, String titlePl, String titleEn, LocalDate startDate, LocalDate endDate,
			String timeInfo, String venueName, Status status, ImageView poster, String descriptionPl,
			String descriptionEn, String venueAddress, String externalUrl, List<WorkJson.Tile> works) {
	}

	public record Lists(List<Tile> current, List<Tile> past) {
	}

	// on the work page
	public record Link(String slug, String titlePl, String titleEn, Status status) {
	}
}
