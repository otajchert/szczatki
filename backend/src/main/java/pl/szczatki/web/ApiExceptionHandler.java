package pl.szczatki.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiError> badJson() {
		return ApiError.of(400);
	}

	@ExceptionHandler(ApiException.class)
	public ResponseEntity<ApiError> api(ApiException ex) {
		return ApiError.of(ex.getStatus(), ex.getMessage());
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiError> any(Exception ex) {
		// spring mvc exceptions (404, 405, validation...) know their status
		if (ex instanceof ErrorResponse er) {
			return ApiError.of(er.getStatusCode().value());
		}
		log.error("Unhandled error", ex);
		return ApiError.of(500);
	}
}
