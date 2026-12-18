package pl.szczatki.web;

import java.util.List;

public class ApiException extends RuntimeException {

	private final int status;
	private final List<String> fields;

	public ApiException(int status, String code) {
		this(status, code, null);
	}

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
