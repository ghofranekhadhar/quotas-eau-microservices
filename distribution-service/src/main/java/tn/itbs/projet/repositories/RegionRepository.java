package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.Region;

@Repository
public interface RegionRepository extends JpaRepository<Region, Long> {

}
