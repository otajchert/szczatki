package pl.szczatki.media;

import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;

// id and isMain only for the admin
public record ImageView(@JsonInclude(Include.NON_NULL) UUID id, String w400, String w1200, String w2000, int width,
		int height, String altPl, String altEn, @JsonInclude(Include.NON_NULL) Boolean isMain) {

	public static ImageView forPublic(Media m) {
		return of(m, null, null);
	}

	// single photo (poster, about us), id for its description
	public static ImageView forAdmin(Media m) {
		return of(m, m.getId(), null);
	}

	public static ImageView forAdmin(Media m, boolean isMain) {
		return of(m, m.getId(), isMain);
	}

	private static ImageView of(Media m, UUID id, Boolean isMain) {
		return new ImageView(id, Images.url(m.getId(), 400), Images.url(m.getId(), 1200), Images.url(m.getId(), 2000),
				m.getWidth(), m.getHeight(), m.getAltPl(), m.getAltEn(), isMain);
	}
}
