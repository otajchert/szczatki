package pl.szczatki.works;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pl.szczatki.events.Event;
import pl.szczatki.events.EventRepository;
import pl.szczatki.events.EventService;
import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;
import pl.szczatki.media.Media;
import pl.szczatki.media.MediaRepository;
import pl.szczatki.web.ApiException;
import pl.szczatki.works.WorkJson.AdminItem;
import pl.szczatki.works.WorkJson.AdminLink;
import pl.szczatki.works.WorkJson.AdminWork;
import pl.szczatki.works.WorkJson.Detail;
import pl.szczatki.works.WorkJson.AuthorOption;
import pl.szczatki.works.WorkJson.EventOption;
import pl.szczatki.works.WorkJson.Filter;
import pl.szczatki.works.WorkJson.Filters;
import pl.szczatki.works.WorkJson.Form;
import pl.szczatki.works.WorkJson.Gallery;
import pl.szczatki.works.WorkJson.Tile;

@Service
public class WorkService {

	private static final Sort GALLERY_ORDER = Sort.by(Sort.Order.desc("year"), Sort.Order.desc("createdAt"),
			Sort.Order.desc("id"));

	private final WorkRepository works;
	private final WorkTypeRepository types;
	private final AuthorRepository authors;
	private final MediaRepository media;
	private final EventRepository events;
	private final Clock clock;
	private final ZoneId zone;

	public WorkService(WorkRepository works, WorkTypeRepository types, AuthorRepository authors,
			MediaRepository media, EventRepository events, Clock clock, ZoneId businessZone) {
		this.works = works;
		this.types = types;
		this.authors = authors;
		this.media = media;
		this.events = events;
		this.clock = clock;
		this.zone = businessZone;
	}

	// admin

	@Transactional(readOnly = true)
	public List<AdminItem> adminList() {
		List<Work> all = works.findAllByOrderByCreatedAtDescIdDesc();
		Map<UUID, Long> counts = counts(media.countPerOwner(Media.WORK));
		Map<UUID, Media> mains = mainImages(all);
		Map<UUID, List<UUID>> linked = new HashMap<>();
		for (Object[] row : works.eventLinks()) {
			linked.computeIfAbsent((UUID) row[0], k -> new ArrayList<>()).add((UUID) row[1]);
		}
		return all.stream().map(w -> {
			Media main = mains.get(w.getMainMediaId());
			return new AdminItem(w.getId(), w.getSlug(), w.getTitlePl(), w.getTitleEn(), w.getYear(),
					counts.getOrDefault(w.getId(), 0L), main == null ? null : Images.url(main.getId(), 400),
					w.getType().getId(), linked.getOrDefault(w.getId(), List.of()),
					missing(w.getTitlePl(), w.getDescriptionPl(), w.getTitleEn(), w.getDescriptionEn()),
					missing(w.getTitleEn(), w.getDescriptionEn(), w.getTitlePl(), w.getDescriptionPl()));
		}).toList();
	}

	@Transactional(readOnly = true)
	public AdminWork adminGet(UUID id) {
		return adminView(find(id));
	}

	public void mustExist(UUID id) {
		if (!works.existsById(id)) {
			throw new ApiException(404, "NOT_FOUND");
		}
	}

	@Transactional
	public AdminWork create(Form form) {
		Work work = new Work();
		fill(work, form);
		// once, never changes
		String title = work.getTitlePl() != null ? work.getTitlePl() : work.getTitleEn();
		String base = Slugs.of(title);
		String slug = base;
		for (int i = 2; works.existsBySlug(slug); i++) {
			slug = base + "-" + i;
		}
		work.setSlug(slug);
		works.save(work);
		return adminView(work);
	}

	@Transactional
	public AdminWork update(UUID id, Form form) {
		Work work = find(id);
		fill(work, form);
		return adminView(work);
	}

	// returns the original files to delete after commit
	@Transactional
	public List<String> delete(UUID id) {
		Work work = find(id);
		List<Media> images = media.findByOwnerTypeAndOwnerIdOrderBySortOrder(Media.WORK, id);
		works.delete(work);
		media.deleteAll(images);
		return images.stream().map(Media::getOriginalFile).toList();
	}

	@Transactional
	public ImageView addImage(UUID workId, UUID mediaId, Images.Saved saved) {
		Work work = find(workId);
		int order = media.maxSortOrder(Media.WORK, workId) + 1;
		Media m = media.save(new Media(mediaId, saved, Media.WORK, workId, order));
		// first photo = main
		if (work.getMainMediaId() == null) {
			work.setMainMediaId(mediaId);
		}
		return ImageView.forAdmin(m, mediaId.equals(work.getMainMediaId()));
	}

