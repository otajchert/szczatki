package pl.szczatki.web;

import java.util.List;

// thrown anywhere -> {"error": code} with this status
public class ApiException extends RuntimeException {

	private final int status;
	private final List<String> fields;

	public ApiException(int status, String code) {
		this(status, code, null);
	}

	// VALIDATION + which form fields are wrong
	public ApiException(int status, String code, List<String> fields) {
		super(code);
		this.status = status;
		this.fields = fields;
	}

	public int getStatus() {
		return status;
	}

	public List<String> getFields() {
		return fields;
	}
}
