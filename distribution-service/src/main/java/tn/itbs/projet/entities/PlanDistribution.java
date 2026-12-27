package tn.itbs.projet.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "plans_distribution")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PlanDistribution {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "region_id", nullable = false)
	private Region region;

	@Column(nullable = false)
	private Long reservoirId;

	@Column(nullable = false)
	private Double volumeAttribue;

	@Column(nullable = false)
	private LocalDateTime datePlanifiee;

}
