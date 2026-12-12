package pl.szczatki.web;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class DiskWarningFilterTest {

	@TempDir
	Path dir;

	private MockHttpServletResponse send(int warnAt, String method, String uri) throws Exception {
		MockHttpServletResponse res = new MockHttpServletResponse();
		MockFilterChain chain = new MockFilterChain();
		new DiskWarningFilter(dir, warnAt).doFilter(new MockHttpServletRequest(method, uri), res, chain);
		// the save itself always goes on
		assertNotNull(chain.getRequest());
		return res;
	}

	@Test
	void addingSomethingOnAFullDiskGetsTheNumbers() throws Exception {
		// 0 % = always "full"
		MockHttpServletResponse res = send(0, "POST", "/api/admin/works");
		assertNotNull(res.getHeader("X-Disk-Used"));
		assertTrue(Long.parseLong(res.getHeader("X-Disk-Free")) > 0);
	}

	@Test
	void nothingWhenThereIsRoomOrForOtherRequests() throws Exception {
		assertNull(send(101, "POST", "/api/admin/works").getHeader("X-Disk-Used"));
		assertNull(send(0, "GET", "/api/admin/works").getHeader("X-Disk-Used"));
		assertNull(send(0, "PUT", "/api/admin/works/1").getHeader("X-Disk-Used"));
		assertNull(send(0, "POST", "/api/admin/auth/login").getHeader("X-Disk-Used"));
		assertNull(send(0, "POST", "/api/works").getHeader("X-Disk-Used"));
	}
}
