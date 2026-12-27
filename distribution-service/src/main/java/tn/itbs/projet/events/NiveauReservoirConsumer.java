package tn.itbs.projet.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.itbs.projet.config.RabbitMQConfig;
import tn.itbs.projet.entities.EvenementConsomme;
import tn.itbs.projet.entities.RestrictionReservoir;
import tn.itbs.projet.repositories.EvenementConsommeRepository;
import tn.itbs.projet.repositories.RestrictionReservoirRepository;

import java.time.LocalDateTime;

@Service
public class NiveauReservoirConsumer {

	private static final Logger logger = LoggerFactory.getLogger(NiveauReservoirConsumer.class);

	@Autowired
	private EvenementConsommeRepository evenementConsommeRepository;

	@Autowired
	private RestrictionReservoirRepository restrictionRepository;

	@Value("${quota.seuil-critique:0.2}")
	private double seuilCritique;

	@RabbitListener(queues = RabbitMQConfig.DISTRIBUTION_QUEUE)
	@Transactional
	public void consumeNiveauReservoirVarie(NiveauReservoirVarie event) {
		logger.info("Received event: {}", event.getEventId());

		// Check version
		if (event.getVersion() == null || event.getVersion() != 1) {
			logger.error("Unknown event version: {}, rejecting message", event.getVersion());
			throw new IllegalArgumentException("Unknown event version: " + event.getVersion());
		}

		// Check idempotence
		if (evenementConsommeRepository.findByEventId(event.getEventId()).isPresent()) {
			logger.info("Event {} already consumed, skipping", event.getEventId());
			return;
		}

		// Mark as consumed
		EvenementConsomme consumed = new EvenementConsomme(null, event.getEventId(), LocalDateTime.now());
		evenementConsommeRepository.save(consumed);

		// Calculate critical level
		Double criticalLevel = event.getCapacite() * seuilCritique;
		logger.debug("Processing event for reservoir {}: niveau={}, critical={}", 
				event.getReservoirId(), event.getNouveauNiveau(), criticalLevel);

		// Check if nouveau niveau is at or below critical level
		if (event.getNouveauNiveau() <= criticalLevel) {
			// Create restriction
			RestrictionReservoir restriction = new RestrictionReservoir(
					null,
					event.getReservoirId(),
					true,
					"Niveau critique atteint: " + event.getNouveauNiveau() + "/" + event.getCapacite(),
					LocalDateTime.now(),
					null
			);
			restrictionRepository.save(restriction);
			logger.info("Restriction created for reservoir {}", event.getReservoirId());
		} else {
			// Remove restriction if it exists
			restrictionRepository.findByReservoirIdAndActiveTrue(event.getReservoirId()).forEach(r -> {
				r.setActive(false);
				r.setDateUndone(LocalDateTime.now());
				restrictionRepository.save(r);
				logger.info("Restriction removed for reservoir {}", event.getReservoirId());
			});
		}

		logger.info("Event {} processed successfully", event.getEventId());
	}

}
