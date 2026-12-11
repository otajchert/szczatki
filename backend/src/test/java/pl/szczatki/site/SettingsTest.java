package pl.szczatki.site;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;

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
import pl.szczatki.site.SiteService.Settings;
import pl.szczatki.site.SiteSettings.Social;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class SettingsTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	SiteService site;

	@Test
	void savedTrimmedWithoutEmptyLinkRowsInTheirOrder() {
		Settings saved = site.saveSettings(new Settings(" ul. Kępna 15\nWarszawa ", "kolektyw@example.com",
				List.of(new Social("Instagram", "https://instagram.com/x"), new Social(" ", ""),
						new Social(null, "http://facebook.com/x")),
				"bla bla", null));

		assertEquals("ul. Kępna 15\nWarszawa", saved.address());
		assertEquals(List.of(new Social("Instagram", "https://instagram.com/x"), new Social(null, "http://facebook.com/x")),
				site.settings().socials());
	}

	@Test
	@WithMockUser
	void badEmailLinkAndTooManyLinksAreRefused() throws Exception {
		send("{\"email\":\"nie-email\",\"socials\":[{\"label\":\"FB\",\"url\":\"facebook.com/x\"}]}",
				"[\"email\",\"socials\"]");

		List<String> nine = new ArrayList<>();
		for (int i = 0; i < 9; i++) {
			nine.add("{\"label\":\"" + i + "\",\"url\":\"https://example.com/" + i + "\"}");
		}
		send("{\"socials\":[" + String.join(",", nine) + "]}", "[\"socials\"]");
	}

	private void send(String body, String fields) throws Exception {
		mvc.perform(put("/api/admin/settings").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest())
				.andExpect(content().json("{\"error\":\"VALIDATION\",\"fields\":" + fields + "}", JsonCompareMode.STRICT));
	}
}
