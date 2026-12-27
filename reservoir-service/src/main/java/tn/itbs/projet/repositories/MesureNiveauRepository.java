package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.MesureNiveau;
import tn.itbs.projet.entities.Reservoir;

import java.util.List;

@Repository
public interface MesureNiveauRepository extends JpaRepository<MesureNiveau, Long> {

	List<MesureNiveau> findByReservoir(Reservoir reservoir);

}
