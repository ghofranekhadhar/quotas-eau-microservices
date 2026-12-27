package tn.itbs.projet.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "reservoir-service")
public interface ReservoirServiceClient {

	@GetMapping("/api/reservoirs/{id}")
	ReservoirInfo getReservoir(@PathVariable Long id);

}
