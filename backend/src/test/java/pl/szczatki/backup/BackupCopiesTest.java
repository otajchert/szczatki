package pl.szczatki.backup;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import pl.szczatki.TestClock;
import pl.szczatki.backup.BackupCopies.State;

class BackupCopiesTest {

	@TempDir
	Path dir;

	TestClock clock = new TestClock();
	BackupCopies copies;

	@BeforeEach
	void setUp() {
		copies = new BackupCopies(dir, clock);
	}

	@Test
	void askingLeavesOneRequestUntilTheContainerTakesIt() throws Exception {
		assertEquals(State.NONE, copies.current().state());

		assertEquals(State.RUNNING, copies.start("admin@test.local").state());
		Path request = dir.resolve("request");
		assertEquals("admin@test.local\n", Files.readString(request));
		Files.setLastModifiedTime(request, FileTime.from(clock.instant()));

		// asking again while it runs changes nothing
		copies.start("other@test.local");
		assertEquals("admin@test.local\n", Files.readString(request));

		// nobody picked it up: the backup container is down
		clock.plus(Duration.ofMinutes(2));
		assertEquals(State.FAILED, copies.current().state());
		assertEquals(State.RUNNING, copies.start("other@test.local").state());
		assertEquals("other@test.local\n", Files.readString(request));
	}

	@Test
	void statusFromTheContainer() throws Exception {
		Files.writeString(dir.resolve("status"), "running\n");
		assertEquals(State.RUNNING, copies.current().state());

		Files.writeString(dir.resolve("status"), "failed\n");
		assertEquals(State.FAILED, copies.current().state());
		assertNull(copies.file());

		Path tar = dir.resolve("szczatki-kopia-2026-06-01_1200.tar");
		Files.writeString(tar, "bla bla");
		Files.setLastModifiedTime(tar, FileTime.from(Instant.parse("2026-06-01T10:00:00Z")));
		Files.writeString(dir.resolve("status"), "ok szczatki-kopia-2026-06-01_1200.tar\n");
		BackupCopies.Copy copy = copies.current();
		assertEquals(State.READY, copy.state());
		assertEquals("szczatki-kopia-2026-06-01_1200.tar", copy.fileName());
		assertEquals(7, copy.size());
		assertEquals(Instant.parse("2026-06-01T10:00:00Z"), copy.createdAt());
		assertEquals(tar, copies.file());
	}

	@Test
	void removedOrStrangeFileIsNoCopy() throws Exception {
		Files.writeString(dir.resolve("status"), "ok szczatki-kopia-2026-06-01_1200.tar\n");
		assertEquals(State.NONE, copies.current().state());

		Files.writeString(dir.resolve("status"), "ok ../../etc/passwd\n");
		assertEquals(State.NONE, copies.current().state());
		assertNull(copies.file());
	}
}
