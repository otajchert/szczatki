package pl.szczatki.backup;

import java.nio.file.Path;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.backup.BackupCopies.Copy;
import pl.szczatki.web.ApiException;

@RestController
@RequestMapping("/api/admin/backup")
public class BackupController {

	private static final Logger log = LoggerFactory.getLogger(BackupController.class);

	private final BackupCopies copies;

	public BackupController(BackupCopies copies) {
		this.copies = copies;
	}

	@GetMapping
	public Copy current() {
		return copies.current();
	}

	@PostMapping
	public ResponseEntity<Copy> start(Authentication auth) {
		Copy copy = copies.start(auth.getName());
		log.info("Backup copy asked for by {}", auth.getName());
		return ResponseEntity.status(202).body(copy);
	}

	// can be GBs: streamed from the file, resumable (Range)
	@GetMapping("/file")
	public ResponseEntity<Resource> file(Authentication auth) {
		Path file = copies.file();
		if (file == null) {
			throw new ApiException(404, "NOT_FOUND");
		}
		String name = file.getFileName().toString();
		log.info("Backup copy {} downloaded by {}", name, auth.getName());
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType("application/x-tar"))
				.header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
				.body(new FileSystemResource(file));
	}
}
