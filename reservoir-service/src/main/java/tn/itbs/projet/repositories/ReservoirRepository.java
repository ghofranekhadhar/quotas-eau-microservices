package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.Reservoir;

@Repository
public interface ReservoirRepository extends JpaRepository<Reservoir, Long> {

}