	@Transactional
	public void setMain(UUID workId, UUID imageId) {
		Work work = find(workId);
		image(workId, imageId);
		work.setMainMediaId(imageId);
	}

	@Transactional
	public String deleteImage(UUID workId, UUID imageId) {
		Work work = find(workId);
		Media m = image(workId, imageId);
		if (imageId.equals(work.getMainMediaId())) {
			// next in upload order
			UUID next = media.findByOwnerTypeAndOwnerIdOrderBySortOrder(Media.WORK, workId).stream()
					.map(Media::getId).filter(id -> !id.equals(imageId)).findFirst().orElse(null);
			work.setMainMediaId(next);
		}
		media.delete(m);
		return m.getOriginalFile();
	}

	// public

	@Transactional(readOnly = true)
	public List<Tile> recent() {
		return tiles(works.findTop8ByMainMediaIdNotNullOrderByCreatedAtDescIdDesc());
	}

	@Transactional(readOnly = true)
	public Gallery gallery(int page, Filter f) {
		Slice<Work> slice = works.gallery(f.event(), f.year(), f.author(), PageRequest.of(page, 24, GALLERY_ORDER));
		return new Gallery(tiles(slice.getContent()), page, slice.hasNext());
	}

	@Transactional(readOnly = true)
	public Filters filters() {
		LocalDate today = LocalDate.ofInstant(clock.instant(), zone);
		return new Filters(
				EventService.ordered(works.eventsWithVisibleWorks(), today).all().stream()
						.map(e -> new EventOption(e.getSlug(), e.getTitlePl(), e.getTitleEn(), e.status(today))).toList(),
				works.yearsWithVisibleWorks(),
				works.authorsWithVisibleWorks().stream().map(a -> new AuthorOption(a.getId(), a.getName())).toList());
	}

	@Transactional(readOnly = true)
	public Detail detail(String slug) {
		// no photos = not on the site
		Work w = works.findBySlug(slug).filter(x -> x.getMainMediaId() != null)
				.orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
		return new Detail(w.getSlug(), w.getTitlePl(), w.getTitleEn(), w.getDescriptionPl(), w.getDescriptionEn(),
				w.getYear(), authorNames(w),
				w.getTechniquePl(), w.getTechniqueEn(), w.getDimensions(),
				imagesOf(w).stream().map(ImageView::forPublic).toList(),
				EventService.links(w.getEvents(), LocalDate.ofInstant(clock.instant(), zone)));
	}

	// for events

	// only with photos, gallery order
	@Transactional(readOnly = true)
	public List<Tile> tilesForEvent(UUID eventId) {
		return tiles(works.findByEventsIdAndMainMediaIdNotNull(eventId, GALLERY_ORDER));
	}

	@Transactional(readOnly = true)
	public List<AdminLink> adminLinksForEvent(UUID eventId) {
		return works.findByEventsId(eventId, GALLERY_ORDER).stream()
				.map(w -> new AdminLink(w.getId(), w.getTitlePl(), w.getTitleEn())).toList();
	}

	@Transactional(readOnly = true)
	public Map<UUID, Long> countPerEvent() {
		return counts(works.countPerEvent());
	}

	// helpers

