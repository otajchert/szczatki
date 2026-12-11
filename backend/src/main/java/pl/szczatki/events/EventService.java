package pl.szczatki.events;

import static pl.szczatki.works.WorkService.clean;
import static pl.szczatki.works.WorkService.tooLong;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pl.szczatki.events.Event.Status;
import pl.szczatki.events.EventJson.AdminEvent;
import pl.szczatki.events.EventJson.AdminItem;
import pl.szczatki.events.EventJson.Detail;
import pl.szczatki.events.EventJson.Form;
import pl.szczatki.events.EventJson.Link;
import pl.szczatki.events.EventJson.Lists;
import pl.szczatki.events.EventJson.Tile;
import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;
import pl.szczatki.media.Media;
import pl.szczatki.media.MediaRepository;
import pl.szczatki.web.ApiException;
import pl.szczatki.works.Slugs;
import pl.szczatki.works.WorkService;

@Service
public class EventService {

	private static final Comparator<Event> BY_START = Comparator.comparing(Event::getStartDate)
			.thenComparing(Event::getCreatedAt);
	private static final Comparator<Event> BY_END = Comparator.comparing(Event::lastDay).thenComparing(BY_START);

	private final EventRepository events;
	private final WorkService works;
	private final MediaRepository media;
	private final Clock clock;
	private final ZoneId zone;

	public EventService(EventRepository events, WorkService works, MediaRepository media, Clock clock,
			ZoneId businessZone) {
		this.events = events;
		this.works = works;
		this.media = media;
		this.clock = clock;
		this.zone = businessZone;
	}

	public record Ordered(List<Event> current, List<Event> past) {

		public List<Event> all() {
			return Stream.concat(current.stream(), past.stream()).toList();
		}
	}

	// the order of events everywhere: ongoing and upcoming by start, earliest first (so ongoing on top),
	// then past, latest ended first
	public static Ordered ordered(Collection<Event> all, LocalDate today) {
		List<Event> current = all.stream().filter(e -> e.status(today) != Status.PAST).sorted(BY_START).toList();
		List<Event> past = all.stream().filter(e -> e.status(today) == Status.PAST).sorted(BY_END.reversed()).toList();
		return new Ordered(current, past);
	}

	// work page links, same order as everywhere
	public static List<Link> links(Collection<Event> list, LocalDate today) {
		return ordered(list, today).all().stream()
				.map(e -> new Link(e.getSlug(), e.getTitlePl(), e.getTitleEn(), e.status(today))).toList();
	}

	// public

	@Transactional(readOnly = true)
	public Lists lists() {
		LocalDate today = today();
		Ordered o = ordered(events.findAll(), today);
		return new Lists(tiles(o.current(), today), tiles(o.past(), today));
	}

	// ongoing -> next upcoming -> latest past -> none
	@Transactional(readOnly = true)
	// home: the ongoing one that opened last, else the next upcoming, else the last past
	public Tile featured() {
		LocalDate today = today();
		Ordered o = ordered(events.findAll(), today);
		Event first = o.current().stream().filter(e -> e.status(today) == Status.ONGOING).max(BY_START)
				.orElse(!o.current().isEmpty() ? o.current().get(0) : o.past().isEmpty() ? null : o.past().get(0));
		return first == null ? null : tiles(List.of(first), today).get(0);
	}

	@Transactional(readOnly = true)
	public Detail detail(String slug) {
		Event e = events.findBySlug(slug).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
		Tile t = tiles(List.of(e), today()).get(0);
		return new Detail(t.slug(), t.titlePl(), t.titleEn(), t.startDate(), t.endDate(), t.timeInfo(), t.venueName(),
				t.status(), t.poster(), e.getDescriptionPl(), e.getDescriptionEn(), e.getVenueAddress(),
				e.getExternalUrl(), works.tilesForEvent(e.getId()));
	}

	// admin

	@Transactional(readOnly = true)
	public List<AdminItem> adminList() {
		LocalDate today = today();
		List<Event> all = ordered(events.findAll(), today).all();
		Map<UUID, Media> posters = posters(all);
		Map<UUID, Long> counts = works.countPerEvent();
		return all.stream().map(e -> {
			Media poster = posters.get(e.getPosterMediaId());
			return new AdminItem(e.getId(), e.getSlug(), e.getTitlePl(), e.getTitleEn(), e.getStartDate(),
					e.getEndDate(), e.status(today), poster == null ? null : Images.url(poster.getId(), 400),
					counts.getOrDefault(e.getId(), 0L),
					WorkService.missing(e.getTitlePl(), e.getDescriptionPl(), e.getTitleEn(), e.getDescriptionEn()),
					WorkService.missing(e.getTitleEn(), e.getDescriptionEn(), e.getTitlePl(), e.getDescriptionPl()));
		}).toList();
	}

	@Transactional(readOnly = true)
	public AdminEvent adminGet(UUID id) {
		return adminView(find(id));
	}

	public void mustExist(UUID id) {
		if (!events.existsById(id)) {
			throw new ApiException(404, "NOT_FOUND");
		}
	}

	@Transactional
	public AdminEvent create(Form form) {
		Event e = new Event();
		fill(e, form);
		// once, never changes
		String base = Slugs.of(e.getTitlePl() != null ? e.getTitlePl() : e.getTitleEn(), "wydarzenie");
		String slug = base;
		for (int i = 2; events.existsBySlug(slug); i++) {
			slug = base + "-" + i;
		}
		e.setSlug(slug);
		events.save(e);
		return adminView(e);
	}

