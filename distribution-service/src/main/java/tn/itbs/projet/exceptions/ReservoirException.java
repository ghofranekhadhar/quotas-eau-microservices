package tn.itbs.projet.exceptions;

public class ReservoirException extends RuntimeException {

	private int statusCode;

	public ReservoirException(String message, int statusCode) {
		super(message);
		this.statusCode = statusCode;
	}

	public int getStatusCode() {
		return statusCode;
	}

}
