package pl.szczatki.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;

@RestControllerAdvice
public class ApiExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiError> badJson() {
		return ApiError.of(400);
	}

	// e.g. /works/not-a-uuid, ?page=abc
	@ExceptionHandler(TypeMismatchException.class)
	public ResponseEntity<ApiError> badParam() {
		return ApiError.of(400);
	}

	// only uploads are multipart
	@ExceptionHandler(MultipartException.class)
	public ResponseEntity<ApiError> badUpload(MultipartException ex) {
		if (ex instanceof MaxUploadSizeExceededException) {
			return ApiError.of(413, "IMAGE_TOO_LARGE");
		}
		return ApiError.of(400);
	}

	@ExceptionHandler(ApiException.class)
	public ResponseEntity<ApiError> api(ApiException ex) {
		return ApiError.of(ex.getStatus(), ex.getMessage(), ex.getFields());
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
