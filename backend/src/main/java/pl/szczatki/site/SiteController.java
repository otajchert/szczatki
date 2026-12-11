package pl.szczatki.site;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.szczatki.site.SiteService.PageView;
import pl.szczatki.site.SiteService.Settings;

@RestController
@RequestMapping("/api")
public class SiteController {

	private final SiteService site;

	public SiteController(SiteService site) {
		this.site = site;
	}

	@GetMapping("/pages/about")
	public PageView about() {
		return site.about(false);
	}

	@GetMapping("/settings")
	public Settings settings() {
		return site.settings();
	}
}
