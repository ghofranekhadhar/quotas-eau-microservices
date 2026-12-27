package tn.itbs.projet.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.itbs.projet.dtos.PlanDistributionDto;
import tn.itbs.projet.services.PlanDistributionService;

import java.util.List;

@RestController
@RequestMapping("/api/plans")
public class PlanDistributionController {

	@Autowired
	private PlanDistributionService planDistributionService;

	@GetMapping
	public ResponseEntity<List<PlanDistributionDto>> getAllPlans() {
		return ResponseEntity.ok(planDistributionService.getAllPlans());
	}

	@GetMapping("/{id}")
	public ResponseEntity<PlanDistributionDto> getPlanById(@PathVariable Long id) {
		return ResponseEntity.ok(planDistributionService.getPlanById(id));
	}

	@GetMapping("/region/{regionId}")
	public ResponseEntity<List<PlanDistributionDto>> getPlansByRegion(@PathVariable Long regionId) {
		return ResponseEntity.ok(planDistributionService.getPlansByRegion(regionId));
	}

	@PostMapping
	public ResponseEntity<PlanDistributionDto> createPlan(@RequestBody PlanDistributionDto planDto) {
		PlanDistributionDto created = planDistributionService.createPlan(planDto);
		return new ResponseEntity<>(created, HttpStatus.CREATED);
	}

	@PutMapping("/{id}")
	public ResponseEntity<PlanDistributionDto> updatePlan(@PathVariable Long id, @RequestBody PlanDistributionDto planDto) {
		return ResponseEntity.ok(planDistributionService.updatePlan(id, planDto));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deletePlan(@PathVariable Long id) {
		planDistributionService.deletePlan(id);
		return ResponseEntity.noContent().build();
	}

}
