package tn.itbs.projet.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.itbs.projet.dtos.RegionDto;
import tn.itbs.projet.services.RegionService;

import java.util.List;

@RestController
@RequestMapping("/api/regions")
public class RegionController {

	@Autowired
	private RegionService regionService;

	@GetMapping
	public ResponseEntity<List<RegionDto>> getAllRegions() {
		return ResponseEntity.ok(regionService.getAllRegions());
	}

	@GetMapping("/{id}")
	public ResponseEntity<RegionDto> getRegionById(@PathVariable Long id) {
		return ResponseEntity.ok(regionService.getRegionById(id));
	}

	@PostMapping
	public ResponseEntity<RegionDto> createRegion(@RequestBody RegionDto regionDto) {
		RegionDto created = regionService.createRegion(regionDto);
		return new ResponseEntity<>(created, HttpStatus.CREATED);
	}

	@PutMapping("/{id}")
	public ResponseEntity<RegionDto> updateRegion(@PathVariable Long id, @RequestBody RegionDto regionDto) {
		return ResponseEntity.ok(regionService.updateRegion(id, regionDto));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteRegion(@PathVariable Long id) {
		regionService.deleteRegion(id);
		return ResponseEntity.noContent().build();
	}

}
