package pl.szczatki.config;

import java.io.IOException;
import java.util.List;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.session.SessionLimit;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.session.HttpSessionEventPublisher;

@Configuration
public class SecurityConfig {

	private static final List<String> OPEN = List.of(
			"/api/admin/auth/csrf", "/api/admin/auth/login", "/api/admin/auth/forgot", "/api/admin/auth/reset");

	@Bean
	public SessionRegistry sessionRegistry() {
		return new SessionRegistryImpl();
	}

	@Bean
	public HttpSessionEventPublisher sessionEvents() {
		return new HttpSessionEventPublisher();
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http, SessionRegistry sessions) throws Exception {
		http
			.authorizeHttpRequests(auth -> auth
				.requestMatchers(OPEN.toArray(String[]::new)).permitAll()
				.requestMatchers("/api/admin/**").authenticated()
				.anyRequest().permitAll())
			.csrf(csrf -> csrf.ignoringRequestMatchers(req -> !req.getRequestURI().startsWith("/api/admin/")))
			.sessionManagement(s -> s.sessionConcurrency(c -> c
				.maximumSessions(SessionLimit.UNLIMITED)
				.sessionRegistry(sessions)
				.expiredSessionStrategy(e -> json(e.getResponse(), 401, "UNAUTHORIZED"))))
			.requestCache(c -> c.disable())
			.logout(l -> l.disable())
			// headers come from nginx
			.headers(h -> h.disable())
			.exceptionHandling(e -> e
				.authenticationEntryPoint((req, res, ex) -> json(res, 401, "UNAUTHORIZED"))
				.accessDeniedHandler((req, res, ex) -> {
					if (!(ex instanceof CsrfException)) {
						json(res, 403, "FORBIDDEN");
					} else if (OPEN.contains(req.getRequestURI()) || loggedIn()) {
						json(res, 403, "CSRF");
					} else {
						json(res, 401, "UNAUTHORIZED");
					}
				}));
		return http.build();
	}

	private static boolean loggedIn() {
		return SecurityContextHolder.getContext().getAuthentication() != null;
	}

	private static void json(HttpServletResponse res, int status, String code) throws IOException {
		res.setStatus(status);
		res.setContentType("application/json");
		res.setCharacterEncoding("UTF-8");
		res.getWriter().write("{\"error\":\"" + code + "\"}");
	}
}
