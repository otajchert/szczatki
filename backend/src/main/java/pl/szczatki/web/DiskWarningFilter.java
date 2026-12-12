package pl.szczatki.web;

import java.io.IOException;
import java.nio.file.FileStore;
import java.nio.file.Files;
import java.nio.file.Path;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

// adding something in the admin panel while the server disk is nearly full:
// X-Disk-Used (percent) and X-Disk-Free (bytes) on the answer, the panel shows a popup
// runs after the login check, so only admins see it
@Component
public class DiskWarningFilter extends OncePerRequestFilter {

	private static final Logger log = LoggerFactory.getLogger(DiskWarningFilter.class);

	// the photos' volume lives on the server's main disk
	private final Path disk;
	private final int warnAt;

	public DiskWarningFilter(@Value("${app.media.originals-dir}") Path disk,
			@Value("${app.disk-warning-percent}") int warnAt) {
		this.disk = disk;
		this.warnAt = warnAt;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest req) {
		String uri = req.getRequestURI();
		return !"POST".equals(req.getMethod()) || !uri.startsWith("/api/admin/") || uri.startsWith("/api/admin/auth/");
	}

	@Override
	protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
			throws ServletException, IOException {
		// headers before the answer is written
		try {
			// same as "Use%" of df -h: the part linux keeps in reserve doesn't count
			FileStore store = Files.getFileStore(disk);
			long taken = store.getTotalSpace() - store.getUnallocatedSpace();
			long free = store.getUsableSpace();
			int used = taken + free == 0 ? 0 : (int) Math.ceil(100.0 * taken / (taken + free));
			if (used >= warnAt) {
				res.setHeader("X-Disk-Used", String.valueOf(used));
				res.setHeader("X-Disk-Free", String.valueOf(free));
				log.warn("Server disk {}% used, {} MB free", used, free / 1_000_000);
			}
		} catch (IOException e) {
			// no disk to look at (tests), saving goes on
			log.debug("Disk space not checked: {}", e.getMessage());
		}
		chain.doFilter(req, res);
	}
}
