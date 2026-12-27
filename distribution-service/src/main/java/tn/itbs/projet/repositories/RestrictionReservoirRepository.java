package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.RestrictionReservoir;

import java.util.List;

@Repository
public interface RestrictionReservoirRepository extends JpaRepository<RestrictionReservoir, Long> {

	List<RestrictionReservoir> findByReservoirIdAndActiveTrue(Long reservoirId);
	
	List<RestrictionReservoir> findByActiveTrue();

}
