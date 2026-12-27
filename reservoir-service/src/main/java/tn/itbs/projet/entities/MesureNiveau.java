package tn.itbs.projet.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "mesures_niveau")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MesureNiveau {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "reservoir_id", nullable = false)
	private Reservoir reservoir;

	@Column(nullable = false)
	private Double volume;

	@Column(nullable = false)
	private LocalDateTime dateMesure;

}