	private void fill(Work work, Form f) {
		String titlePl = clean(f.titlePl());
		String titleEn = clean(f.titleEn());
		String descriptionPl = clean(f.descriptionPl());
		String descriptionEn = clean(f.descriptionEn());
		String techniquePl = clean(f.techniquePl());
		String techniqueEn = clean(f.techniqueEn());
		String dimensions = clean(f.dimensions());
		List<String> names = f.authors() == null ? List.of()
				: f.authors().stream().map(WorkService::clean).filter(Objects::nonNull).toList();
		WorkType type = f.typeId() == null ? null : types.findById(f.typeId()).orElse(null);
		int maxYear = LocalDate.now(clock.withZone(zone)).getYear() + 1;
		List<Event> linked = f.eventIds() == null ? null : eventsById(f.eventIds());

		List<String> bad = new ArrayList<>();
		if (titlePl == null && titleEn == null || tooLong(titlePl, 200) || tooLong(titleEn, 200)) {
			bad.add("title");
		}
		if (tooLong(descriptionPl, 20000) || tooLong(descriptionEn, 20000)) {
			bad.add("description");
		}
		if (tooLong(techniquePl, 200) || tooLong(techniqueEn, 200)) {
			bad.add("technique");
		}
		if (tooLong(dimensions, 100)) {
			bad.add("dimensions");
		}
		if (f.year() == null || f.year() < 1900 || f.year() > maxYear) {
			bad.add("year");
		}
		if (type == null) {
			bad.add("type");
		}
		if (names.isEmpty() || names.stream().anyMatch(n -> tooLong(n, 100))) {
			bad.add("authors");
		}
		if (linked != null && linked.size() != new HashSet<>(f.eventIds()).size()) {
			bad.add("events");
		}
		if (!bad.isEmpty()) {
			throw new ApiException(400, "VALIDATION", bad);
		}

		work.setTitlePl(titlePl);
		work.setTitleEn(titleEn);
		work.setDescriptionPl(descriptionPl);
		work.setDescriptionEn(descriptionEn);
		work.setTechniquePl(techniquePl);
		work.setTechniqueEn(techniqueEn);
		work.setDimensions(dimensions);
		work.setYear(f.year());
		work.setType(type);

		// existing name (any case) -> that author, else a new one
		List<Author> list = new ArrayList<>();
		for (String name : names) {
			Author a = authors.findByName(name).orElseGet(() -> authors.save(new Author(name)));
			if (!list.contains(a)) {
				list.add(a);
			}
		}
		work.getAuthors().clear();
		work.getAuthors().addAll(list);

		if (linked != null) {
			work.getEvents().clear();
			work.getEvents().addAll(linked);
		}
	}

	// not a uuid = not found
	private List<Event> eventsById(List<String> ids) {
		List<UUID> list = new ArrayList<>();
		for (String id : ids) {
			try {
				list.add(UUID.fromString(id));
			} catch (RuntimeException e) {
				// skip
			}
		}
		return events.findAllById(list);
	}

	private Work find(UUID id) {
		return works.findById(id).orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
	}

	private Media image(UUID workId, UUID imageId) {
		return media.findById(imageId).filter(m -> workId.equals(m.getOwnerId()))
				.orElseThrow(() -> new ApiException(404, "NOT_FOUND"));
	}

	private AdminWork adminView(Work w) {
		List<ImageView> images = imagesOf(w).stream()
				.map(m -> ImageView.forAdmin(m, m.getId().equals(w.getMainMediaId()))).toList();
		return new AdminWork(w.getId(), w.getSlug(), w.getTitlePl(), w.getTitleEn(), w.getDescriptionPl(),
				w.getDescriptionEn(), w.getYear(), w.getType().getId(), authorNames(w), w.getTechniquePl(),
				w.getTechniqueEn(), w.getDimensions(), images, w.getEvents().stream().map(Event::getId).toList());
	}

	// main first, the rest in upload order
	private List<Media> imagesOf(Work w) {
		List<Media> list = new ArrayList<>(media.findByOwnerTypeAndOwnerIdOrderBySortOrder(Media.WORK, w.getId()));
		list.sort(Comparator.comparing(m -> !m.getId().equals(w.getMainMediaId())));
		return list;
	}

	private List<Tile> tiles(List<Work> list) {
		Map<UUID, Media> mains = mainImages(list);
		return list.stream().map(w -> new Tile(w.getSlug(), w.getTitlePl(), w.getTitleEn(), w.getYear(),
				ImageView.forPublic(mains.get(w.getMainMediaId())))).toList();
	}

	private Map<UUID, Media> mainImages(List<Work> list) {
		List<UUID> ids = list.stream().map(Work::getMainMediaId).filter(Objects::nonNull).toList();
		Map<UUID, Media> map = new HashMap<>();
		media.findAllById(ids).forEach(m -> map.put(m.getId(), m));
		return map;
	}

	private static List<String> authorNames(Work w) {
		return w.getAuthors().stream().map(Author::getName).toList();
	}

	// [id, count] rows -> map
	@SuppressWarnings("unchecked")
	static <K> Map<K, Long> counts(List<Object[]> rows) {
		Map<K, Long> map = new HashMap<>();
		for (Object[] row : rows) {
			map.put((K) row[0], (Long) row[1]);
		}
		return map;
	}

	// title or description only in the other language ("brak EN" in the admin lists)
	public static boolean missing(String title, String description, String otherTitle, String otherDescription) {
		return title == null && otherTitle != null || description == null && otherDescription != null;
	}

	// trimmed, empty -> null
	public static String clean(String s) {
		if (s == null) {
			return null;
		}
		s = s.strip();
		return s.isEmpty() ? null : s;
	}

	public static boolean tooLong(String s, int max) {
		return s != null && s.codePointCount(0, s.length()) > max;
	}
}
