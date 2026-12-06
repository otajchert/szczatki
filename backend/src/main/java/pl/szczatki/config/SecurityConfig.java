package pl.szczatki.config;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
			.authorizeHttpRequests(auth -> auth
				.requestMatchers("/api/admin/**").authenticated()
				.anyRequest().permitAll())
			// TODO login, sessions, csrf for /api/admin
			.csrf(csrf -> csrf.disable())
			.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.requestCache(c -> c.disable())
			// headers come from nginx
			.headers(h -> h.disable())
			.exceptionHandling(e -> e
				.authenticationEntryPoint((req, res, ex) -> json(res, 401, "UNAUTHORIZED"))
				.accessDeniedHandler((req, res, ex) -> json(res, 403, "FORBIDDEN")));
		return http.build();
	}

	private static void json(HttpServletResponse res, int status, String code) throws IOException {
		res.setStatus(status);
		res.setContentType("application/json");
		res.setCharacterEncoding("UTF-8");
		res.getWriter().write("{\"error\":\"" + code + "\"}");
	}
}
