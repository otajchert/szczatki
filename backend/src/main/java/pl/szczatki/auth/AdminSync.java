package pl.szczatki.auth;

import java.time.Clock;
import java.util.LinkedHashSet;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

// admin accounts = ADMIN_EMAILS, synced on every start
@Component
@Transactional
public class AdminSync implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminSync.class);

	private final AdminUserRepository admins;
	private final PasswordResetTokenRepository tokens;
	private final Clock clock;
	private final String adminEmails;

	public AdminSync(AdminUserRepository admins, PasswordResetTokenRepository tokens, Clock clock,
			@Value("${app.admin-emails}") String adminEmails) {
		this.admins = admins;
		this.tokens = tokens;
		this.clock = clock;
		this.adminEmails = adminEmails;
	}

	@Override
	public void run(ApplicationArguments args) {
		sync(adminEmails);
	}

	public void sync(String list) {
		Set<String> emails = new LinkedHashSet<>();
		for (String e : list.split(",")) {
			e = e.trim().toLowerCase();
			if (e.isEmpty()) {
				continue;
			}
			if (e.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+") && e.length() <= 254) {
				emails.add(e);
			} else {
				log.warn("ADMIN_EMAILS: skipping invalid entry '{}'", e);
			}
		}

		for (AdminUser admin : admins.findAll()) {
			boolean listed = emails.remove(admin.getEmail());
			if (listed && !admin.isActive()) {
				// back on the list -> must set a new password
				admin.setActive(true);
				admin.setPasswordHash(null);
				admin.setFailedAttempts(0);
				admin.setLockedUntil(null);
				log.info("Admin reactivated: {}", admin.getEmail());
			} else if (!listed && admin.isActive()) {
				admin.setActive(false);
				tokens.useUpAll(admin.getId(), clock.instant());
				log.info("Admin deactivated: {}", admin.getEmail());
			}
		}

		for (String email : emails) {
			admins.save(new AdminUser(email));
			log.info("Admin created: {}", email);
		}
	}
}
