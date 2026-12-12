package pl.szczatki.backup;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

// one file with all backups, downloaded in the admin panel
// the backend only asks, the backup container makes it (deploy/backup/copy), in a folder both share:
//   request   asked for, the container picks it up within seconds
//   status    running | ok <file name> | failed
//   szczatki-kopia-<date>.tar   the newest copy
@Component
public class BackupCopies {

	public enum State {
		NONE, RUNNING, READY, FAILED
	}

	public record Copy(State state, String fileName, Long size, Instant createdAt) {

		static Copy of(State state) {
			return new Copy(state, null, null, null);
		}
	}

	// asked, but nobody picked it up: the backup container isn't running
	static final Duration NO_ANSWER = Duration.ofMinutes(1);

	private static final Pattern NAME = Pattern.compile("szczatki-kopia-[0-9_-]+\\.tar");

	private final Path dir;
	private final Clock clock;

	public BackupCopies(@Value("${app.backup-copies-dir}") Path dir, Clock clock) {
		this.dir = dir;
		this.clock = clock;
	}

	public Copy current() {
		try {
			Instant asked = modified(dir.resolve("request"));
			if (asked != null) {
				return Copy.of(asked.plus(NO_ANSWER).isBefore(clock.instant()) ? State.FAILED : State.RUNNING);
			}
			String status = read(dir.resolve("status"));
			if (status.equals("running")) {
				return Copy.of(State.RUNNING);
			}
			if (status.equals("failed")) {
				return Copy.of(State.FAILED);
			}
			Path file = finished(status);
			if (file == null) {
				return Copy.of(State.NONE);
			}
			return new Copy(State.READY, file.getFileName().toString(), Files.size(file), modified(file));
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	// the finished copy, null if there's none
	public Path file() {
		Copy copy = current();
		return copy.state() == State.READY ? dir.resolve(copy.fileName()) : null;
	}

	// one at a time: while one is made, asking again changes nothing
	public synchronized Copy start(String email) {
		Copy now = current();
		if (now.state() == State.RUNNING) {
			return now;
		}
		try {
			Path part = dir.resolve("request.part");
			Files.writeString(part, email + "\n");
			Files.move(part, dir.resolve("request"), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return Copy.of(State.RUNNING);
	}

	// "ok <name>" -> the file, if it's still there (old copies are removed after a day)
	private Path finished(String status) {
		if (!status.startsWith("ok ")) {
			return null;
		}
		String name = status.substring(3);
		if (!NAME.matcher(name).matches()) {
			return null;
		}
		Path file = dir.resolve(name);
		return Files.isRegularFile(file) ? file : null;
	}

	// the container may remove a file between two looks
	private static Instant modified(Path file) throws IOException {
		try {
			return Files.getLastModifiedTime(file).toInstant();
		} catch (NoSuchFileException e) {
			return null;
		}
	}

	private static String read(Path file) throws IOException {
		try {
			return Files.readString(file).trim();
		} catch (NoSuchFileException e) {
			return "";
		}
	}
}
