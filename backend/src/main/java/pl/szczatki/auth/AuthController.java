package pl.szczatki.auth;

import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.web.ApiException;

@RestController
@RequestMapping("/api/admin/auth")
public class AuthController {

	record LoginRequest(@NotBlank String email, @NotBlank String password) {
	}

	record Me(String email) {
	}

	record ForgotRequest(@NotBlank @Email @Size(max = 254) String email) {
	}

	record ResetRequest(@NotNull String token, @NotNull String password) {
	}

	record ChangePasswordRequest(@NotNull String currentPassword, @NotNull String newPassword) {
	}

	private final LoginService logins;
	private final PasswordService passwords;
	private final SessionRegistry sessions;
	private final HttpSessionSecurityContextRepository contextRepo = new HttpSessionSecurityContextRepository();

	public AuthController(LoginService logins, PasswordService passwords, SessionRegistry sessions) {
		this.logins = logins;
		this.passwords = passwords;
		this.sessions = sessions;
	}

	@GetMapping("/csrf")
	public Map<String, String> csrf(CsrfToken token) {
		return Map.of("token", token.getToken());
	}

	@PostMapping("/login")
	public Me login(@Valid @RequestBody LoginRequest body, HttpServletRequest req, HttpServletResponse res) {
		String ip = clientIp(req);
		if (logins.ipBlocked(ip)) {
			throw new ApiException(429, "TOO_MANY_ATTEMPTS");
		}
		String email = logins.login(body.email(), body.password(), ip);
		if (email == null) {
			throw new ApiException(401, "INVALID_CREDENTIALS");
		}

		req.getSession();
		req.changeSessionId();
		SecurityContext ctx = SecurityContextHolder.createEmptyContext();
		ctx.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(email, null, List.of()));
		SecurityContextHolder.setContext(ctx);
		contextRepo.saveContext(ctx, req, res);
		sessions.registerNewSession(req.getSession().getId(), email);
		return new Me(email);
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(HttpServletRequest req, HttpServletResponse res, Authentication auth) {
		new SecurityContextLogoutHandler().logout(req, res, auth);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/me")
	public Me me(Authentication auth) {
		return new Me(auth.getName());
	}

	@PostMapping("/forgot")
	public ResponseEntity<Map<String, String>> forgot(@Valid @RequestBody ForgotRequest body) {
		passwords.forgot(body.email().trim().toLowerCase());
		return ResponseEntity.accepted().body(Map.of("status", "OK"));
	}

	@PostMapping("/reset")
	public ResponseEntity<Void> reset(@Valid @RequestBody ResetRequest body) {
		endSessions(passwords.reset(body.token(), body.password()), null);
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/change-password")
	public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest body, Authentication auth,
			HttpServletRequest req) {
		passwords.change(auth.getName(), body.currentPassword(), body.newPassword());
		endSessions(auth.getName(), req.getSession().getId());
		return ResponseEntity.noContent().build();
	}

	private void endSessions(String email, String keep) {
		for (SessionInformation s : sessions.getAllSessions(email, false)) {
			if (!s.getSessionId().equals(keep)) {
				s.expireNow();
			}
		}
	}

	static String clientIp(HttpServletRequest req) {
		String ip = req.getHeader("X-Real-IP");
		return ip != null ? ip : req.getRemoteAddr();
	}
}
