package tn.itbs.projet.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.itbs.projet.dtos.MesureNiveauDto;
import tn.itbs.projet.services.MesureNiveauService;

import java.util.List;

@RestController
@RequestMapping("/api/reservoirs/{reservoirId}/mesures")
public class MesureNiveauController {

	@Autowired
	private MesureNiveauService mesureNiveauService;

	@GetMapping
	public ResponseEntity<List<MesureNiveauDto>> getMesuresByReservoir(@PathVariable Long reservoirId) {
		return ResponseEntity.ok(mesureNiveauService.getMesuresByReservoir(reservoirId));
	}

	@PostMapping
	public ResponseEntity<MesureNiveauDto> addMesure(@PathVariable Long reservoirId, @RequestBody MesureNiveauDto mesureDto) {
		MesureNiveauDto created = mesureNiveauService.addMesure(reservoirId, mesureDto);
		return new ResponseEntity<>(created, HttpStatus.CREATED);
	}

}
