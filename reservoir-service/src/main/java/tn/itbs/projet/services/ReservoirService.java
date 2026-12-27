package tn.itbs.projet.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.itbs.projet.dtos.ReservoirDto;
import tn.itbs.projet.entities.Reservoir;
import tn.itbs.projet.events.NiveauReservoirPublisher;
import tn.itbs.projet.repositories.ReservoirRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReservoirService {

	@Autowired
	private ReservoirRepository reservoirRepository;

	@Autowired
	private NiveauReservoirPublisher niveauReservoirPublisher;

	public List<ReservoirDto> getAllReservoirs() {
		return reservoirRepository.findAll().stream()
				.map(this::convertToDto)
				.collect(Collectors.toList());
	}

	public ReservoirDto getReservoirById(Long id) {
		Reservoir reservoir = reservoirRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Reservoir not found with id: " + id));
		return convertToDto(reservoir);
	}

	public ReservoirDto createReservoir(ReservoirDto reservoirDto) {
		if (reservoirDto.getNiveauActuel() < 0 || reservoirDto.getNiveauActuel() > reservoirDto.getCapacite()) {
			throw new IllegalArgumentException("niveauActuel must be between 0 and capacite");
		}
		
		Reservoir reservoir = new Reservoir();
		reservoir.setNom(reservoirDto.getNom());
		reservoir.setLocalisation(reservoirDto.getLocalisation());
		reservoir.setCapacite(reservoirDto.getCapacite());
		reservoir.setNiveauActuel(reservoirDto.getNiveauActuel());
		
		Reservoir saved = reservoirRepository.save(reservoir);
		return convertToDto(saved);
	}

	@Transactional
	public ReservoirDto updateReservoir(Long id, ReservoirDto reservoirDto) {
		Reservoir reservoir = reservoirRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Reservoir not found with id: " + id));
		
		if (reservoirDto.getNiveauActuel() < 0 || reservoirDto.getNiveauActuel() > reservoirDto.getCapacite()) {
			throw new IllegalArgumentException("niveauActuel must be between 0 and capacite");
		}
		
		Double ancienNiveau = reservoir.getNiveauActuel();
		
		reservoir.setNom(reservoirDto.getNom());
		reservoir.setLocalisation(reservoirDto.getLocalisation());
		reservoir.setCapacite(reservoirDto.getCapacite());
		reservoir.setNiveauActuel(reservoirDto.getNiveauActuel());
		
		Reservoir updated = reservoirRepository.save(reservoir);
		
		// Publish event if niveau changed
		if (!ancienNiveau.equals(reservoirDto.getNiveauActuel())) {
			niveauReservoirPublisher.publishNiveauChanged(id, ancienNiveau, reservoirDto.getNiveauActuel(), reservoirDto.getCapacite());
		}
		
		return convertToDto(updated);
	}

	public void deleteReservoir(Long id) {
		Reservoir reservoir = reservoirRepository.findById(id)
				.orElseThrow(() -> new RuntimeException("Reservoir not found with id: " + id));
		reservoirRepository.delete(reservoir);
	}

	private ReservoirDto convertToDto(Reservoir reservoir) {
		return new ReservoirDto(
				reservoir.getId(),
				reservoir.getNom(),
				reservoir.getLocalisation(),
				reservoir.getCapacite(),
				reservoir.getNiveauActuel()
		);
	}

}
