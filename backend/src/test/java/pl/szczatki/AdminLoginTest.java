package pl.szczatki;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import pl.szczatki.auth.AdminSync;
import pl.szczatki.auth.AdminUser;
import pl.szczatki.auth.AdminUserRepository;
import pl.szczatki.auth.LoginService;
import pl.szczatki.auth.Passwords;

@SpringBootTest
@AutoConfigureMockMvc
@Import({ TestcontainersConfiguration.class, AdminLoginTest.ClockConfig.class })
class AdminLoginTest {

	@TestConfiguration
	static class ClockConfig {
		@Bean
		@Primary
		TestClock testClock() {
			return new TestClock();
		}
	}

	@Autowired
	AdminSync sync;
	@Autowired
	AdminUserRepository admins;
	@Autowired
	LoginService logins;
	@Autowired
	Passwords passwords;
	@Autowired
	TestClock clock;
	@Autowired
	MockMvc mvc;

	@Test
	void adminListCreatesDeactivatesAndReAddsWithoutPassword() {
		sync.sync(" Ala@Test.local, ola@test.local,ala@test.local, nonsense ");
		assertThat(admin("ala@test.local").isActive()).isTrue();
		assertThat(admin("ola@test.local").isActive()).isTrue();
		assertThat(admins.findByEmail("nonsense")).isEmpty();

		setPassword("ola@test.local", "ola-password-1");
		sync.sync("ala@test.local");
		assertThat(admin("ola@test.local").isActive()).isFalse();
		assertThat(logins.login("ola@test.local", "ola-password-1", "10.1.0.1")).isNull();

		sync.sync("ala@test.local,ola@test.local");
		assertThat(admin("ola@test.local").isActive()).isTrue();
		assertThat(admin("ola@test.local").getPasswordHash()).isNull();
		assertThat(logins.login("ola@test.local", "ola-password-1", "10.1.0.2")).isNull();
	}

	@Test
	void fiveWrongPasswordsLockTheAccountFor15Minutes() {
		sync.sync("lock@test.local");
		setPassword("lock@test.local", "right-password-1");

		// different ips, so only the account counts
		for (int i = 0; i < 5; i++) {
			assertThat(logins.login("lock@test.local", "wrong-password", "10.2.0." + i)).isNull();
		}
		assertThat(logins.login("lock@test.local", "right-password-1", "10.2.0.9")).isNull();

		clock.plus(Duration.ofMinutes(16));
		assertThat(logins.login("lock@test.local", "right-password-1", "10.2.0.9")).isEqualTo("lock@test.local");
	}

	@Test
	void fiveFailuresFromOneIpBlockItFor15Minutes() {
		for (int i = 0; i < 5; i++) {
			logins.login("nobody" + i + "@test.local", "whatever-123", "10.3.0.1");
		}
		assertThat(logins.ipBlocked("10.3.0.1")).isTrue();
		assertThat(logins.ipBlocked("10.3.0.2")).isFalse();

		clock.plus(Duration.ofMinutes(16));
		assertThat(logins.ipBlocked("10.3.0.1")).isFalse();
	}

	@Test
	void loginNeedsCsrfAndLogoutEndsTheSession() throws Exception {
		sync.sync("flow@test.local");
		setPassword("flow@test.local", "flow-password-1");
		String body = "{\"email\":\"Flow@test.local\",\"password\":\"flow-password-1\"}";

		mvc.perform(post("/api/admin/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.error").value("CSRF"));

		MockHttpSession session = (MockHttpSession) mvc
				.perform(post("/api/admin/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").value("flow@test.local"))
				.andReturn().getRequest().getSession(false);

		mvc.perform(get("/api/admin/auth/me").session(session))
				.andExpect(jsonPath("$.email").value("flow@test.local"));
		mvc.perform(post("/api/admin/auth/logout").session(session))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.error").value("CSRF"));
		mvc.perform(post("/api/admin/auth/logout").session(session).with(csrf()))
				.andExpect(status().isNoContent());
		mvc.perform(get("/api/admin/auth/me").session(session))
				.andExpect(status().isUnauthorized());
	}

	private AdminUser admin(String email) {
		return admins.findByEmail(email).orElseThrow();
	}

	private void setPassword(String email, String password) {
		AdminUser a = admin(email);
		a.setPasswordHash(passwords.hash(password));
		admins.save(a);
	}
}
