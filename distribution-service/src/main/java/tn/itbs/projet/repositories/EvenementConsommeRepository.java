package tn.itbs.projet.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.itbs.projet.entities.EvenementConsomme;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface EvenementConsommeRepository extends JpaRepository<EvenementConsomme, Long> {

	Optional<EvenementConsomme> findByEventId(UUID eventId);

}
