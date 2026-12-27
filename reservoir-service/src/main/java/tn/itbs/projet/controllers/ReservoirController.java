package tn.itbs.projet.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.itbs.projet.dtos.ReservoirDto;
import tn.itbs.projet.services.ReservoirService;

import java.util.List;

@RestController
@RequestMapping("/api/reservoirs")
public class ReservoirController {

	@Autowired
	private ReservoirService reservoirService;

	@GetMapping
	public ResponseEntity<List<ReservoirDto>> getAllReservoirs() {
		return ResponseEntity.ok(reservoirService.getAllReservoirs());
	}

	@GetMapping("/{id}")
	public ResponseEntity<ReservoirDto> getReservoirById(@PathVariable Long id) {
		return ResponseEntity.ok(reservoirService.getReservoirById(id));
	}

	@PostMapping
	public ResponseEntity<ReservoirDto> createReservoir(@RequestBody ReservoirDto reservoirDto) {
		ReservoirDto created = reservoirService.createReservoir(reservoirDto);
		return new ResponseEntity<>(created, HttpStatus.CREATED);
	}

	@PutMapping("/{id}")
	public ResponseEntity<ReservoirDto> updateReservoir(@PathVariable Long id, @RequestBody ReservoirDto reservoirDto) {
		return ResponseEntity.ok(reservoirService.updateReservoir(id, reservoirDto));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteReservoir(@PathVariable Long id) {
		reservoirService.deleteReservoir(id);
		return ResponseEntity.noContent().build();
	}

}
