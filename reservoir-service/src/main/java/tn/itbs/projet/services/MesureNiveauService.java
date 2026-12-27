package tn.itbs.projet.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tn.itbs.projet.dtos.MesureNiveauDto;
import tn.itbs.projet.entities.MesureNiveau;
import tn.itbs.projet.entities.Reservoir;
import tn.itbs.projet.repositories.MesureNiveauRepository;
import tn.itbs.projet.repositories.ReservoirRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MesureNiveauService {

	@Autowired
	private MesureNiveauRepository mesureNiveauRepository;

	@Autowired
	private ReservoirRepository reservoirRepository;

	public List<MesureNiveauDto> getMesuresByReservoir(Long reservoirId) {
		Reservoir reservoir = reservoirRepository.findById(reservoirId)
				.orElseThrow(() -> new RuntimeException("Reservoir not found with id: " + reservoirId));
		
		return mesureNiveauRepository.findByReservoir(reservoir).stream()
				.map(this::convertToDto)
				.collect(Collectors.toList());
	}

	public MesureNiveauDto addMesure(Long reservoirId, MesureNiveauDto mesureDto) {
		Reservoir reservoir = reservoirRepository.findById(reservoirId)
				.orElseThrow(() -> new RuntimeException("Reservoir not found with id: " + reservoirId));

		if (mesureDto.getVolume() < 0 || mesureDto.getVolume() > reservoir.getCapacite()) {
			throw new IllegalArgumentException("Volume must be between 0 and capacite: " + reservoir.getCapacite());
		}

		MesureNiveau mesure = new MesureNiveau();
		mesure.setReservoir(reservoir);
		mesure.setVolume(mesureDto.getVolume());
		mesure.setDateMesure(mesureDto.getDateMesure() != null ? mesureDto.getDateMesure() : LocalDateTime.now());

		MesureNiveau saved = mesureNiveauRepository.save(mesure);

		// Update reservoir niveauActuel
		reservoir.setNiveauActuel(mesureDto.getVolume());
		reservoirRepository.save(reservoir);

		return convertToDto(saved);
	}

	private MesureNiveauDto convertToDto(MesureNiveau mesure) {
		return new MesureNiveauDto(
				mesure.getId(),
				mesure.getReservoir().getId(),
				mesure.getVolume(),
				mesure.getDateMesure()
		);
	}

}
