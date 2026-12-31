package tn.itbs.projet.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.itbs.projet.clients.ReservoirClientService;
import tn.itbs.projet.clients.ReservoirInfo;
import tn.itbs.projet.dtos.PlanDistributionDto;
import tn.itbs.projet.entities.PlanDistribution;
import tn.itbs.projet.entities.Region;
import tn.itbs.projet.exceptions.ReservoirException;
import tn.itbs.projet.repositories.PlanDistributionRepository;
import tn.itbs.projet.repositories.RegionRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PlanDistributionService {

	@Autowired
	private PlanDistributionRepository planDistributionRepository;

	@Autowired
	private RegionRepository regionRepository;

	@Autowired
	private ReservoirClientService reservoirClientService;

	@Value("${quota.seuil-critique:0.2}")
	private double seuilCritique;

	@Value("${quota.seuil-priorite:0.5}")
	private double seuilPriorite;

	private final Object volumeLock = new Object();

	public List<PlanDistributionDto> getAllPlans() {
		return planDistributionRepository.findAll().stream()
				.map(this::convertToDto)
				.collect(Collectors.toList());
	}

	public PlanDistributionDto getPlanById(Long id) {
		PlanDistribution plan = planDistributionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Plan not found with id: " + id));
		return convertToDto(plan);
	}

	public List<PlanDistributionDto> getPlansByRegion(Long regionId) {
		Region region = regionRepository.findById(regionId)
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + regionId));

		return planDistributionRepository.findByRegion(region).stream()
				.map(this::convertToDto)
				.collect(Collectors.toList());
	}

	public PlanDistributionDto createPlan(PlanDistributionDto planDto) {
		if (planDto.getVolumeAttribue() <= 0) {
			throw new IllegalArgumentException("VolumeAttribue must be positive");
		}

		Region region = regionRepository.findById(planDto.getRegionId())
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + planDto.getRegionId()));

		// Validate reservoir availability and volume constraints
		synchronized (volumeLock) {
			ReservoirInfo reservoir = validateAndGetReservoir(planDto.getReservoirId(), planDto.getVolumeAttribue(), region);

			PlanDistribution plan = new PlanDistribution();
			plan.setRegion(region);
			plan.setReservoirId(planDto.getReservoirId());
			plan.setVolumeAttribue(planDto.getVolumeAttribue());
			plan.setDatePlanifiee(planDto.getDatePlanifiee());

			PlanDistribution saved = planDistributionRepository.save(plan);
			return convertToDto(saved);
		}
	}

	public PlanDistributionDto updatePlan(Long id, PlanDistributionDto planDto) {
		PlanDistribution plan = planDistributionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Plan not found with id: " + id));

		if (planDto.getVolumeAttribue() <= 0) {
			throw new IllegalArgumentException("VolumeAttribue must be positive");
		}

		Region region = regionRepository.findById(planDto.getRegionId())
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + planDto.getRegionId()));

		// Validate reservoir with volume change
		synchronized (volumeLock) {
			Double volumeToValidate;
			
			// Si le reservoirId change, vérifie le volume complet sur le nouveau réservoir
			if (!plan.getReservoirId().equals(planDto.getReservoirId())) {
				volumeToValidate = planDto.getVolumeAttribue();
			} else {
				// Même réservoir : vérifie seulement la différence de volume
				volumeToValidate = planDto.getVolumeAttribue() - plan.getVolumeAttribue();
			}
			
			ReservoirInfo reservoir = validateAndGetReservoir(planDto.getReservoirId(), volumeToValidate, region);

			plan.setRegion(region);
			plan.setReservoirId(planDto.getReservoirId());
			plan.setVolumeAttribue(planDto.getVolumeAttribue());
			plan.setDatePlanifiee(planDto.getDatePlanifiee());

			PlanDistribution updated = planDistributionRepository.save(plan);
			return convertToDto(updated);
		}
	}

	public void deletePlan(Long id) {
		PlanDistribution plan = planDistributionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Plan not found with id: " + id));
		planDistributionRepository.delete(plan);
	}

	private ReservoirInfo validateAndGetReservoir(Long reservoirId, Double requiredVolume, Region region) {
		// Get reservoir info via Feign client
		ReservoirInfo reservoir = reservoirClientService.getReservoir(reservoirId);

		// Handle service unavailable
		if (reservoir == null) {
			throw new ReservoirException("Reservoir service unavailable", 503);
		}

		// Check if reservoir exists (niveauActuel will be null if not found)
		if (reservoir.getNiveauActuel() == null) {
			throw new ReservoirException("Reservoir not found with id: " + reservoirId, 404);
		}

		// Check critical level
		Double criticalLevel = reservoir.getCapacite() * seuilCritique;
		if (reservoir.getNiveauActuel() <= criticalLevel) {
			throw new ReservoirException("Reservoir at critical level", 409);
		}

		// Check priority threshold: if niveauActuel < seuil-priorite x capacite, only priority 1 regions allowed
		Double priorityLevel = reservoir.getCapacite() * seuilPriorite;
		if (reservoir.getNiveauActuel() < priorityLevel && region.getPriorite() != 1) {
			throw new ReservoirException("Only priority 1 regions can allocate water below priority threshold (niveauActuel < " + 
					String.format("%.2f", priorityLevel) + " m³)", 409);
		}

		// Calculate total volume for this reservoir after adding new plan
		Double totalVolumeAllocated = planDistributionRepository.findAll().stream()
				.filter(p -> p.getReservoirId().equals(reservoirId))
				.mapToDouble(PlanDistribution::getVolumeAttribue)
				.sum();

		Double newTotalVolume = totalVolumeAllocated + requiredVolume;

		// Check if total volume exceeds available level
		if (newTotalVolume > reservoir.getNiveauActuel()) {
			throw new ReservoirException("Insufficient volume in reservoir", 409);
		}

		return reservoir;
	}

	private PlanDistributionDto convertToDto(PlanDistribution plan) {
		return new PlanDistributionDto(
				plan.getId(),
				plan.getRegion().getId(),
				plan.getReservoirId(),
				plan.getVolumeAttribue(),
				plan.getDatePlanifiee()
		);
	}

}