	@Transactional
	public AdminEvent update(UUID id, Form form) {
		Event e = find(id);
		fill(e, form);
		return adminView(e);
	}

	// works stay, links go with the event (db cascade). returns the poster file to delete or null
	@Transactional
	public String delete(UUID id) {
		Event e = find(id);
		Media poster = e.getPosterMediaId() == null ? null : media.findById(e.getPosterMediaId()).orElse(null);
		events.delete(e);
		if (poster == null) {
			return null;
		}
		media.delete(poster);
		return poster.getOriginalFile();
	}

	public record NewPoster(ImageView image, String oldFile) {
	}

	@Transactional
	public NewPoster setPoster(UUID id, UUID mediaId, Images.Saved saved) {
		Event e = find(id);
		String old = removePoster(e);
		Media m = media.save(new Media(mediaId, saved, Media.EVENT, id, 1));
		e.setPosterMediaId(mediaId);
		return new NewPoster(ImageView.forAdmin(m), old);
	}

	@Transactional
	public String deletePoster(UUID id) {
		return removePoster(find(id));
	}

	// helpers

	private LocalDate today() {
		return LocalDate.ofInstant(clock.instant(), zone);
	}

	private Event find(UUID id) {
		return events.findById(id).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
	}

	private String removePoster(Event e) {
		Media old = e.getPosterMediaId() == null ? null : media.findById(e.getPosterMediaId()).orElse(null);
		e.setPosterMediaId(null);
		if (old == null) {
			return null;
		}
		media.delete(old);
		return old.getOriginalFile();
	}

	private void fill(Event e, Form f) {
		String titlePl = clean(f.titlePl());
		String titleEn = clean(f.titleEn());
		String descriptionPl = clean(f.descriptionPl());
		String descriptionEn = clean(f.descriptionEn());
		LocalDate start = date(f.startDate());
		LocalDate end = date(f.endDate());
		String timeInfo = clean(f.timeInfo());
		String venueName = clean(f.venueName());
		String venueAddress = clean(f.venueAddress());
		String externalUrl = clean(f.externalUrl());

		List<String> bad = new ArrayList<>();
		if (titlePl == null && titleEn == null || tooLong(titlePl, 200) || tooLong(titleEn, 200)) {
			bad.add("title");
		}
		if (tooLong(descriptionPl, 20000) || tooLong(descriptionEn, 20000)) {
			bad.add("description");
		}
		if (start == null || start == LocalDate.MIN) {
			bad.add("startDate");
		}
		if (end == LocalDate.MIN || end != null && start != null && end.isBefore(start)) {
			bad.add("endDate");
		}
		if (tooLong(timeInfo, 100)) {
			bad.add("timeInfo");
		}
		if (tooLong(venueName, 200)) {
			bad.add("venue");
		}
		if (tooLong(venueAddress, 300)) {
			bad.add("address");
		}
		if (externalUrl != null && (tooLong(externalUrl, 500) || !externalUrl.matches("(?i)https?://\\S+"))) {
			bad.add("externalUrl");
		}
		if (!bad.isEmpty()) {
			throw new ApiException(400, "VALIDATION", bad);
		}

		e.setTitlePl(titlePl);
		e.setTitleEn(titleEn);
		e.setDescriptionPl(descriptionPl);
		e.setDescriptionEn(descriptionEn);
		e.setStartDate(start);
		e.setEndDate(end);
		e.setTimeInfo(timeInfo);
		e.setVenueName(venueName);
		e.setVenueAddress(venueAddress);
		e.setExternalUrl(externalUrl);
	}

	// "2026-03-12" -> date, empty -> null, anything else -> MIN (= wrong)
	static LocalDate date(String s) {
		s = clean(s);
		if (s == null) {
			return null;
		}
		try {
			LocalDate d = LocalDate.parse(s);
			return d.getYear() >= 1900 && d.getYear() <= 2200 ? d : LocalDate.MIN;
		} catch (DateTimeParseException ex) {
			return LocalDate.MIN;
		}
	}

	private AdminEvent adminView(Event e) {
		Media poster = e.getPosterMediaId() == null ? null : media.findById(e.getPosterMediaId()).orElse(null);
		return new AdminEvent(e.getId(), e.getSlug(), e.getTitlePl(), e.getTitleEn(), e.getDescriptionPl(),
				e.getDescriptionEn(), e.getStartDate(), e.getEndDate(), e.getTimeInfo(), e.getVenueName(),
				e.getVenueAddress(), e.getExternalUrl(), e.status(today()),
				poster == null ? null : ImageView.forAdmin(poster), works.adminLinksForEvent(e.getId()));
	}

	private List<Tile> tiles(List<Event> list, LocalDate today) {
		Map<UUID, Media> posters = posters(list);
		return list.stream().map(e -> {
			Media poster = posters.get(e.getPosterMediaId());
			return new Tile(e.getSlug(), e.getTitlePl(), e.getTitleEn(), e.getStartDate(), e.getEndDate(),
					e.getTimeInfo(), e.getVenueName(), e.status(today), poster == null ? null : ImageView.forPublic(poster));
		}).toList();
	}

	private Map<UUID, Media> posters(List<Event> list) {
		List<UUID> ids = list.stream().map(Event::getPosterMediaId).filter(Objects::nonNull).toList();
		Map<UUID, Media> map = new HashMap<>();
		media.findAllById(ids).forEach(m -> map.put(m.getId(), m));
		return map;
	}
}
