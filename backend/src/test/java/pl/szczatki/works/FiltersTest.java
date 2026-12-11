package pl.szczatki.works;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import pl.szczatki.TestcontainersConfiguration;
import pl.szczatki.events.EventJson;
import pl.szczatki.events.EventService;
import pl.szczatki.media.Images;
import pl.szczatki.media.Media;
import pl.szczatki.media.MediaRepository;
import pl.szczatki.works.WorkJson.Filter;
import pl.szczatki.works.WorkJson.Filters;
import pl.szczatki.works.WorkJson.Form;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class FiltersTest {

	@Autowired
	WorkService works;

	@Autowired
	WorkRepository workRepo;

	@Autowired
	WorkTypeRepository types;

	@Autowired
	AuthorRepository authors;

	@Autowired
	MediaRepository media;

	@Autowired
	EventService events;

	@Test
	void eachFilterAndPairsGiveOnlyMatchingWorksAndListsOnlyVisibleValues() {
		WorkType obraz = type("filtr obraz");
		EventJson.AdminEvent show = event("Filtr wystawa");
		EventJson.AdminEvent hiddenShow = event("Filtr ukryta wystawa");

		visible(form("A", 1931, obraz, "Filtr Ala", show));
		visible(form("B", 1931, obraz, "Filtr Ola", null));
		visible(form("C", 1932, obraz, "Filtr Ola", show));
		// no photo, not on the site
		works.create(form("D", 1933, obraz, "Filtr Ukryta", hiddenShow));
		UUID ola = authors.findByName("Filtr Ola").orElseThrow().getId();

		assertEquals(List.of("C", "A"), titles(new Filter(show.slug(), null, null)));
		assertEquals(List.of("B", "A"), titles(new Filter(null, 1931, null)));
		assertEquals(List.of("A"), titles(new Filter(show.slug(), 1931, null)));
		assertEquals(List.of("C"), titles(new Filter(null, 1932, ola)));
		assertEquals(List.of("B"), titles(new Filter(null, 1931, ola)));
		assertEquals(List.of(), titles(new Filter(hiddenShow.slug(), null, null)));
		assertEquals(List.of(), titles(new Filter("nie-ma-takiej", null, null)));

		Filters f = works.filters();
		List<String> slugs = f.events().stream().map(e -> e.slug()).toList();
		List<String> names = f.authors().stream().map(a -> a.name()).toList();
		assertTrue(slugs.contains(show.slug()));
		assertFalse(slugs.contains(hiddenShow.slug()));
		assertTrue(f.years().containsAll(List.of(1932, 1931)));
		assertFalse(f.years().contains(1933));
		assertTrue(names.containsAll(List.of("Filtr Ala", "Filtr Ola")));
		assertFalse(names.contains("Filtr Ukryta"));
	}

	private List<String> titles(Filter filter) {
		return works.gallery(0, filter).items().stream().map(t -> t.titlePl()).toList();
	}

	// a main photo row is enough to be on the site
	private void visible(Form form) {
		UUID id = works.create(form).id();
		Media m = media.save(new Media(UUID.randomUUID(), new Images.Saved("x.jpg", 10, 10), Media.WORK, id, 1));
		Work w = workRepo.findById(id).orElseThrow();
		w.setMainMediaId(m.getId());
		workRepo.save(w);
	}

	private WorkType type(String name) {
		WorkType t = new WorkType();
		t.setNamePl(name);
		return types.save(t);
	}

	private EventJson.AdminEvent event(String title) {
		return events.create(new EventJson.Form(title, null, null, null, "2026-01-10", null, null, null, null, null));
	}

	private static Form form(String title, int year, WorkType type, String author, EventJson.AdminEvent event) {
		return new Form(title, null, null, null, year, type.getId(), List.of(author), null, null, null,
				event == null ? List.of() : List.of(event.id().toString()));
	}
}
