package pl.szczatki.works;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import pl.szczatki.TestcontainersConfiguration;
import pl.szczatki.works.WorkJson.AdminWork;
import pl.szczatki.works.WorkJson.Form;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class WorksTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	WorkService works;

	@Autowired
	WorkTypeRepository types;

	@Autowired
	AuthorRepository authors;

	WorkType type;

	@BeforeEach
	void setUp() {
		type = new WorkType();
		type.setNamePl("obraz");
		type = types.save(type);
	}

	@Test
	void slugIsMadeOnceFromTheTitleWithNumbersForDuplicates() {
		AdminWork first = works.create(form("Czerwona Rzeźba z Łodzi", null, "Anna Nowak"));
		AdminWork second = works.create(form("Czerwona rzeźba z łodzi", "Red one", "Anna Nowak"));
		AdminWork third = works.create(form("Czerwona Rzeźba z Łodzi!", null, "Anna Nowak"));

		assertEquals("czerwona-rzezba-z-lodzi", first.slug());
		assertEquals("czerwona-rzezba-z-lodzi-2", second.slug());
		assertEquals("czerwona-rzezba-z-lodzi-3", third.slug());
		assertEquals("only-english-title", works.create(form(null, "Only English title", "Anna Nowak")).slug());

		AdminWork edited = works.update(first.id(), form("Zupełnie inna", "Something else", "Anna Nowak"));
		assertEquals("czerwona-rzezba-z-lodzi", edited.slug());
	}

	@Test
	void authorsAreMatchedIgnoringCaseAndSpacesInTheEnteredOrder() {
		works.create(form("Pierwsza", null, "Zofia Wójcik", "Piotr Lis"));
		AdminWork second = works.create(form("Druga", null, "  piotr LIS ", "Gość Spoza", "Piotr Lis", " "));

		assertEquals(List.of("Piotr Lis", "Gość Spoza"), second.authors());
		long lis = authors.findAll().stream().filter(a -> a.getName().equalsIgnoreCase("piotr lis")).count();
		assertEquals(1, lis);
	}

	@Test
	@WithMockUser
	void emptyFormSaysWhatIsMissing() throws Exception {
		mvc.perform(post("/api/admin/works").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isBadRequest())
				.andExpect(content().json("{\"error\":\"VALIDATION\",\"fields\":[\"title\",\"year\",\"type\",\"authors\"]}",
						JsonCompareMode.STRICT));
	}

	private Form form(String titlePl, String titleEn, String... names) {
		return new Form(titlePl, titleEn, null, null, 2024, type.getId(), List.of(names), null, null, null, null);
	}
}
