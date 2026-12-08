package pl.szczatki.web;

// thrown anywhere -> {"error": code} with this status
public class ApiException extends RuntimeException {

	private final int status;

	public ApiException(int status, String code) {
		super(code);
		this.status = status;
	}

	public int getStatus() {
		return status;
	}
}
