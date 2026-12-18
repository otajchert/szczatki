package pl.szczatki.events;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static pl.szczatki.events.Event.Status.ONGOING;
import static pl.szczatki.events.Event.Status.PAST;
import static pl.szczatki.events.Event.Status.UPCOMING;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import pl.szczatki.TestClock;
import pl.szczatki.TestcontainersConfiguration;
import pl.szczatki.events.EventJson.AdminEvent;
import pl.szczatki.events.EventJson.Form;
import pl.szczatki.events.EventJson.Lists;
import pl.szczatki.events.EventJson.Tile;
import pl.szczatki.media.Images;
import pl.szczatki.works.WorkJson;
import pl.szczatki.works.WorkJson.AdminWork;
import pl.szczatki.works.WorkService;
import pl.szczatki.works.WorkType;
import pl.szczatki.works.WorkTypeRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Import({ TestcontainersConfiguration.class, EventsTest.ClockConfig.class })
class EventsTest {

	@TestConfiguration
	static class ClockConfig {
		@Bean
		@Primary
		TestClock testClock() {
			return new TestClock();
		}
	}

	@Autowired
	EventService events;
	@Autowired
	EventRepository eventRepo;
	@Autowired
	WorkService works;
	@Autowired
	WorkTypeRepository types;
	@Autowired
	TestClock clock;
	@Autowired
	MockMvc mvc;

	@BeforeEach
	void setUp() {
		eventRepo.deleteAll();
		clock.set(Instant.parse("2026-06-01T10:00:00Z"));
	}

	@Test
	void statusFollowsTheDateInWarsaw() {
		AdminEvent endsToday = events.create(form("Kończy się dziś", "2026-05-20", "2026-06-01"));
		AdminEvent oneDay = events.create(form("Jeden dzień", "2026-06-01", null));
		AdminEvent tomorrow = events.create(form("Jutro", "2026-06-02", null));
		AdminEvent yesterday = events.create(form("Wczoraj", "2026-05-31", ""));

		assertEquals(ONGOING, endsToday.status());
		assertEquals(ONGOING, oneDay.status());
		assertEquals(UPCOMING, tomorrow.status());
		assertEquals(PAST, yesterday.status());

		clock.set(Instant.parse("2026-06-01T22:30:00Z"));
		assertEquals(PAST, events.adminGet(endsToday.id()).status());
		assertEquals(PAST, events.adminGet(oneDay.id()).status());
		assertEquals(ONGOING, events.adminGet(tomorrow.id()).status());
	}

	@Test
	void homeBannerAndListsInTheRightOrder() {
		assertEquals(List.of(), slugs(events.featured()));

		events.create(form("Najdawniej", "2025-11-10", null));
		events.create(form("Dawno", "2026-01-10", "2026-01-20"));
		events.create(form("Niedawno", "2026-05-01", "2026-05-10"));
		events.create(form("Wczoraj", "2026-05-31", null));
		assertEquals(List.of("wczoraj", "niedawno", "dawno"), slugs(events.featured()));

		events.create(form("Za miesiąc", "2026-07-01", null));
		assertEquals(List.of("za-miesiac"), slugs(events.featured()));
		events.create(form("Za tydzień", "2026-06-08", null));
		assertEquals(List.of("za-tydzien", "za-miesiac"), slugs(events.featured()));

		events.create(form("Trwa", "2026-05-20", "2026-06-10"));
		assertEquals(List.of("trwa", "za-tydzien", "za-miesiac"), slugs(events.featured()));
		events.create(form("Za dwa dni", "2026-06-03", null));
		assertEquals(List.of("trwa", "za-dwa-dni", "za-tydzien"), slugs(events.featured()));

		Lists lists = events.lists();
		assertEquals(List.of("trwa", "za-dwa-dni", "za-tydzien", "za-miesiac"), slugs(lists.current()));
		assertEquals(List.of("wczoraj", "niedawno", "dawno", "najdawniej"), slugs(lists.past()));
	}

	@Test
	void deletingAnEventKeepsItsWorks() {
		AdminEvent event = events.create(form("Wystawa", "2026-05-01", null));
		WorkType type = new WorkType();
		type.setNamePl("obraz");
		type = types.save(type);
		AdminWork work = works.create(new WorkJson.Form("Praca", null, null, null, 2026, type.getId(),
				List.of("Anna Nowak"), null, null, null, List.of(event.id().toString())));
		assertEquals(List.of(event.id()), work.eventIds());
		assertEquals(1, events.adminGet(event.id()).works().size());

		events.delete(event.id());

		assertEquals(List.of(), works.adminGet(work.id()).eventIds());
	}

	@Test
	void newPosterReplacesTheOldOneAndGoesWithTheEvent() {
		AdminEvent event = events.create(form("Z plakatem", "2026-06-10", null));
		assertNull(events.setPoster(event.id(), UUID.randomUUID(), new Images.Saved("a.jpg", 10, 10)).oldFile());
		UUID second = UUID.randomUUID();
		assertEquals("a.jpg", events.setPoster(event.id(), second, new Images.Saved("b.jpg", 10, 10)).oldFile());
		assertEquals(second, events.adminGet(event.id()).poster().id());

		assertEquals("b.jpg", events.deletePoster(event.id()));
		assertNull(events.adminGet(event.id()).poster());
		assertNull(events.deletePoster(event.id()));

		events.setPoster(event.id(), UUID.randomUUID(), new Images.Saved("c.jpg", 10, 10));
		assertEquals("c.jpg", events.delete(event.id()));
	}

	@Test
	@WithMockUser
	void wrongDatesAndLinkAreRefused() throws Exception {
		String body = """
				{"titlePl":"bla","startDate":"2026-06-10","endDate":"2026-06-09","externalUrl":"javascript:alert(1)"}""";
		mvc.perform(post("/api/admin/events").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest())
				.andExpect(content().json("{\"error\":\"VALIDATION\",\"fields\":[\"endDate\",\"externalUrl\"]}",
						JsonCompareMode.STRICT));
	}

	private static Form form(String title, String start, String end) {
		return new Form(title, null, null, null, start, end, null, null, null, null);
	}

	private static List<String> slugs(List<Tile> list) {
		return list.stream().map(Tile::slug).toList();
	}
}
