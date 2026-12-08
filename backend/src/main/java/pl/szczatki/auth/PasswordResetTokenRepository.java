package pl.szczatki.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

	Optional<PasswordResetToken> findByTokenHash(String tokenHash);

	long countByAdminIdAndCreatedAtAfter(UUID adminId, Instant after);

	@Transactional
	@Modifying
	@Query("update PasswordResetToken t set t.usedAt = :now where t.adminId = :adminId and t.usedAt is null")
	int useUpAll(UUID adminId, Instant now);
}
