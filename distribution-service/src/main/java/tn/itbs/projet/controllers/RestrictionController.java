package tn.itbs.projet.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.itbs.projet.entities.RestrictionReservoir;
import tn.itbs.projet.services.RestrictionService;

import java.util.List;

@RestController
@RequestMapping("/api/restrictions")
public class RestrictionController {

	@Autowired
	private RestrictionService restrictionService;

	@GetMapping
	public ResponseEntity<List<RestrictionReservoir>> getAllRestrictions() {
		return ResponseEntity.ok(restrictionService.getAllRestrictions());
	}

}
