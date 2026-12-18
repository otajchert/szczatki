package pl.szczatki;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import pl.szczatki.auth.AdminSync;
import pl.szczatki.auth.AdminUser;
import pl.szczatki.auth.AdminUserRepository;
import pl.szczatki.auth.LoginService;
import pl.szczatki.auth.PasswordService;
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
	@Autowired
	PasswordService resets;
	@MockitoBean
	JavaMailSender mail;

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

	@Test
	void newPasswordLogsOutTheOtherSessions() throws Exception {
		sync.sync("two@test.local");
		setPassword("two@test.local", "first-password-1");
		MockHttpSession laptop = login("two@test.local", "first-password-1");
		MockHttpSession phone = login("two@test.local", "first-password-1");

		mvc.perform(post("/api/admin/auth/change-password").session(laptop).with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"currentPassword\":\"first-password-1\",\"newPassword\":\"second-password-1\"}"))
				.andExpect(status().isNoContent());
		mvc.perform(get("/api/admin/auth/me").session(phone))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
		mvc.perform(get("/api/admin/auth/me").session(laptop))
				.andExpect(status().isOk());

		mvc.perform(post("/api/admin/auth/reset").with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"token\":\"" + requestLink("two@test.local") + "\",\"password\":\"third-password-1\"}"))
				.andExpect(status().isNoContent());
		mvc.perform(get("/api/admin/auth/me").session(laptop))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void onlyTheNewestLinkWorksAndOnlyOnce() {
		sync.sync("reset@test.local");
		String older = requestLink("reset@test.local");
		String newest = requestLink("reset@test.local");

		assertThatThrownBy(() -> resets.reset(older, "new-password-1")).hasMessage("INVALID_OR_EXPIRED_TOKEN");
		assertThatThrownBy(() -> resets.reset(newest, "too-short")).hasMessage("WEAK_PASSWORD");
		resets.reset(newest, "new-password-1");
		assertThat(logins.login("reset@test.local", "new-password-1", "10.4.0.1")).isEqualTo("reset@test.local");

		assertThatThrownBy(() -> resets.reset(newest, "new-password-2")).hasMessage("INVALID_OR_EXPIRED_TOKEN");
	}

	@Test
	void linkExpiresAfter60Minutes() {
		sync.sync("late@test.local");
		String token = requestLink("late@test.local");
		clock.plus(Duration.ofMinutes(61));
		assertThatThrownBy(() -> resets.reset(token, "new-password-1")).hasMessage("INVALID_OR_EXPIRED_TOKEN");
	}

	@Test
	void failedEmailsDontCountForTheHourlyLimit() {
		sync.sync("down@test.local");
		doThrow(new MailSendException("smtp down")).when(mail).send(any(SimpleMailMessage.class));
		for (int i = 1; i <= 4; i++) {
			resets.forgot("down@test.local");
			verify(mail, timeout(5000).times(i)).send(any(SimpleMailMessage.class));
		}
	}

	private String requestLink(String email) {
		clearInvocations(mail);
		resets.forgot(email);
		ArgumentCaptor<SimpleMailMessage> msg = ArgumentCaptor.forClass(SimpleMailMessage.class);
		verify(mail, timeout(5000)).send(msg.capture());
		String text = msg.getValue().getText();
		return text.substring(text.indexOf("#token=") + 7).lines().findFirst().orElseThrow();
	}

	private MockHttpSession login(String email, String password) throws Exception {
		return (MockHttpSession) mvc
				.perform(post("/api/admin/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
						.content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
				.andExpect(status().isOk())
				.andReturn().getRequest().getSession(false);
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
