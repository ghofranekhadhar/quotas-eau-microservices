package tn.itbs.projet.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tn.itbs.projet.dtos.RegionDto;
import tn.itbs.projet.entities.Region;
import tn.itbs.projet.repositories.RegionRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class RegionService {

	@Autowired
	private RegionRepository regionRepository;

	public List<RegionDto> getAllRegions() {
		return regionRepository.findAll().stream()
				.map(this::convertToDto)
				.collect(Collectors.toList());
	}

	public RegionDto getRegionById(Long id) {
		Region region = regionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + id));
		return convertToDto(region);
	}

	public RegionDto createRegion(RegionDto regionDto) {
		if (regionDto.getPriorite() < 1) {
			throw new IllegalArgumentException("Priorite must be >= 1");
		}

		Region region = new Region();
		region.setNom(regionDto.getNom());
		region.setSuperficieAgricole(regionDto.getSuperficieAgricole());
		region.setBesoinEau(regionDto.getBesoinEau());
		region.setPriorite(regionDto.getPriorite());

		Region saved = regionRepository.save(region);
		return convertToDto(saved);
	}

	public RegionDto updateRegion(Long id, RegionDto regionDto) {
		Region region = regionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + id));

		if (regionDto.getPriorite() < 1) {
			throw new IllegalArgumentException("Priorite must be >= 1");
		}

		region.setNom(regionDto.getNom());
		region.setSuperficieAgricole(regionDto.getSuperficieAgricole());
		region.setBesoinEau(regionDto.getBesoinEau());
		region.setPriorite(regionDto.getPriorite());

		Region updated = regionRepository.save(region);
		return convertToDto(updated);
	}

	public void deleteRegion(Long id) {
		Region region = regionRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Region not found with id: " + id));
		regionRepository.delete(region);
	}

	private RegionDto convertToDto(Region region) {
		return new RegionDto(
				region.getId(),
				region.getNom(),
				region.getSuperficieAgricole(),
				region.getBesoinEau(),
				region.getPriorite()
		);
	}

}
