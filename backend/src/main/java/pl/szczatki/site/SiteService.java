package pl.szczatki.site;

import static pl.szczatki.works.WorkService.clean;
import static pl.szczatki.works.WorkService.tooLong;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pl.szczatki.media.ImageView;
import pl.szczatki.media.Images;
import pl.szczatki.media.Media;
import pl.szczatki.media.MediaRepository;
import pl.szczatki.site.SiteSettings.Social;
import pl.szczatki.web.ApiException;

@Service
public class SiteService {

	public record PageForm(String contentPl, String contentEn) {
	}

	public record PageView(String contentPl, String contentEn, ImageView photo) {
	}

	public record Settings(String address, String email, List<Social> socials, String privacyNotePl,
			String privacyNoteEn) {
	}

	private final PageRepository pages;
	private final SiteSettingsRepository settings;
	private final MediaRepository media;

	public SiteService(PageRepository pages, SiteSettingsRepository settings, MediaRepository media) {
		this.pages = pages;
		this.settings = settings;
		this.media = media;
	}

	@Transactional(readOnly = true)
	public PageView about(boolean admin) {
		Page p = aboutPage();
		Media photo = media.find(p.getPhotoMediaId());
		ImageView image = photo == null ? null : admin ? ImageView.forAdmin(photo) : ImageView.forPublic(photo);
		return new PageView(p.getContentPl(), p.getContentEn(), image);
	}

	@Transactional
	public PageView saveAbout(PageForm f) {
		String pl = clean(f.contentPl());
		String en = clean(f.contentEn());
		if (tooLong(pl, 20000) || tooLong(en, 20000)) {
			throw new ApiException(400, "VALIDATION", List.of("content"));
		}
		Page p = aboutPage();
		p.setContentPl(pl);
		p.setContentEn(en);
		return about(true);
	}

	@Transactional
	public Images.Replaced setPhoto(UUID mediaId, Images.Saved saved) {
		Page p = aboutPage();
		String old = media.remove(p.getPhotoMediaId());
		Media m = media.save(new Media(mediaId, saved, Media.PAGE, p.getId(), 1));
		p.setPhotoMediaId(mediaId);
		return new Images.Replaced(ImageView.forAdmin(m), old);
	}

	@Transactional
	public String deletePhoto() {
		Page p = aboutPage();
		String old = media.remove(p.getPhotoMediaId());
		p.setPhotoMediaId(null);
		return old;
	}

	@Transactional(readOnly = true)
	public Settings settings() {
		return view(find());
	}

	@Transactional
	public Settings saveSettings(Settings f) {
		String address = clean(f.address());
		String email = clean(f.email());
		String notePl = clean(f.privacyNotePl());
		String noteEn = clean(f.privacyNoteEn());
		List<Social> socials = new ArrayList<>();
		for (Social s : f.socials() == null ? List.<Social>of() : f.socials()) {
			String label = clean(s.label());
			String url = clean(s.url());
			if (label != null || url != null) {
				socials.add(new Social(label, url));
			}
		}

		List<String> bad = new ArrayList<>();
		if (tooLong(address, 500)) {
			bad.add("address");
		}
		if (email != null && (tooLong(email, 200) || !email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+"))) {
			bad.add("email");
		}
		if (socials.size() > 8 || socials.stream().anyMatch(SiteService::badLink)) {
			bad.add("socials");
		}
		if (tooLong(notePl, 1000) || tooLong(noteEn, 1000)) {
			bad.add("privacyNote");
		}
		if (!bad.isEmpty()) {
			throw new ApiException(400, "VALIDATION", bad);
		}

		SiteSettings s = find();
		s.setAddress(address);
		s.setEmail(email);
		s.setPrivacyNotePl(notePl);
		s.setPrivacyNoteEn(noteEn);
		s.getSocials().clear();
		s.getSocials().addAll(socials);
		return view(s);
	}

	private Page aboutPage() {
		return pages.findByPageKey(Page.ABOUT).orElseThrow();
	}

	private SiteSettings find() {
		return settings.findById(SiteSettings.ID).orElseThrow();
	}

	private static boolean badLink(Social s) {
		return tooLong(s.label(), 50) || s.url() == null || tooLong(s.url(), 500)
				|| !s.url().matches("(?i)https?://\\S+");
	}

	private static Settings view(SiteSettings s) {
		return new Settings(s.getAddress(), s.getEmail(), List.copyOf(s.getSocials()), s.getPrivacyNotePl(),
				s.getPrivacyNoteEn());
	}
}
