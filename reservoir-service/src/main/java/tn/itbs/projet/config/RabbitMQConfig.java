package tn.itbs.projet.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

	public static final String RESERVOIR_EXCHANGE = "reservoir.exchange";
	public static final String RESERVOIR_ROUTING_KEY = "reservoir.niveau.varie";
	public static final String DISTRIBUTION_QUEUE = "distribution.niveau.queue";
	public static final String RESERVOIR_DLX = "reservoir.dlx";
	public static final String DISTRIBUTION_DLQ = "distribution.niveau.dlq";

	// Jackson 3 Message Converter
	@Bean
	public JacksonJsonMessageConverter jackson2JsonMessageConverter() {
		return new JacksonJsonMessageConverter();
	}

	// Main exchange
	@Bean
	public TopicExchange reservoirExchange() {
		return new TopicExchange(RESERVOIR_EXCHANGE, true, false);
	}

	// Main queue
	@Bean
	public Queue distributionQueue() {
		return QueueBuilder.durable(DISTRIBUTION_QUEUE)
				.withArgument("x-dead-letter-exchange", RESERVOIR_DLX)
				.withArgument("x-dead-letter-routing-key", "dlq.reservoir.niveau")
				.build();
	}

	// Binding
	@Bean
	public Binding distributionBinding(Queue distributionQueue, TopicExchange reservoirExchange) {
		return BindingBuilder.bind(distributionQueue)
				.to(reservoirExchange)
				.with(RESERVOIR_ROUTING_KEY);
	}

	// DLX
	@Bean
	public DirectExchange reservoirDLX() {
		return new DirectExchange(RESERVOIR_DLX, true, false);
	}

	// DLQ
	@Bean
	public Queue distributionDLQ() {
		return QueueBuilder.durable(DISTRIBUTION_DLQ).build();
	}

	// DLQ Binding
	@Bean
	public Binding dlqBinding(Queue distributionDLQ, DirectExchange reservoirDLX) {
		return BindingBuilder.bind(distributionDLQ)
				.to(reservoirDLX)
				.with("dlq.reservoir.niveau");
	}

}
