package tn.itbs.projet.clients;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class ReservoirClientService {

	@Autowired
	private ReservoirServiceClient reservoirServiceClient;

	@CircuitBreaker(name = "reservoirs")
	@Retry(name = "reservoirs", fallbackMethod = "getReservoirFallback")
	public ReservoirInfo getReservoir(Long reservoirId) {
		return reservoirServiceClient.getReservoir(reservoirId);
	}

	public ReservoirInfo getReservoirFallback(Long reservoirId, Exception ex) {
		// Fallback method: return null to indicate service unavailable
		return null;
	}

}
