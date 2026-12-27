package tn.itbs.projet.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "restrictions_reservoir")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RestrictionReservoir {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private Long reservoirId;

	@Column(nullable = false)
	private Boolean active;

	@Column(nullable = false)
	private String raison;

	@Column(nullable = false)
	private LocalDateTime dateCreation;

	@Column
	private LocalDateTime dateUndone;

}
