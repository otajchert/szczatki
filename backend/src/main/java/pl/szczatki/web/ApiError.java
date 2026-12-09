package pl.szczatki.web;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;

import org.springframework.http.ResponseEntity;

@JsonInclude(Include.NON_NULL)
public record ApiError(String error, List<String> fields) {

	public static ResponseEntity<ApiError> of(int status) {
		return of(status, codeFor(status));
	}

	public static ResponseEntity<ApiError> of(int status, String code) {
		return of(status, code, null);
	}

	public static ResponseEntity<ApiError> of(int status, String code, List<String> fields) {
		return ResponseEntity.status(status).body(new ApiError(code, fields));
	}

	public static String codeFor(int status) {
		return switch (status) {
			case 400 -> "VALIDATION";
			case 401 -> "UNAUTHORIZED";
			case 403 -> "FORBIDDEN";
			case 404 -> "NOT_FOUND";
			case 405 -> "METHOD_NOT_ALLOWED";
			case 413 -> "TOO_LARGE";
			case 415 -> "UNSUPPORTED_MEDIA_TYPE";
			default -> status >= 500 ? "INTERNAL" : "BAD_REQUEST";
		};
	}
}
