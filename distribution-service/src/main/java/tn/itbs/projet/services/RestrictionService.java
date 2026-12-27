package tn.itbs.projet.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tn.itbs.projet.entities.RestrictionReservoir;
import tn.itbs.projet.repositories.RestrictionReservoirRepository;

import java.util.List;

@Service
public class RestrictionService {

	@Autowired
	private RestrictionReservoirRepository restrictionRepository;

	public List<RestrictionReservoir> getAllRestrictions() {
		return restrictionRepository.findByActiveTrue();
	}

	public List<RestrictionReservoir> getRestrictionsByReservoir(Long reservoirId) {
		return restrictionRepository.findByReservoirIdAndActiveTrue(reservoirId);
	}

}
