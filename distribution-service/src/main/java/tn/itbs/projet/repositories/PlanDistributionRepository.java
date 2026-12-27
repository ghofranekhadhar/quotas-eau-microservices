package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.PlanDistribution;
import tn.itbs.projet.entities.Region;

import java.util.List;

@Repository
public interface PlanDistributionRepository extends JpaRepository<PlanDistribution, Long> {

	List<PlanDistribution> findByRegion(Region region);

}
