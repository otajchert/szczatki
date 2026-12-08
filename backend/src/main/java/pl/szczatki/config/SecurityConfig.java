package pl.szczatki.config;

import java.io.IOException;
import java.util.List;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfException;

@Configuration
public class SecurityConfig {

	// no login needed
	private static final List<String> OPEN = List.of(
			"/api/admin/auth/csrf", "/api/admin/auth/login", "/api/admin/auth/forgot", "/api/admin/auth/reset");

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
			.authorizeHttpRequests(auth -> auth
				.requestMatchers(OPEN.toArray(String[]::new)).permitAll()
				.requestMatchers("/api/admin/**").authenticated()
				.anyRequest().permitAll())
			// token in the session, sent back in X-CSRF-TOKEN
			.csrf(csrf -> csrf.ignoringRequestMatchers(req -> !req.getRequestURI().startsWith("/api/admin/")))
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
						// no session -> 401 first, csrf doesn't matter yet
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
