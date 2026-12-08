package pl.szczatki.auth;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "password_reset_token")
public class PasswordResetToken {

	@Id
	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID id;

	private String tokenHash;

	@JdbcTypeCode(SqlTypes.CHAR)
	private UUID adminId;

	private Instant expiresAt;
	private Instant usedAt;
	private Instant createdAt;

	protected PasswordResetToken() {
	}

	public PasswordResetToken(String tokenHash, UUID adminId, Instant createdAt, Instant expiresAt) {
		this.id = UUID.randomUUID();
		this.tokenHash = tokenHash;
		this.adminId = adminId;
		this.createdAt = createdAt;
		this.expiresAt = expiresAt;
	}

	public UUID getAdminId() {
		return adminId;
	}

	public Instant getExpiresAt() {
		return expiresAt;
	}

	public Instant getUsedAt() {
		return usedAt;
	}

	public void setUsedAt(Instant usedAt) {
		this.usedAt = usedAt;
	}
}
