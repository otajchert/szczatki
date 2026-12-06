package pl.szczatki.web;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// replaces spring's default /error page
@RestController
public class JsonErrorController implements ErrorController {

	@RequestMapping("/error")
	public ResponseEntity<ApiError> error(HttpServletRequest request) {
		Object status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
		return ApiError.of(status instanceof Integer s ? s : 500);
	}
}
