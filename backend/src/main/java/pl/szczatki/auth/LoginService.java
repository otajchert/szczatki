package pl.szczatki.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoginService {

	private final AdminUserRepository admins;
	private final Passwords passwords;
	private final Clock clock;
	private final int maxAttempts;
	private final Duration lockTime;
	// unknown emails take as long as real ones
	private final String dummyHash;

	// in memory, restart clears them
	private final Map<String, List<Instant>> ipFails = new HashMap<>();
	private final Map<String, Instant> ipBlocked = new HashMap<>();

	public LoginService(AdminUserRepository admins, Passwords passwords, Clock clock,
			@Value("${app.login.max-attempts}") int maxAttempts,
			@Value("${app.login.lock-time}") Duration lockTime) {
		this.admins = admins;
		this.passwords = passwords;
		this.clock = clock;
		this.maxAttempts = maxAttempts;
		this.lockTime = lockTime;
		this.dummyHash = passwords.hash("dummy-password");
	}

	// email if ok, null if not
	@Transactional
	public String login(String email, String password, String ip) {
		AdminUser admin = admins.findByEmail(email.trim().toLowerCase()).orElse(null);
		boolean ok = false;
		if (admin == null || !admin.isActive() || admin.getPasswordHash() == null || locked(admin)) {
			passwords.matches(password, dummyHash);
		} else if (passwords.matches(password, admin.getPasswordHash())) {
			ok = true;
			admin.setFailedAttempts(0);
			admin.setLockedUntil(null);
		} else {
			failed(admin);
		}
		ipResult(ip, ok);
		return ok ? admin.getEmail() : null;
	}

	public boolean locked(AdminUser admin) {
		return admin.getLockedUntil() != null && clock.instant().isBefore(admin.getLockedUntil());
	}

	// also for a wrong current password in change-password
	public void failed(AdminUser admin) {
		admin.setFailedAttempts(admin.getFailedAttempts() + 1);
		if (admin.getFailedAttempts() >= maxAttempts) {
			admin.setFailedAttempts(0);
			admin.setLockedUntil(clock.instant().plus(lockTime));
		}
	}

	public synchronized boolean ipBlocked(String ip) {
		Instant until = ipBlocked.get(ip);
		return until != null && clock.instant().isBefore(until);
	}

	private synchronized void ipResult(String ip, boolean ok) {
		if (ok) {
			ipFails.remove(ip);
			return;
		}
		Instant now = clock.instant();
		ipBlocked.values().removeIf(until -> !now.isBefore(until));
		List<Instant> fails = ipFails.computeIfAbsent(ip, k -> new ArrayList<>());
		fails.removeIf(t -> !t.isAfter(now.minus(lockTime)));
		fails.add(now);
		if (fails.size() >= maxAttempts) {
			ipFails.remove(ip);
			ipBlocked.put(ip, now.plus(lockTime));
		}
	}
}
