package pl.szczatki.works;

import java.text.Normalizer;
import java.util.Locale;

public final class Slugs {

	private Slugs() {
	}

	public static String of(String title) {
		return of(title, "praca");
	}

	// "Czerwona Rzeźba z Łodzi" -> czerwona-rzezba-z-lodzi
	public static String of(String title, String fallback) {
		// ł is a letter of its own, no accent to strip
		String s = title.toLowerCase(Locale.ROOT).replace('ł', 'l');
		s = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
		s = s.replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
		if (s.length() > 100) {
			s = s.substring(0, 100).replaceAll("-$", "");
		}
		// TODO better fallback? only for titles like "!!!"
		return s.isEmpty() ? fallback : s;
	}
}
