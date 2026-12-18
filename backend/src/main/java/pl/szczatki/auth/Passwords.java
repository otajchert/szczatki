package pl.szczatki.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class Passwords {

	private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder(12);

	public String hash(String password) {
		return bcrypt.encode(sha256(password));
	}

	public boolean matches(String password, String hash) {
		return bcrypt.matches(sha256(password), hash);
	}

	public static boolean strongEnough(String password, String email) {
		int length = password.codePointCount(0, password.length());
		return length >= 10 && length <= 64 && !password.equalsIgnoreCase(email);
	}

	// bcrypt max 72 bytes
	static String sha256(String text) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}
}
