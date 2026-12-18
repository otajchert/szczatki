package pl.szczatki.media;

import static java.nio.charset.StandardCharsets.US_ASCII;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.function.BiFunction;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import pl.szczatki.web.ApiException;

@Component
public class Images {

	private static final Logger log = LoggerFactory.getLogger(Images.class);

	static final int[] WIDTHS = {2000, 1200, 400};
	static final long MAX_BYTES = 25_000_000;
	static final long MAX_PIXELS = 50_000_000;
	private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n'};

	public record Saved(String originalFile, int width, int height) {
	}

	public record Replaced(ImageView image, String oldFile) {
	}

	private final Path originals;
	private final Path published;

	public Images(@Value("${app.media.originals-dir}") Path originals, @Value("${app.media.public-dir}") Path published) {
		this.originals = originals;
		this.published = published;
	}

	public Saved save(UUID id, MultipartFile file) throws IOException {
		if (file.getSize() > MAX_BYTES) {
			throw new ApiException(413, "IMAGE_TOO_LARGE");
		}
		String ext;
		try (InputStream in = file.getInputStream()) {
			ext = format(in.readNBytes(12));
		}
		if (ext == null) {
			throw new ApiException(400, "INVALID_IMAGE");
		}

		long start = System.currentTimeMillis();
		String name = id + "." + ext;
		Path original = originals.resolve(name);
		file.transferTo(original);
		try {
			Map<String, String> header = header(original);
			int width = Integer.parseInt(header.get("width"));
			int height = Integer.parseInt(header.get("height"));
			if ((long) width * height > MAX_PIXELS) {
				throw new ApiException(413, "IMAGE_TOO_LARGE");
			}
			boolean turned = Integer.parseInt(header.getOrDefault("orientation", "1")) >= 5;

			Path biggest = published.resolve(id + "-2000.webp");
			run("vips", "thumbnail", original.toString(), biggest + "[Q=80,keep=none]", "2000",
					"--height", "10000000", "--size", "down", "--output-profile", "srgb");
			for (int w : new int[] {1200, 400}) {
				run("vips", "thumbnail", biggest.toString(), published.resolve(id + "-" + w + ".webp") + "[Q=80,keep=none]",
						String.valueOf(w), "--height", "10000000", "--size", "down");
			}
			log.info("Image {} ({}x{}, {} KB) done in {} ms", name, width, height, file.getSize() / 1000,
					System.currentTimeMillis() - start);
			return turned ? new Saved(name, height, width) : new Saved(name, width, height);
		} catch (IOException | RuntimeException e) {
			delete(name);
			throw e;
		}
	}

	public <T> T add(MultipartFile file, BiFunction<UUID, Saved, T> store) throws IOException {
		UUID id = UUID.randomUUID();
		Saved saved = save(id, file);
		try {
			return store.apply(id, saved);
		} catch (RuntimeException e) {
			delete(saved.originalFile());
			throw e;
		}
	}

	public ImageView replace(MultipartFile file, BiFunction<UUID, Saved, Replaced> store) throws IOException {
		Replaced result = add(file, store);
		delete(result.oldFile());
		return result.image();
	}

	public void delete(String originalFile) {
		if (originalFile == null) {
			return;
		}
		String id = originalFile.substring(0, originalFile.indexOf('.'));
		try {
			Files.deleteIfExists(originals.resolve(originalFile));
			for (int w : WIDTHS) {
				Files.deleteIfExists(published.resolve(id + "-" + w + ".webp"));
			}
		} catch (IOException e) {
			log.warn("Could not delete files of image {}", originalFile, e);
		}
	}

	public static String url(UUID id, int width) {
		return "/media/" + id + "-" + width + ".webp";
	}

	static String format(byte[] head) {
		if (head.length >= 3 && (head[0] & 0xff) == 0xff && (head[1] & 0xff) == 0xd8 && (head[2] & 0xff) == 0xff) {
			return "jpg";
		}
		if (head.length >= 8 && Arrays.equals(Arrays.copyOf(head, 8), PNG)) {
			return "png";
		}
		if (head.length >= 12 && new String(head, 0, 4, US_ASCII).equals("RIFF")
				&& new String(head, 8, 4, US_ASCII).equals("WEBP")) {
			return "webp";
		}
		return null;
	}

	static Map<String, String> header(Path file) throws IOException {
		Map<String, String> fields = new HashMap<>();
		for (String line : run("vipsheader", "-a", file.toString()).split("\n")) {
			int i = line.indexOf(": ");
			if (i > 0) {
				// first wins, png text can't fake width
				fields.putIfAbsent(line.substring(0, i), line.substring(i + 2).trim());
			}
		}
		return fields;
	}

	private static String run(String... cmd) throws IOException {
		Path out = Files.createTempFile("vips", ".txt");
		try {
			Process p = new ProcessBuilder(cmd).redirectErrorStream(true).redirectOutput(out.toFile()).start();
			if (!p.waitFor(60, TimeUnit.SECONDS)) {
				p.destroyForcibly().waitFor();
				throw new IOException(cmd[0] + " timed out");
			}
			String text = new String(Files.readAllBytes(out)).trim();
			if (p.exitValue() != 0) {
				log.warn("{} failed: {}", cmd[0], text);
				throw new ApiException(400, "INVALID_IMAGE");
			}
			return text;
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			throw new IOException(e);
		} finally {
			Files.deleteIfExists(out);
		}
	}
}
