package pl.szczatki.web;

import org.springframework.http.ResponseEntity;

public record ApiError(String error) {

	public static ResponseEntity<ApiError> of(int status) {
		return of(status, codeFor(status));
	}

	public static ResponseEntity<ApiError> of(int status, String code) {
		return ResponseEntity.status(status).body(new ApiError(code));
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
