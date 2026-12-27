package tn.itbs.projet.events;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tn.itbs.projet.config.RabbitMQConfig;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class NiveauReservoirPublisher {

	private static final Logger logger = LoggerFactory.getLogger(NiveauReservoirPublisher.class);

	@Autowired
	private RabbitTemplate rabbitTemplate;

	public void publishNiveauChanged(Long reservoirId, Double ancienNiveau, Double nouveauNiveau, Double capacite) {
		try {
			NiveauReservoirVarie event = new NiveauReservoirVarie(
					UUID.randomUUID(),
					1,
					reservoirId,
					ancienNiveau,
					nouveauNiveau,
					capacite,
					LocalDateTime.now()
			);

			rabbitTemplate.convertAndSend(
					RabbitMQConfig.RESERVOIR_EXCHANGE,
					RabbitMQConfig.RESERVOIR_ROUTING_KEY,
					event
			);
			
			logger.info("Event published successfully for reservoir {}: {} -> {}", 
					reservoirId, ancienNiveau, nouveauNiveau);
		} catch (Exception e) {
			logger.error("Failed to publish event for reservoir {}: {}", reservoirId, e.getMessage(), e);
			// Don't throw - measurement is already recorded in DB
		}
	}

}
