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

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import pl.szczatki.web.ApiException;

// files on disk, resizing with the vips command line
@Component
public class Images {

	private static final Logger log = LoggerFactory.getLogger(Images.class);

	static final int[] WIDTHS = {2000, 1200, 400};
	static final long MAX_BYTES = 25_000_000;
	static final long MAX_PIXELS = 50_000_000;
	private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n'};

	public record Saved(String originalFile, int width, int height) {
	}

	private final Path originals;
	private final Path published;

	public Images(@Value("${app.media.originals-dir}") Path originals, @Value("${app.media.public-dir}") Path published) {
		this.originals = originals;
		this.published = published;
	}

	// original as uploaded (with metadata) + upright webp versions without metadata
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
			// no exif = no field. 5-8 = stored on its side
			boolean turned = Integer.parseInt(header.getOrDefault("orientation", "1")) >= 5;

			Path biggest = published.resolve(id + "-2000.webp");
			run("vips", "thumbnail", original.toString(), biggest + "[Q=80,keep=none]", "2000",
					"--height", "10000000", "--size", "down", "--output-profile", "srgb");
			// from the 2000 one, much faster than decoding a big png again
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

	public void delete(String originalFile) {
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

	// by content, not by extension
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

	// "width: 4032" lines -> map
	static Map<String, String> header(Path file) throws IOException {
		Map<String, String> fields = new HashMap<>();
		for (String line : run("vipsheader", "-a", file.toString()).split("\n")) {
			int i = line.indexOf(": ");
			if (i > 0) {
				// first wins, text chunks further down can't fake width
				fields.putIfAbsent(line.substring(0, i), line.substring(i + 2).trim());
			}
		}
		return fields;
	}

	private static String run(String... cmd) throws IOException {
		Process p = new ProcessBuilder(cmd).redirectErrorStream(true).start();
		String out = new String(p.getInputStream().readAllBytes()).trim();
		try {
			if (p.waitFor() != 0) {
				// broken file mostly
				log.warn("{} failed: {}", cmd[0], out);
				throw new ApiException(400, "INVALID_IMAGE");
			}
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			throw new IOException(e);
		}
		return out;
	}
}
