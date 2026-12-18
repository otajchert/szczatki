package pl.szczatki.web;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

	private static final Logger log = LoggerFactory.getLogger(HealthController.class);

	private final DataSource dataSource;
	private final Path originals;
	private final Path published;

	public HealthController(DataSource dataSource, @Value("${app.media.originals-dir}") Path originals,
			@Value("${app.media.public-dir}") Path published) {
		this.dataSource = dataSource;
		this.originals = originals;
		this.published = published;
	}

	@GetMapping("/api/health")
	public ResponseEntity<Map<String, String>> health() {
		// photo folders there but not ours (e.g. the user's id changed): every upload would fail
		for (Path dir : new Path[] {originals, published}) {
			if (Files.isDirectory(dir) && !Files.isWritable(dir)) {
				log.error("Health check: photo folder {} not writable", dir);
				return ResponseEntity.status(503).body(Map.of("status", "DOWN"));
			}
		}
		try (Connection c = dataSource.getConnection()) {
			if (c.isValid(2)) {
				return ResponseEntity.ok(Map.of("status", "UP"));
			}
		} catch (SQLException e) {
			log.warn("Health check: database not reachable");
		}
		return ResponseEntity.status(503).body(Map.of("status", "DOWN"));
	}
}
