package pl.szczatki.media;

import static java.nio.charset.StandardCharsets.ISO_8859_1;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import pl.szczatki.web.ApiException;

// needs the vips command line, skipped without it (e.g. on windows)
@EnabledIf("vipsInstalled")
class ImagesTest {

	@TempDir
	Path dir;

	Path originals;
	Path published;
	Images images;

	static boolean vipsInstalled() {
		try {
			return new ProcessBuilder("vips", "--version").start().waitFor() == 0;
		} catch (Exception e) {
			return false;
		}
	}

	@BeforeEach
	void setUp() throws IOException {
		originals = Files.createDirectory(dir.resolve("originals"));
		published = Files.createDirectory(dir.resolve("public"));
		images = new Images(originals, published);
	}

	@Test
	void bigImageGetsThreeWebpVersions() throws Exception {
		UUID id = UUID.randomUUID();
		Images.Saved saved = images.save(id, png(2500, 1000));

		assertEquals(new Images.Saved(id + ".png", 2500, 1000), saved);
		assertEquals(2000, size(version(id, 2000), "width"));
		assertEquals(1200, size(version(id, 1200), "width"));
		assertEquals(400, size(version(id, 400), "width"));
		assertEquals(160, size(version(id, 400), "height"));
	}

	@Test
	void smallImageIsNeverEnlarged() throws Exception {
		UUID id = UUID.randomUUID();
		images.save(id, png(300, 200));

		for (int w : Images.WIDTHS) {
			assertEquals(300, size(version(id, w), "width"));
		}
	}

	@Test
	void phonePhotoIsTurnedUprightAndLosesItsMetadata() throws Exception {
		// 600x400 pixels, exif says "turn 90", gps + camera name
		byte[] photo = getClass().getResourceAsStream("/images/phone-portrait.jpg").readAllBytes();
		UUID id = UUID.randomUUID();
		Images.Saved saved = images.save(id, new MockMultipartFile("file", "IMG_1234.JPG", "image/jpeg", photo));

		assertEquals(400, saved.width());
		assertEquals(600, saved.height());
		for (int w : Images.WIDTHS) {
			Path file = version(id, w);
			assertEquals(400, size(file, "width"));
			assertEquals(600, size(file, "height"));
			String bytes = new String(Files.readAllBytes(file), ISO_8859_1);
			assertFalse(bytes.contains("Exif") || bytes.contains("EXIF") || bytes.contains("TestCam"));
		}
		// original untouched
		assertArrayEquals(photo, Files.readAllBytes(originals.resolve(id + ".jpg")));
	}

	@Test
	void notAnImageOrTooBigIsRefusedAndLeavesNoFiles() throws Exception {
		MockMultipartFile text = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "bla bla".getBytes());
		ApiException invalid = assertThrows(ApiException.class, () -> images.save(UUID.randomUUID(), text));
		assertEquals(400, invalid.getStatus());
		assertEquals("INVALID_IMAGE", invalid.getMessage());

		MockMultipartFile big = new MockMultipartFile("file", "big.jpg", "image/jpeg", new byte[25_000_001]);
		ApiException tooBig = assertThrows(ApiException.class, () -> images.save(UUID.randomUUID(), big));
		assertEquals(413, tooBig.getStatus());
		assertEquals("IMAGE_TOO_LARGE", tooBig.getMessage());

		try (var files = Files.list(originals)) {
			assertEquals(0, files.count());
		}
	}

	private Path version(UUID id, int width) {
		return published.resolve(id + "-" + width + ".webp");
	}

	private static int size(Path file, String field) throws IOException {
		return Integer.parseInt(Images.header(file).get(field));
	}

	private static MockMultipartFile png(int width, int height) throws IOException {
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", out);
		return new MockMultipartFile("file", "a.png", "image/png", out.toByteArray());
	}
}
