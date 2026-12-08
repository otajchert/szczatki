package pl.szczatki.auth;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pl.szczatki.web.ApiException;

@Service
public class PasswordService {

	private static final Logger log = LoggerFactory.getLogger(PasswordService.class);

	private static final String MAIL_TEXT = """
			Cześć,

			ktoś (prawdopodobnie Ty) poprosił o ustawienie hasła do panelu strony Kolektywu Szczątki.

			Ustaw hasło, klikając w link:
			%s

			Link działa przez 60 minut i można go użyć tylko raz.

			Jeśli to nie Ty, zignoruj tę wiadomość – Twoje hasło się nie zmieni.
			""";

	private final SecureRandom random = new SecureRandom();
	private final AdminUserRepository admins;
	private final PasswordResetTokenRepository tokens;
	private final Passwords passwords;
	private final LoginService logins;
	private final JavaMailSender mail;
	private final Clock clock;

	@Value("${app.reset-link.valid-time}")
	private Duration linkValidTime;
	@Value("${app.reset-link.max-per-hour}")
	private int maxPerHour;
	@Value("${app.site-base-url}")
	private String siteBaseUrl;
	@Value("${app.admin-path}")
	private String adminPath;
	@Value("${app.mail-from}")
	private String mailFrom;

	public PasswordService(AdminUserRepository admins, PasswordResetTokenRepository tokens, Passwords passwords,
			LoginService logins, JavaMailSender mail, Clock clock) {
		this.admins = admins;
		this.tokens = tokens;
		this.passwords = passwords;
		this.logins = logins;
		this.mail = mail;
		this.clock = clock;
	}

	// in the background, so response time says nothing about the email
	@Async
	public void forgot(String email) {
		AdminUser admin = admins.findByEmail(email).filter(AdminUser::isActive).orElse(null);
		if (admin == null) {
			return;
		}
		Instant now = clock.instant();
		if (tokens.countByAdminIdAndCreatedAtAfter(admin.getId(), now.minus(Duration.ofHours(1))) >= maxPerHour) {
			log.info("Password link not sent (hourly limit): {}", email);
			return;
		}

		byte[] bytes = new byte[32];
		random.nextBytes(bytes);
		String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
		tokens.useUpAll(admin.getId(), now);
		tokens.save(new PasswordResetToken(Passwords.sha256(token), admin.getId(), now, now.plus(linkValidTime)));

		SimpleMailMessage msg = new SimpleMailMessage();
		msg.setFrom(mailFrom);
		msg.setTo(email);
		msg.setSubject("Szczątki – ustaw hasło do panelu");
		msg.setText(MAIL_TEXT.formatted(siteBaseUrl.replaceAll("/+$", "") + "/" + adminPath + "/ustaw-haslo#token=" + token));
		try {
			mail.send(msg);
			log.info("Password link sent: {}", email);
		} catch (MailException e) {
			// no token or link in the log
			log.error("Password link email to {} failed: {}", email, e.getMostSpecificCause().toString());
		}
	}

	@Transactional
	public void reset(String token, String password) {
		PasswordResetToken t = tokens.findByTokenHash(Passwords.sha256(token)).orElse(null);
		Instant now = clock.instant();
		if (t == null || t.getUsedAt() != null || !now.isBefore(t.getExpiresAt())) {
			throw new ApiException(400, "INVALID_OR_EXPIRED_TOKEN");
		}
		AdminUser admin = admins.findById(t.getAdminId()).orElseThrow();
		if (!admin.isActive()) {
			throw new ApiException(400, "INVALID_OR_EXPIRED_TOKEN");
		}
		if (!Passwords.strongEnough(password, admin.getEmail())) {
			throw new ApiException(400, "WEAK_PASSWORD");
		}
		admin.setPasswordHash(passwords.hash(password));
		admin.setFailedAttempts(0);
		admin.setLockedUntil(null);
		t.setUsedAt(now);
		log.info("Password set: {}", admin.getEmail());
	}

	// keep the failed attempt even though we throw
	@Transactional(noRollbackFor = ApiException.class)
	public void change(String email, String currentPassword, String newPassword) {
		AdminUser admin = admins.findByEmail(email).orElseThrow();
		if (admin.getPasswordHash() == null || !passwords.matches(currentPassword, admin.getPasswordHash())) {
			logins.failed(admin);
			throw new ApiException(400, "WRONG_PASSWORD");
		}
		if (!Passwords.strongEnough(newPassword, email)) {
			throw new ApiException(400, "WEAK_PASSWORD");
		}
		admin.setPasswordHash(passwords.hash(newPassword));
		log.info("Password changed: {}", email);
	}
}
